
(function () {
  if (window.__devbookExcalidrawEnhance) return;
  window.__devbookExcalidrawEnhance = true;

  var ACTIVE = "excalidraw-active";
  var ICONS = {"zoom-in":"<circle cx=\"11\" cy=\"11\" r=\"8\" /> <line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\" /> <line x1=\"11\" x2=\"11\" y1=\"8\" y2=\"14\" /> <line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\" />","zoom-out":"<circle cx=\"11\" cy=\"11\" r=\"8\" /> <line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\" /> <line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\" />","rotate-ccw":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /> <path d=\"M3 3v5h5\" />"};

  function decorateControls(page) {
    [
      [".excalidraw-zoom-in", "zoom-in"],
      [".excalidraw-zoom-out", "zoom-out"],
      [".excalidraw-reset", "rotate-ccw"]
    ].forEach(function (entry) {
      var button = page.querySelector(entry[0]);
      var inner = ICONS[entry[1]];
      if (!button || !inner) return;
      button.innerHTML = '<svg class="lucide lucide-' + entry[1] + '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
    });
  }

  function pages() {
    return document.querySelectorAll(".excalidraw-page");
  }

  function control(page) {
    return page.querySelector(".excalidraw-container");
  }

  function activate(page) {
    if (page.classList.contains(ACTIVE)) return;
    page.classList.add(ACTIVE);
    var c = control(page);
    if (c) c.setAttribute("aria-pressed", "true");
  }

  function deactivate(page) {
    if (!page.classList.contains(ACTIVE)) return;
    page.classList.remove(ACTIVE);
    var c = control(page);
    if (c) c.setAttribute("aria-pressed", "false");
  }

  function deactivateAll(except) {
    pages().forEach(function (p) { if (p !== except) deactivate(p); });
  }

  function gate(e) {
    if (!e.currentTarget.classList.contains(ACTIVE)) e.stopPropagation();
  }

  function onClick(e) {
    var page = e.currentTarget;
    if (e.target.closest(".excalidraw-controls") || e.target.closest("a")) return;
    if (!page.classList.contains(ACTIVE)) {
      deactivateAll(page);
      activate(page);
    }
  }

  function onKeydown(e) {
    var page = e.currentTarget.closest(".excalidraw-page");
    if (!page) return;
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      if (page.classList.contains(ACTIVE)) { deactivate(page); }
      else { deactivateAll(page); activate(page); }
    } else if (e.key === "Escape" || e.key === "Esc") {
      deactivate(page);
    }
  }

  function setup(page) {
    var container = control(page);
    decorateControls(page);
    if (page.dataset.devbookExc) return;
    page.dataset.devbookExc = "1";

    page.addEventListener("wheel", gate, { capture: true, passive: true });
    page.addEventListener("touchmove", gate, { capture: true, passive: true });
    page.addEventListener("click", onClick);

    if (container) {
      container.setAttribute("tabindex", "0");
      container.setAttribute("role", "button");
      container.setAttribute("aria-pressed", "false");
      container.setAttribute("aria-label", "Activate diagram to pan and zoom; press Escape to release");
      container.addEventListener("keydown", onKeydown);
    }
  }

  function run() {
    pages().forEach(setup);
  }

  function onDocClick(e) {
    if (!e.target.closest(".excalidraw-page")) deactivateAll(null);
  }

  function onDocKeydown(e) {
    if (e.key === "Escape" || e.key === "Esc") deactivateAll(null);
  }

  document.addEventListener("nav", run);
  document.addEventListener("render", run);
  document.addEventListener("click", onDocClick, true);
  document.addEventListener("keydown", onDocKeydown);
  run();
})();
