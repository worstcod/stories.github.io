// Minimal theme sync helper for pre-rendered static SEO story and collection pages
(function () {
  try {
    var mode = localStorage.getItem("retro_theme");
    var root = document.documentElement;
    if (mode === "ambient") root.classList.add("ambient-mode");
    else if (mode === "inverted") root.classList.add("inverted-mode");

    var font = localStorage.getItem("retro_font");
    if (font === "sans") root.classList.add("font-mode-sans");
    else if (font === "mono") root.classList.add("font-mode-mono");
    else root.classList.add("font-mode-serif");

    var scale = parseFloat(localStorage.getItem("retro_font_scale_v1"));
    if (Number.isFinite(scale) && scale >= 0.75 && scale <= 1.45) {
      root.style.setProperty("--reading-font-scale", String(scale));
    }
  } catch (e) {}

  document.addEventListener("DOMContentLoaded", function () {
    var themeBtn = document.getElementById("static-theme-btn");
    if (themeBtn) {
      var modes = ["light", "ambient", "inverted"];
      var labels = { light: "[ THEME: LIGHT ]", ambient: "[ THEME: AMBIENT ]", inverted: "[ THEME: DARK ]" };
      var cur = "light";
      try { cur = localStorage.getItem("retro_theme") || "light"; } catch (e) {}
      if (!labels[cur]) cur = "light";
      themeBtn.textContent = labels[cur];
      themeBtn.addEventListener("click", function () {
        cur = modes[(modes.indexOf(cur) + 1) % modes.length];
        document.documentElement.classList.remove("ambient-mode", "inverted-mode");
        if (cur === "ambient") document.documentElement.classList.add("ambient-mode");
        if (cur === "inverted") document.documentElement.classList.add("inverted-mode");
        themeBtn.textContent = labels[cur];
        try { localStorage.setItem("retro_theme", cur); } catch (e) {}
      });
    }
  });
})();
