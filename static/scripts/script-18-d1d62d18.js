
(function () {
  function setup() {
    var root = document.querySelector(".questions-index");
    if (!root || root.dataset.qiReady || !window.tabsdown) return;
    root.dataset.qiReady = "true";
    var panels = Array.from(root.querySelectorAll(".qi-topic-panel"));
    var tabsHost = root.querySelector(".qi-tabs");
    if (!panels.length || !tabsHost) return;
    root.querySelectorAll(".qi-scope-control").forEach(function (control) { control.hidden = false; });
    var controller;

    function choose(panel, path, updateHash) {
      var select = panel.querySelector("select");
      var option = Array.from(select.options).find(function (item) { return item.value === path; }) || select.options[0];
      select.value = option.value;
      panel.querySelectorAll(".qi-section").forEach(function (section) {
        var folder = section.dataset.qiPath;
        section.hidden = folder !== option.value && !folder.startsWith(option.value + "/");
      });
      panel.querySelector(".qi-title").textContent = option.dataset.qiTitle;
      var breadcrumb = panel.querySelector(".qi-path");
      breadcrumb.textContent = option.dataset.qiTrail;
      breadcrumb.hidden = option.value === panel.dataset.qiTopic;
      if (updateHash) history.replaceState(history.state, "", "#" + option.dataset.qiAnchor);
    }

    function fromHash() {
      var anchor;
      try { anchor = decodeURIComponent(location.hash.slice(1)); } catch (_) { return null; }
      var option = Array.from(root.querySelectorAll("option")).find(function (item) { return item.dataset.qiAnchor === anchor; });
      if (!option) return null;
      var panel = option.closest(".qi-topic-panel");
      if (controller) controller.setSelection(panel.dataset.qiTopic);
      choose(panel, option.value, false);
      if (controller) reveal(panel);
      return panel;
    }
    function change(event) {
      if (event.target.tagName !== "SELECT") return;
      var panel = event.target.closest(".qi-topic-panel");
      if (panel) choose(panel, event.target.value, true);
    }
    var initialPanel = fromHash();
    if (!initialPanel) {
      initialPanel = panels[0];
      choose(initialPanel, initialPanel.dataset.qiTopic, false);
    }
    controller = window.tabsdown.mountTabs(tabsHost, {
      label: "Question topics",
      tabs: panels.map(function (panel) {
        return {
          id: panel.dataset.qiTopic,
          label: panel.dataset.qiLabel,
          panel: panel,
        };
      }),
      selection: initialPanel.dataset.qiTopic,
      onSelectionChange: function (selection, previous) {
        if (selection === null) {
          if (previous !== null) controller.setSelection(previous);
          return;
        }
        var panel = panels.find(function (item) { return item.dataset.qiTopic === selection; });
        if (panel) { choose(panel, panel.dataset.qiTopic, true); reveal(panel); }
      },
    });
    var tabs = Array.from(tabsHost.querySelectorAll(".tabsdown__tab"));
    function reveal(panel) {
      var tab = tabs[panels.indexOf(panel)];
      if (!tab) return;
      var strip = tab.parentElement;
      var visible = strip.getBoundingClientRect();
      var box = tab.getBoundingClientRect();
      if (box.left >= visible.left && box.right <= visible.right) return;
      strip.scrollLeft += box.left - visible.left - (visible.width - box.width) / 2;
    }
    tabs.forEach(function (tab, index) { tab.dataset.count = panels[index].dataset.qiCount; });
    reveal(initialPanel);
    root.addEventListener("change", change);
    window.addEventListener("hashchange", fromHash);
    window.addCleanup(function () {
      root.removeEventListener("change", change);
      window.removeEventListener("hashchange", fromHash);
      controller.destroy();
      delete root.dataset.qiReady;
    });
  }
  document.addEventListener("nav", setup);
})();
