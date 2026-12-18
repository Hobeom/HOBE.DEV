
(function () {
  function readMap() {
    const el = document.querySelector(".eo-order-map");
    if (!el) return {};
    try {
      const m = JSON.parse(el.textContent || "{}");
      return m && typeof m === "object" ? m : {};
    } catch (e) {
      return {};
    }
  }

  function normalizeSlug(raw) {
    if (!raw) return "";
    let s = String(raw);
    // A folder's data-folderpath is already a root-relative slug (e.g.
    // "ai--and--ml/index"); only reduce genuinely rooted/absolute values (file
    // hrefs like "/questions") through URL(). Resolving a bare slug relative to
    // the current page would prefix it with the page dir and break the map join.
    if (/^[a-z]+:\/\//i.test(s) || s.charAt(0) === "/") {
      try { s = new URL(s, location.href).pathname; } catch (e) {}
    }
    return decodeURIComponent(s).replace(/^\/+/, "").replace(/\/+$/, "");
  }

  // slug -> order, trying the same key variants ExplorerIcons uses so a folder
  // note indexed as "Foo/index" still matches the folder path "Foo".
  function lookup(map, slug) {
    if (!slug) return undefined;
    const v = map[slug] != null ? map[slug]
      : map[slug + "/index"] != null ? map[slug + "/index"]
      : map[slug.replace(/\/index$/, "")];
    return typeof v === "number" && isFinite(v) ? v : undefined;
  }

  function orderOf(li, map) {
    // Top-level folder: its own .folder-container carries data-folderpath (slug).
    const fc = li.querySelector(":scope > .folder-container");
    if (fc && fc.dataset.folderpath != null) {
      const o = lookup(map, normalizeSlug(fc.dataset.folderpath));
      if (o !== undefined) return o;
    }
    // Top-level file: its anchor's href is the slug.
    const a = li.querySelector(":scope > a.nav-file-title");
    if (a) {
      const o = lookup(map, normalizeSlug(a.getAttribute("href") || a.href));
      if (o !== undefined) return o;
    }
    return Infinity; // unordered nodes keep their relative (alphabetical) place
  }

  function reorderList(ul, map) {
    const items = Array.prototype.filter.call(
      ul.children, function (el) { return el.tagName === "LI"; }
    );
    if (items.length < 2) return;
    // Decorate-sort-undecorate for a stable sort keyed on (order, original index).
    const decorated = items.map(function (li, i) { return { li: li, o: orderOf(li, map), i: i }; });
    const sorted = decorated.slice().sort(function (a, b) { return (a.o - b.o) || (a.i - b.i); });
    // Idempotency guard: bail unless the order actually changed.
    var changed = false;
    for (var k = 0; k < sorted.length; k++) {
      if (sorted[k].li !== items[k]) { changed = true; break; }
    }
    if (!changed) return;
    sorted.forEach(function (d) { ul.appendChild(d.li); });
  }

  var busy = false;
  function reorder() {
    if (busy) return;
    busy = true;
    try {
      const map = readMap();
      // Only the root list (.explorer-ul) is reordered; nested folders keep the
      // plugin's alphabetical order.
      document.querySelectorAll("div.explorer").forEach(function (explorer) {
        const ul = explorer.querySelector(".explorer-ul");
        if (!ul) return;
        reorderList(ul, map);
      });
    } finally {
      busy = false;
    }
  }

  // The tree is (re)built asynchronously on each nav; observe the list and
  // reorder. The idempotency guard means our own moves don't re-trigger work.
  function observe() {
    document.querySelectorAll(".explorer-ul").forEach(function (ul) {
      if (ul.dataset.eoObserved) return;
      ul.dataset.eoObserved = "1";
      const obs = new MutationObserver(function () { reorder(); });
      obs.observe(ul, { childList: true, subtree: true });
      if (typeof window !== "undefined" && window.addCleanup) {
        window.addCleanup(function () { obs.disconnect(); });
      }
    });
  }

  function run() { observe(); reorder(); }
  document.addEventListener("nav", run);
  document.addEventListener("render", run);
  run();
})();
