
(function () {
  if (window.__devbookSkipLink) return;
  window.__devbookSkipLink = true;

  // micromorph drops attributes the fresh page HTML lacks, so re-apply per nav.
  function mark() {
    var center = document.querySelector("#quartz-body > .center");
    if (!center) return;
    center.setAttribute("role", "main");
    // The page body follows the header: <article> on notes, a wrapper holding
    // the article and its listing on folder and tag pages.
    var target = center.querySelector(":scope > .page-header + *") || center;
    target.id = "main-content";
  }

  document.addEventListener("nav", mark);
  document.addEventListener("click", function (e) {
    var t = e.target;
    var link = t && t.closest ? t.closest(".skip-link") : null;
    var target = link ? document.getElementById("main-content") : null;
    if (!target) return;
    e.preventDefault();
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (target.getBoundingClientRect().top < 0) target.scrollIntoView({ block: "start" });
  });
})();
