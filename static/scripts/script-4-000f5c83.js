
(function () {
  if (window.__devbookFloatingButtons) return;
  window.__devbookFloatingButtons = true;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var scrollTicking = false;
  var resizeTicking = false;
  // Interactive surfaces with their own controls along the right edge; on a
  // narrow screen the cluster's corner lands on them.
  var AVOID = ".steptrace, .excalidraw-page";

  function container() {
    return document.querySelector(".floating-buttons");
  }

  // Rides up with the site footer instead of covering its share links.
  function liftAboveFooter(el) {
    var footer = document.querySelector(".site-footer");
    var lift = parseFloat(el.style.getPropertyValue("--floating-lift")) || 0;
    var box = el.getBoundingClientRect();
    var next = 0;
    if (footer) {
      var r = footer.getBoundingClientRect();
      if (r.left < box.right && r.right > box.left) {
        next = Math.max(0, box.bottom + lift + 8 - r.top);
      }
    }
    if (next !== lift) el.style.setProperty("--floating-lift", next + "px");
  }

  function coversControls(el) {
    var box = el.getBoundingClientRect();
    var surfaces = document.querySelectorAll(AVOID);
    for (var i = 0; i < surfaces.length; i++) {
      var r = surfaces[i].getBoundingClientRect();
      if (r.top < box.bottom && r.bottom > box.top && r.left < box.right && r.right > box.left) {
        return true;
      }
    }
    return false;
  }

  function update() {
    var el = container();
    if (!el) return;
    var docEl = document.documentElement;
    var scrollY = window.scrollY;
    var maxScroll = docEl.scrollHeight - docEl.clientHeight;
    var isScrollable = docEl.scrollHeight > docEl.clientHeight + 32;
    var revealThreshold = Math.min(400, window.innerHeight * 0.5);
    liftAboveFooter(el);

    if (isScrollable && scrollY > revealThreshold && !coversControls(el)) {
      el.setAttribute("data-visible", "true");
    } else {
      el.removeAttribute("data-visible");
    }

    var state = "mid";
    if (scrollY <= 4) state = "top";
    else if (scrollY >= maxScroll - 4) state = "bottom";
    docEl.toggleAttribute("data-page-scrolled", state !== "top");

    // The reveal gate only shows the cluster once scrollY passes the threshold,
    // so the "top" extreme is effectively unreachable while visible; the top
    // button's disabled state is wired anyway for completeness.
    var top = el.querySelector('.floating-button[data-action="top"]');
    var bottom = el.querySelector('.floating-button[data-action="bottom"]');
    if (top) top.setAttribute("aria-disabled", state === "top" ? "true" : "false");
    if (bottom) bottom.setAttribute("aria-disabled", state === "bottom" ? "true" : "false");
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () { scrollTicking = false; update(); });
  }

  // Resize can flip isScrollable / change the reveal threshold, so recompute —
  // rAF-throttled like onScroll.
  function onResize() {
    if (resizeTicking) return;
    resizeTicking = true;
    requestAnimationFrame(function () { resizeTicking = false; update(); });
  }

  // The cluster is anchored to the viewport corner (CSS), so layout() only has to
  // re-take ownership of the micromorph-reconciled node on nav: drop the SSR
  // no-JS hidden gate and recompute visibility.
  function layout() {
    var el = container();
    if (!el) return;
    el.removeAttribute("hidden");
    update();
  }

  // Bound ONCE, never via addCleanup (Quartz clears cleanups on every SPA nav,
  // which would tear the feature down). "nav" — not "render", never dispatched
  // here — re-asserts ownership of the micromorph-reconciled node each page.
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  document.addEventListener("nav", layout);

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var btn = target.closest(".floating-button[data-action]");
    if (!btn) return;
    // aria-disabled early-return blocks keyboard Enter/Space too — pointer-events
    // alone only stops mouse clicks on the dimmed extreme-state button.
    if (btn.getAttribute("aria-disabled") === "true") return;
    var action = btn.getAttribute("data-action");
    window.scrollTo({
      top: action === "top" ? 0 : document.documentElement.scrollHeight,
      behavior: reduceMotion.matches ? "auto" : "smooth"
    });
  });

  layout();
})();
