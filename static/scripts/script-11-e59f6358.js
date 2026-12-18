
(function () {
  var FILE_ICON_BY_NAME = {"questions":"circle-help","roadmap":"map"};
  var STORE_KEY = "devbook:explorer-scope";
  var ALL = "__all";

  // With no saved tree position, Explorer calls scrollIntoView on the active
  // row before the scope is applied. That can scroll the article as well.
  var revealInitialRow = false;
  try {
    if (sessionStorage.getItem("explorerScrollTop") === null) {
      sessionStorage.setItem("explorerScrollTop", "0");
      revealInitialRow = true;
    }
  } catch (_) { /* Storage can be disabled. */ }

  function releaseFirstPaint(explorer, scope) {
    if (!scope || explorer.querySelector(".hide-until-loaded")) return;
    if (revealInitialRow) {
      revealInitialRow = false;
      sessionStorage.removeItem("explorerScrollTop");
      requestAnimationFrame(function () {
        var list = explorer.querySelector(".explorer-ul");
        var row = list && list.querySelector(".active, .folder-button[aria-current='page']");
        if (!row || !row.getClientRects().length) return;
        var bounds = list.getBoundingClientRect();
        var active = row.getBoundingClientRect();
        if (active.top < bounds.top || active.bottom > bounds.bottom) {
          list.scrollTop += active.top - bounds.top - (bounds.height - active.height) / 2;
        }
      });
    }
    var gate = window.__devbookExplorerFirstPaint;
    if (gate) gate.release();
  }

  // name -> inner-svg, inlined as .ns-icons by the component (from lucide-static).
  // Refreshed each apply() so it tracks the current page's frontmatter icons.
  var ICONS = {};
  function readIcons() {
    var el = document.querySelector(".ns-icons");
    if (!el) return {};
    try {
      var m = JSON.parse(el.textContent || "{}");
      return m && typeof m === "object" ? m : {};
    } catch (e) { return {}; }
  }

  function svg(name, cls) {
    var inner = ICONS[name];
    if (!inner) return "";
    return '<svg class="ns-svg ' + (cls || "") + '" xmlns="http://www.w3.org/2000/svg"' +
      ' width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"' +
      ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      inner + '</svg>';
  }

  // Keep the original elements: Explorer attaches its toggle listener to them.
  // Explorer hijacks folder-title clicks when its indicator has no visible SVG,
  // so a wrapped indicator keeps its SVG and only the glyph changes.
  function syncDisclosureChevrons() {
    var glyph = ICONS["chevron-down"];
    if (!glyph) return;
    document.querySelectorAll(".explorer .desktop-explorer .fold:not(.nav-chevron), .explorer .folder-icon:not(.nav-chevron), .toc-header .fold:not(.nav-chevron)").forEach(function (icon) {
      var svg = icon instanceof SVGElement ? icon : icon.querySelector("svg");
      if (!svg) return;
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = glyph;
      icon.classList.add("nav-chevron");
    });
  }

  function readMap() {
    var el = document.querySelector(".ns-scope-map");
    if (!el) return {};
    try {
      var m = JSON.parse(el.textContent || "{}");
      return m && typeof m === "object" ? m : {};
    } catch (e) { return {}; }
  }

  function normalizeSlug(raw) {
    if (!raw) return "";
    var s = String(raw);
    // A folder's data-folderpath is already a root-relative slug (e.g.
    // "ai--and--ml/index"); only reduce genuinely rooted/absolute values (file
    // hrefs like "/questions") through URL(). Never resolve a bare slug as a
    // path relative to the current page — that would prefix it with the page dir.
    if (/^[a-z]+:\/\//i.test(s) || s.charAt(0) === "/") {
      try { s = new URL(s, location.href).pathname; } catch (e) {}
    }
    return decodeURIComponent(s).replace(/^\/+/, "").replace(/\/+$/, "");
  }

  // Match a slug against the map trying the same key variants ExplorerOrder uses,
  // so a folder note indexed as "Foo/index" still matches the folder path "Foo".
  function lookup(map, slug) {
    if (!slug) return null;
    return map[slug] || map[slug + "/index"] || map[slug.replace(/\/index$/, "")] || null;
  }

  function stripPrefix(s) { return (s || "").replace(/^\d+\s+/, "").trim(); }
  function lastSeg(slug) {
    var parts = normalizeSlug(slug).split("/").filter(Boolean);
    return parts.length ? parts[parts.length - 1] : "";
  }

  function getStored() {
    try { return localStorage.getItem(STORE_KEY) || ALL; } catch (e) { return ALL; }
  }
  function setStored(v) {
    try { localStorage.setItem(STORE_KEY, v); } catch (e) {}
  }

  // Describe a top-level <li>: its scope slug, kind, name, icon and colour. The
  // frontmatter map supplies icon/colour/order/name where available; otherwise we
  // read the node's own label and fall back to a sensible default icon.
  function describe(li, map) {
    var fc = li.querySelector(":scope > .folder-container");
    if (fc && fc.dataset.folderpath != null) {
      var slug = normalizeSlug(fc.dataset.folderpath);
      var meta = lookup(map, slug) || {};
      // Topic folder-notes are pages too: clicking navigates to the topic overview.
      // With folderClickBehavior "link" the container holds an <a> to it; otherwise
      // fall back to the slug minus its trailing /index.
      var flink = fc.querySelector("a[href]");
      return {
        slug: slug,
        kind: "folder",
        menuGroup: "topics",
        li: li,
        href: flink ? flink.getAttribute("href") || flink.href : "/" + slug.replace(/\/index$/, ""),
        name: stripPrefix(meta.name || labelText(fc)),
        icon: meta.icon && ICONS[meta.icon] ? meta.icon : "book",
        color: meta.color || null,
        order: typeof meta.order === "number" ? meta.order : Infinity,
      };
    }
    var a = li.querySelector(":scope > a.nav-file-title");
    if (a) {
      var fslug = normalizeSlug(a.getAttribute("href") || a.href);
      var fmeta = lookup(map, fslug) || {};
      var seg = lastSeg(fslug);
      var segBase = seg.replace(/\.[a-z0-9]+$/i, ""); // drop a trailing extension (e.g. roadmap.canvas)
      var menuGroup = "files";
      if (segBase === "questions") menuGroup = "primary";
      if (segBase === "about" || segBase === "changelog") menuGroup = "hidden";
      return {
        slug: fslug,
        kind: "file",
        menuGroup: menuGroup,
        li: li,
        href: a.getAttribute("href") || a.href, // navigate here on select (files open, not scope)
        name: stripPrefix(fmeta.name || labelText(a)),
        icon:
          fmeta.icon && ICONS[fmeta.icon]
            ? fmeta.icon
            : FILE_ICON_BY_NAME[seg] || FILE_ICON_BY_NAME[segBase] || "file",
        color: menuGroup === "primary" ? "var(--gray)" : fmeta.color || null,
        order: typeof fmeta.order === "number" ? fmeta.order : Infinity,
      };
    }
    return null;
  }

  // The node's own label, ignoring any injected icon spans (which carry no text).
  function labelText(node) {
    return (node.textContent || "").replace(/\s+/g, " ").trim();
  }

  function topLevelEntries(explorer, map) {
    var ul = explorer.querySelector(".explorer-ul");
    if (!ul) return [];
    var out = [];
    Array.prototype.forEach.call(ul.children, function (li) {
      if (li.tagName !== "LI") return;
      var d = describe(li, map);
      if (d) out.push(d);
    });
    // Stable sort by order (unordered entries keep DOM order via the index tie-break).
    out.forEach(function (d, i) { d._i = i; });
    out.sort(function (a, b) { return (a.order - b.order) || (a._i - b._i); });
    return out;
  }

  // ---- dropdown DOM (built once per explorer, refreshed each apply) ----
  function optHtml(o) {
    var attrs =
      ' data-slug="' + escAttr(o.slug) + '" data-kind="' + escAttr(o.kind || "") + '"' +
      (o.href ? ' data-href="' + escAttr(o.href) + '"' : "");
    return '<button type="button" role="option" aria-selected="' + (o.active ? "true" : "false") +
      '" class="ns-opt' + (o.slug === ALL ? " ns-opt-all" : "") + (o.active ? " is-active" : "") +
      '"' + attrs + ' style="--ns-topic:' + escAttr(o.topic) + '">' +
      '<span class="ns-chip">' + svg(o.icon, "ns-chip-svg") + '</span>' +
      '<span class="ns-opt-name">' + escHtml(o.label) + '</span>' +
      '<span class="ns-check">' + svg("check", "ns-check-svg") + '</span></button>';
  }

  function buildMenu(entries, current) {
    var groups = {
      primary: [optHtml({ slug: ALL, topic: "var(--gray)", icon: "house", label: "Home", href: "/", active: current === ALL })],
      topics: [],
      files: [],
    };
    entries.forEach(function (e) {
      if (e.menuGroup === "hidden") return;
      groups[e.menuGroup].push(optHtml({
        slug: e.slug,
        topic: e.color || "var(--secondary)",
        icon: e.icon,
        label: e.name,
        kind: e.kind,
        href: e.href,
        active: current === e.slug,
      }));
    });
    return [groups.primary, groups.topics, groups.files]
      .filter(function (group) { return group.length; })
      .map(function (group) { return group.join(""); })
      .join('<div class="ns-sep" role="presentation"></div>');
  }

  // SPA-navigate when Quartz's router is available, else a full load. Used for
  // file entries (Questions/Roadmap), which open their page rather than scope.
  function navigateTo(href) {
    if (!href) return;
    try {
      var url = new URL(href, location.href);
      if (typeof window.spaNavigate === "function") {
        window.spaNavigate(url);
        return;
      }
      window.location.assign(url.toString());
    } catch (e) {
      window.location.assign(href);
    }
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function escAttr(s) { return escHtml(s).replace(/'/g, "&#39;"); }

  function currentEntry(entries, current) {
    for (var i = 0; i < entries.length; i++) if (entries[i].slug === current) return entries[i];
    return null;
  }

  // The current selectable file, its enclosing top-level folder, or null for Home.
  // Matched by folder href prefix (base-path safe: both the
  // href and location.pathname carry any configured base), longest match wins so a
  // topic whose slug is a prefix of another can't shadow the deeper one.
  function currentPageEntry(entries) {
    var here = normalizeSlug(location.pathname);
    var best = null, bestLen = -1;
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.kind === "file") {
        if (e.menuGroup !== "hidden" && here === e.slug) return e;
        continue;
      }
      var base = normalizeSlug(e.href || e.slug.replace(/\/index$/, ""));
      if (!base) continue;
      if (here === base || here.indexOf(base + "/") === 0) {
        if (base.length > bestLen) { best = e; bestLen = base.length; }
      }
    }
    return best;
  }

  // Below the desktop breakpoint the Explorer folds away behind a hamburger and
  // opens as a panel — full-screen under 768px, a drawer between 768 and 1200.
  // Either way the sidebar itself is just a fixed hamburger box, so the selector
  // has to ride inside the panel. Keep in sync with the $tablet drawer block and
  // the $mobile overlay block in Web/quartz/styles/custom.scss.
  var PANEL_MEDIA = "(max-width: 1200px)";

  function isPanelLayout() {
    return (
      typeof window !== "undefined" && window.matchMedia && window.matchMedia(PANEL_MEDIA).matches
    );
  }

  // Where the selector lives depends on the viewport:
  //   desktop      — the left sidebar, as the explorer's preceding sibling, so it
  //                  sits ABOVE the "Topics" heading (outside nav-files-container);
  //   mobile/tablet — inside the explorer's slide-in panel, above the file tree.
  function placement(explorer) {
    if (isPanelLayout()) {
      var ul = explorer.querySelector(".explorer-ul");
      if (ul && ul.parentNode) return { parent: ul.parentNode, anchor: ul };
    }
    return { parent: explorer.parentNode, anchor: explorer };
  }

  function ensureSelector(explorer) {
    var place = placement(explorer);
    if (!place.parent) return null;
    var scope = document.querySelector(".ns-scope");
    if (!scope) {
      scope = document.createElement("div");
      scope.className = "ns-scope";
      scope.innerHTML =
        '<button type="button" class="ns-trigger" aria-haspopup="listbox" aria-expanded="false">' +
          '<span class="ns-chip ns-trigger-chip"></span>' +
          '<span class="ns-name"></span>' +
          '<span class="ns-chev">' + svg("chevron-down", "ns-chev-svg") + '</span>' +
        '</button>' +
        '<div class="ns-menu">' +
          '<div class="ns-menu-list" role="listbox" aria-label="Sections" tabindex="-1"></div>' +
        '</div>';
      place.parent.insertBefore(scope, place.anchor);
      wireSelector(explorer, scope);
    }
    // Move it to the correct home if the viewport crossed the breakpoint or the
    // tree was rebuilt out from under it.
    if (scope.parentNode !== place.parent || scope.nextElementSibling !== place.anchor) {
      place.parent.insertBefore(scope, place.anchor);
    }
    return scope;
  }

  function updateScrollEdges(list) {
    var maxScroll = list.scrollHeight - list.clientHeight;
    list.classList.toggle("ns-fade-top", maxScroll > 0 && list.scrollTop > 0);
    // scrollTop can be fractional while scrollHeight/clientHeight are integers.
    list.classList.toggle("ns-fade-bottom", maxScroll - Math.max(0, list.scrollTop) > 1);
  }

  function wireSelector(explorer, scope) {
    var trigger = scope.querySelector(".ns-trigger");
    var menu = scope.querySelector(".ns-menu");
    var list = menu.querySelector(".ns-menu-list");
    list.addEventListener("scroll", function () { updateScrollEdges(list); }, { passive: true });

    function open() {
      scope.classList.add("open");
      trigger.setAttribute("aria-expanded", "true");
      var first = menu.querySelector(".ns-opt.is-active") || menu.querySelector(".ns-opt");
      if (first) first.focus();
      updateScrollEdges(list);
    }
    function close(focusTrigger) {
      scope.classList.remove("open");
      trigger.setAttribute("aria-expanded", "false");
      if (focusTrigger) trigger.focus();
    }

    trigger.addEventListener("click", function () {
      scope.classList.contains("open") ? close(false) : open();
    });

    menu.addEventListener("click", function (e) {
      var opt = e.target.closest(".ns-opt");
      if (!opt) return;
      close(true);
      // Every entry becomes the current selection (so the trigger reflects it);
      // a folder also scopes the tree (via select). Every real topic/file entry
      // opens its page — folders to their topic overview, files to the file — while
      // "All topics" (no href) just resets the scope without navigating.
      select(explorer, opt.dataset.slug);
      if (opt.dataset.href) {
        navigateTo(opt.dataset.href);
      }
    });

    // Keyboard: Escape closes; Up/Down/Home/End roving through the options.
    scope.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (scope.classList.contains("open")) { e.preventDefault(); close(true); } return; }
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
        if (!scope.classList.contains("open")) { if (e.target === trigger) { e.preventDefault(); open(); } return; }
        var opts = Array.prototype.slice.call(menu.querySelectorAll(".ns-opt"));
        if (!opts.length) return;
        e.preventDefault();
        var idx = opts.indexOf(document.activeElement);
        if (e.key === "Home") idx = 0;
        else if (e.key === "End") idx = opts.length - 1;
        else if (e.key === "ArrowDown") idx = idx < 0 ? 0 : (idx + 1) % opts.length;
        else idx = idx <= 0 ? opts.length - 1 : idx - 1;
        opts[idx].focus();
      }
    });
  }

  // Close any open menu on an outside click. Installed once for the page lifetime
  // (the selectors persist across nav), so it neither accumulates nor gets torn
  // down out from under a reused selector.
  var clickAwayInstalled = false;
  function installClickAway() {
    if (clickAwayInstalled) return;
    clickAwayInstalled = true;
    document.addEventListener("click", function (e) {
      document.querySelectorAll(".ns-scope.open").forEach(function (scope) {
        if (scope.contains(e.target)) return;
        scope.classList.remove("open");
        var trigger = scope.querySelector(".ns-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Re-place the selector when the viewport crosses the desktop breakpoint (it
  // moves between the sidebar and the explorer's slide-in panel). Installed once.
  var mqlBound = false;
  function bindBreakpoint() {
    if (mqlBound || typeof window === "undefined" || !window.matchMedia) return;
    mqlBound = true;
    window.addEventListener("resize", function () {
      document.querySelectorAll(".ns-scope.open .ns-menu-list").forEach(updateScrollEdges);
    });
    var mql = window.matchMedia(PANEL_MEDIA);
    var onChange = function () { apply(); };
    if (mql.addEventListener) mql.addEventListener("change", onChange);
    else if (mql.addListener) mql.addListener(onChange);
  }

  // ---- scoping: hide non-selected top-level nodes; reveal the chosen folder ----
  function applyScope(entries, current) {
    entries.forEach(function (e, index) {
      var li = e.li;
      li.style.setProperty("--ns-reveal-order", String(index + 2));
      var selected = current === e.slug;
      var scoping = current !== ALL;
      // Primary destinations already have a row in the picker above the tree.
      li.classList.toggle("ns-hidden", e.menuGroup === "primary" || e.menuGroup === "hidden" || (scoping && !selected));
      if (e.kind === "folder") {
        var fc = li.querySelector(":scope > .folder-container");
        var outer = li.querySelector(":scope > .folder-outer");
        var toggle = fc && fc.querySelector(".folder-button, .folder-icon, button");
        if (selected && scoping) {
          // Drop this folder's own header row (the dropdown already labels it)
          // and force it open so its contents show directly under the selector.
          // Mark the folder we forced so we can undo exactly that on unscope.
          if (fc) fc.classList.add("ns-head-hidden");
          if (outer && !outer.classList.contains("open")) {
            outer.classList.add("open");
            outer.dataset.nsForced = "1";
          }
          if (toggle) toggle.setAttribute("aria-expanded", "true");
        } else {
          if (fc) fc.classList.remove("ns-head-hidden");
          // Undo only the open state WE forced (never the plugin's/user's), and
          // never collapse the folder that holds the current page.
          if (outer && outer.dataset.nsForced) {
            delete outer.dataset.nsForced;
            var hasActive = outer.querySelector(
              "a.nav-file-title.active, a.nav-file-title.is-active",
            );
            if (!hasActive) {
              outer.classList.remove("open");
              if (toggle) toggle.setAttribute("aria-expanded", "false");
            }
          }
        }
      }
    });
  }

  function select(explorer, slug) {
    setStored(slug);
    apply(); // re-render all explorers so a change here reflects everywhere
  }

  function markCurrentFolder(explorer, scope) {
    var page = CSS.escape(normalizeSlug(document.body.dataset.slug).replace(/\/index$/, ""));
    var row = explorer.querySelector('.folder-container[data-folderpath="' + page + '/index"], .folder-container[data-folderpath="' + page + '"]');
    var trigger = scope && scope.querySelector(".ns-trigger");
    // In a scoped topic the trigger represents the hidden top-level row.
    var current = row && (row.classList.contains("ns-head-hidden") ? trigger : row.querySelector("a.folder-button"));
    var previous = explorer.querySelector('a.folder-button[aria-current="page"]');
    if (previous && previous !== current) previous.removeAttribute("aria-current");
    if (trigger && trigger !== current) trigger.removeAttribute("aria-current");
    if (current) current.setAttribute("aria-current", "page");
  }

  function renderSelector(explorer, entries, current) {
    var scope = ensureSelector(explorer);
    if (!scope) return null;
    var cur = currentEntry(entries, current);
    var isAll = current === ALL || !cur;
    var chip = scope.querySelector(".ns-trigger-chip");
    var name = scope.querySelector(".ns-name");
    var list = scope.querySelector(".ns-menu-list");
    var label = isAll ? "Home" : cur.name;
    var rootStyle = document.documentElement.style;
    if (isAll) {
      scope.style.setProperty("--ns-topic", "var(--gray)");
      rootStyle.removeProperty("--site-topic");
      if (chip) chip.innerHTML = svg("house", "ns-chip-svg");
    } else {
      scope.style.setProperty("--ns-topic", cur.color || "var(--secondary)");
      rootStyle.setProperty("--site-topic", cur.color || "var(--secondary)");
      if (chip) chip.innerHTML = svg(cur.icon, "ns-chip-svg");
    }
    if (name) name.textContent = label;
    var trigger = scope.querySelector(".ns-trigger");
    if (trigger) trigger.setAttribute("aria-label", "Section: " + label);
    if (list) {
      var html = buildMenu(entries, isAll ? ALL : current);
      // Quartz can render again while the picker is open. Keep keyboard focus
      // and the scroll position when the list of options has not changed.
      if (list.nsMenuHtml !== html) {
        list.innerHTML = html;
        list.nsMenuHtml = html;
      }
      if (scope.classList.contains("open")) updateScrollEdges(list);
    }
    return scope;
  }

  // Set on every real navigation (not on plain re-renders). While true, the next
  // apply() that finds a built tree re-derives the scope from the current URL, so
  // browsing into a topic auto-scopes to it — and clears the flag. A manual "All
  // topics" pick doesn't navigate, so it never sets this and thus survives until
  // the user actually moves to another page.
  var pendingSync = false;

  var busy = false;
  function apply() {
    if (busy) return;
    busy = true;
    try {
      ICONS = readIcons();
      syncDisclosureChevrons();
      var explorers = document.querySelectorAll("div.explorer");
      if (!explorers.length) return;
      var map = readMap();
      if (pendingSync) {
        // The tree is built asynchronously; do this the first apply() that sees it.
        var refEntries = topLevelEntries(explorers[0], map);
        if (refEntries.length) {
          var page = currentPageEntry(refEntries);
          setStored(page ? page.slug : ALL);
          pendingSync = false;
        }
      }
      var current = getStored();
      explorers.forEach(function (explorer) {
        var entries = topLevelEntries(explorer, map);
        if (!entries.length) return;
        // Fall back to ALL when the stored selection no longer exists (renamed or
        // removed entry) so the user is never left with an empty tree.
        var curEntry = current !== ALL ? currentEntry(entries, current) : null;
        if (current !== ALL && !curEntry) current = ALL;
        // The selection drives the trigger for any entry (folder or file), but
        // only a folder scopes the tree — a file is a leaf with nothing to scope
        // to, so its tree stays the full list.
        var scopeSlug = curEntry && curEntry.kind === "folder" ? current : ALL;
        var scope = renderSelector(explorer, entries, current);
        applyScope(entries, scopeSlug);
        markCurrentFolder(explorer, scope);
        releaseFirstPaint(explorer, scope);
      });
    } finally {
      busy = false;
    }
  }

  // The tree is (re)built asynchronously on each nav; observe the list and
  // re-apply. Idempotent guards (busy flag, class toggles) keep our own DOM
  // writes from re-triggering meaningful work.
  function observe() {
    document.querySelectorAll(".explorer-ul").forEach(function (ul) {
      if (ul.dataset.nsObserved) return;
      ul.dataset.nsObserved = "1";
      var obs = new MutationObserver(function () { apply(); });
      obs.observe(ul, { childList: true, subtree: true });
      if (typeof window !== "undefined" && window.addCleanup) {
        window.addCleanup(function () { obs.disconnect(); });
      }
    });
  }

  function run(doSync) {
    if (doSync) pendingSync = true;
    installClickAway(); bindBreakpoint(); observe(); apply();
  }
  // A real navigation re-derives the scope from the new URL; a plain re-render
  // (theme toggle, etc.) must not, so it leaves a manual "All topics" pick intact.
  document.addEventListener("nav", function () { run(true); });
  document.addEventListener("render", function () { run(false); });
  run(true);
})();
