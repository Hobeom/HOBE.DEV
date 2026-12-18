
(function () {
  const DEFAULTS = {"folderClosed":"book","folderOpen":"book-open","fileIdle":"file","fileActive":"file-text"};

  // name -> inner-svg, inlined as .ec-icons by the component (from lucide-static).
  // Refreshed each decorate() so it tracks the current page's frontmatter icons.
  var ICONS = {};
  function readIcons() {
    const el = document.querySelector(".ec-icons");
    if (!el) return {};
    try {
      const m = JSON.parse(el.textContent || "{}");
      return m && typeof m === "object" ? m : {};
    } catch (e) {
      return {};
    }
  }

  function svg(name, cls) {
    const inner = ICONS[name];
    if (!inner) return "";
    return '<svg class="ec-svg ' + cls + '" xmlns="http://www.w3.org/2000/svg"' +
      ' width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"' +
      ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      inner + '</svg>';
  }

  // slug -> assigned icon name, inlined by the component from note frontmatter.
  function readMap() {
    const el = document.querySelector(".ec-icon-map");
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

  function pickAssigned(map, slug) {
    if (!slug) return null;
    const name = map[slug] || map[slug + "/index"] || map[slug.replace(/\/index$/, "")] || null;
    return name && ICONS[name] ? name : null;
  }

  // slug -> topic colour (a CSS colour string), inlined by the component from the
  // topic folder-notes' `color:` frontmatter — the same value the scope selector
  // tints its chip with.
  function readColorMap() {
    const el = document.querySelector(".ec-color-map");
    if (!el) return {};
    try {
      const m = JSON.parse(el.textContent || "{}");
      return m && typeof m === "object" ? m : {};
    } catch (e) {
      return {};
    }
  }

  // Both rails use the destination's root folder for its topic colour.
  function topicColor(slug, colorMap) {
    const topic = slug.split("/", 1)[0];
    return colorMap[topic + "/index"] || (slug.includes("/") && colorMap[topic]) || null;
  }

  // The browser resolves relative backlink hrefs against the current page.
  // Keep a folder's index suffix so its default glyph agrees with the tree.
  function linkSlug(link) {
    const base = document.body.dataset.basepath || "";
    const path = link.pathname;
    const local = base && (path === base || path.startsWith(base + "/")) ? path.slice(base.length) : path;
    const slug = normalizeSlug(local);
    if (!slug) return "index";
    return local.endsWith("/") ? slug + "/index" : slug;
  }

  function decorateFolders(explorer, map, colorMap) {
    explorer.querySelectorAll(".folder-container").forEach(function (c) {
      if (c.dataset.ec) return;
      c.dataset.ec = "1";
      const slug = normalizeSlug(c.dataset.folderpath);
      const name = pickAssigned(map, slug);
      // An assigned icon is used for both states; otherwise book -> book-open.
      const closed = name || DEFAULTS.folderClosed;
      const open = name || DEFAULTS.folderOpen;
      const span = document.createElement("span");
      span.className = "ec-ico ec-folder-ico" + (name ? " ec-assigned" : "");
      span.innerHTML = svg(closed, "ec-folder-closed") + svg(open, "ec-folder-open");
      // Tint the glyph to its topic's colour (the design puts the accent on the
      // folder icon); nested folders inherit their top-level topic's hue.
      const color = topicColor(slug, colorMap);
      if (color) span.style.setProperty("--ec-topic", color);
      const chevron = c.querySelector(".folder-icon");
      if (chevron && chevron.nextSibling) c.insertBefore(span, chevron.nextSibling);
      else if (chevron) c.appendChild(span);
      else c.insertBefore(span, c.firstChild);
    });
  }

  function decorateFiles(explorer, map, colorMap) {
    explorer.querySelectorAll("a.nav-file-title").forEach(function (a) {
      if (a.dataset.ec) return;
      a.dataset.ec = "1";
      const slug = linkSlug(a);
      const name = pickAssigned(map, slug);
      const idle = name || DEFAULTS.fileIdle;
      const active = name || DEFAULTS.fileActive;
      const span = document.createElement("span");
      span.className = "ec-ico ec-file-ico" + (name ? " ec-assigned" : "");
      span.innerHTML = svg(idle, "ec-file-idle") + svg(active, "ec-file-active");
      // Same subtree tint as the folder glyph, so a page under a topic carries
      // that topic's hue; root pages (Credits, Questions, Roadmap) have no topic
      // folder above them, so topicColor returns null and the icon falls back to
      // the accent.
      const color = topicColor(slug, colorMap);
      if (color) span.style.setProperty("--ec-topic", color);
      a.insertBefore(span, a.firstChild);
    });
  }

  function decorateBacklinks(map, colorMap) {
    const currentPage = (document.body.dataset.slug || "").replace(/\/index$/, "");
    document.querySelectorAll(".backlinks li > a.internal").forEach(function (link) {
      const slug = linkSlug(link);
      const current = slug.replace(/\/index$/, "") === currentPage;
      const unchanged = current === (link.getAttribute("aria-current") === "page");
      if (unchanged && link.firstElementChild?.dataset.ecTarget === slug) return;
      if (current) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
      const topic = slug.split("/", 1)[0];
      const primary = slug === "index" || slug === "questions";
      const name = slug === "index" ? "house" : slug === "questions" ? "circle-help"
        : pickAssigned(map, topic) || (slug.includes("/") ? DEFAULTS.folderClosed : DEFAULTS.fileIdle);
      const icon = document.createElement("span");
      icon.className = "ec-ico";
      icon.dataset.ecTarget = slug;
      icon.innerHTML = svg(name, "");
      const color = primary ? "var(--gray)" : topicColor(slug, colorMap);
      if (color) icon.style.setProperty("--ec-topic", color);
      if (link.firstElementChild?.hasAttribute("data-ec-target")) link.firstElementChild.replaceWith(icon);
      else link.prepend(icon);
    });
  }

  let busy = false;
  function decorate() {
    if (busy) return;
    busy = true;
    try {
      ICONS = readIcons();
      const explorers = document.querySelectorAll("div.explorer");
      const map = readMap();
      const colorMap = readColorMap();
      const color = topicColor(document.body.dataset.slug || "", colorMap);
      document.querySelectorAll(".toc").forEach(function (toc) {
        if (color) toc.style.setProperty("--ec-topic", color);
        else toc.style.removeProperty("--ec-topic");
      });
      decorateBacklinks(map, colorMap);
      explorers.forEach(function (ex) {
        decorateFolders(ex, map, colorMap);
        decorateFiles(ex, map, colorMap);
      });
    } finally {
      busy = false;
    }
  }

  // The tree is (re)built asynchronously on each nav; a MutationObserver on the
  // list is the reliable hook. Decoration is idempotent (data-ec guards), so the
  // observer firing on our own inserts simply finds nothing new and settles.
  function observe() {
    document.querySelectorAll(".explorer-ul").forEach(function (ul) {
      if (ul.dataset.ecObserved) return;
      ul.dataset.ecObserved = "1";
      const obs = new MutationObserver(function () { decorate(); });
      obs.observe(ul, { childList: true, subtree: true });
      if (typeof window !== "undefined" && window.addCleanup) {
        window.addCleanup(function () { obs.disconnect(); });
      }
    });
  }

  function run() { observe(); decorate(); }
  document.addEventListener("nav", run);
  document.addEventListener("render", run);
  run();
})();
