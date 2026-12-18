
(function () {
  // Below this width the tree is a drawer that opens only on a real toggle
  // (custom.scss keys it off data-drawer-open). Keep in sync with
  // PANEL_MEDIA in nav-scope-dropdown.tsx and the $tablet/$mobile blocks.
  var panel = window.matchMedia("(max-width: 1200px)");

  function isOpen(explorer) {
    if (explorer.classList.contains("collapsed")) return false;
    return !panel.matches || explorer.dataset.drawerOpen === "true";
  }

  // Brackets the plugin's own toggle handler and records only a state it
  // actually changed: before the plugin binds, a click must not open the
  // drawer. SPA patches drop the flag.
  var collapsedBefore = null;
  function toggleExplorer(e) {
    var toggle = e.target.closest && e.target.closest(".explorer-toggle");
    return toggle && panel.matches ? toggle.closest("div.explorer") : null;
  }
  document.addEventListener("click", function (e) {
    var explorer = toggleExplorer(e);
    collapsedBefore = explorer ? explorer.classList.contains("collapsed") : null;
  }, true);
  document.addEventListener("click", function (e) {
    var explorer = toggleExplorer(e);
    if (!explorer || collapsedBefore === null) return;
    var collapsed = explorer.classList.contains("collapsed");
    if (collapsed !== collapsedBefore) explorer.dataset.drawerOpen = String(!collapsed);
  });

  function sync() {
    document.querySelectorAll("div.explorer").forEach(function (explorer) {
      var content = explorer.querySelector(".explorer-content");
      var open = String(isOpen(explorer));
      if (content) content.removeAttribute("aria-expanded");
      explorer.querySelectorAll(".explorer-toggle").forEach(function (button) {
        if (content && content.id) button.setAttribute("aria-controls", content.id);
        if (button.getAttribute("aria-expanded") !== open) button.setAttribute("aria-expanded", open);
      });
    });
  }

  // Escape closes an open drawer through the plugin's own toggle, so its
  // collapsed class, wrapper state, and scroll lock stay in one owner. The
  // search overlay and the scope menu handle their own Escape and prevent it.
  function onKeydown(e) {
    if (e.key !== "Escape" || e.defaultPrevented || !panel.matches) return;
    if (document.querySelector(".search > .search-container.active")) return;
    var explorer = Array.prototype.find.call(document.querySelectorAll("div.explorer"), isOpen);
    if (!explorer) return;
    var toggle = Array.prototype.find.call(explorer.querySelectorAll(".explorer-toggle"), function (button) {
      return button.getClientRects().length > 0;
    });
    if (!toggle) return;
    e.preventDefault();
    toggle.click();
    toggle.focus();
  }

  function bind() {
    var obs = new MutationObserver(sync);
    document.querySelectorAll("div.explorer").forEach(function (explorer) {
      obs.observe(explorer, { attributes: true, attributeFilter: ["class", "data-drawer-open"] });
    });
    sync();
    document.addEventListener("keydown", onKeydown);
    if (window.addCleanup) window.addCleanup(function () {
      obs.disconnect();
      document.removeEventListener("keydown", onKeydown);
    });
  }

  // The plugin sets the drawer's closed state only when a page loads narrow.
  // Crossing the breakpoint gives each layout its resting state: a closed
  // drawer below it, an expanded tree above it.
  function onBreakpoint() {
    document.querySelectorAll("div.explorer").forEach(function (explorer) {
      explorer.classList.toggle("collapsed", panel.matches);
      delete explorer.dataset.drawerOpen;
    });
    document.documentElement.classList.remove("mobile-no-scroll");
    sync();
  }

  if (panel.addEventListener) panel.addEventListener("change", onBreakpoint);
  else if (panel.addListener) panel.addListener(onBreakpoint);
  document.addEventListener("nav", bind);
})();
