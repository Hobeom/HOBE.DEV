
(function () {
  if (window.__devbookSiteFooter) return;
  window.__devbookSiteFooter = true;

  var resetTimer;

  function reset(link) {
    if (!link) return;
    link.removeAttribute("data-copied");
    link.setAttribute("aria-label", "Copy link");
    link.setAttribute("title", "Copy link");
  }

  document.addEventListener("nav", function () {
    clearTimeout(resetTimer);
    reset(document.querySelector(".site-footer-copy"));
  });

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var link = target.closest(".site-footer-copy");
    if (!link || !navigator.clipboard?.writeText) return;
    var url = link.getAttribute("data-copy-url");
    if (!url) return;

    event.preventDefault();
    navigator.clipboard.writeText(url).then(function () {
      if (!link.isConnected || link.getAttribute("data-copy-url") !== url) return;
      link.setAttribute("data-copied", "true");
      link.setAttribute("aria-label", "Copied");
      link.setAttribute("title", "Copied");
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () { reset(link); }, 1600);
    }).catch(function () {});
  });
})();
