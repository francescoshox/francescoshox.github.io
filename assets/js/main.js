// Theme toggle, BibTeX copy, and the animated SERF figure.
(function () {
  var root = document.documentElement;

  // Theme: follow the system until the visitor picks one with the sun/moon button.
  var btn = document.getElementById("themeToggle");
  if (btn) {
    btn.addEventListener("click", function () {
      var current = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      var next = current === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  // Copy BibTeX.
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (!b) return;
    var code = b.parentElement.querySelector("code");
    var text = code ? code.textContent : "";
    var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { selectText(code); });
    } else { selectText(code); }
  });
  function selectText(el) {
    if (!el) return;
    var r = document.createRange(); r.selectNodeContents(el);
    var s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  // SERF figure: elements carry data-a="start,end,kind" (seconds in a 10 s loop).
  // kind: fade (opacity 0→1), unfade (1→0), draw (stroke reveals, arrowhead appears at the end).
  // Without JS, or with reduced motion, the complete figure is shown.
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var figs = Array.prototype.slice.call(document.querySelectorAll("[data-serf]"));
  if (reduce || !figs.length) return;
  var LOOP = 10, OUT0 = 9.1, OUT1 = 9.7;
  figs.forEach(function (svg) {
    var items = Array.prototype.slice.call(svg.querySelectorAll("[data-a]")).map(function (el) {
      var p = el.getAttribute("data-a").split(",");
      var it = { el: el, s: +p[0], e: +p[1], k: p[2] };
      if (it.k === "draw") {
        it.len = el.getTotalLength();
        it.marker = el.getAttribute("data-marker");
        el.style.strokeDasharray = it.len + " " + it.len;
      }
      return it;
    });
    var visible = true, t0 = performance.now();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(svg);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      var t = ((now - t0) / 1000) % LOOP;
      var out = t < OUT0 ? 1 : Math.max(0, 1 - (t - OUT0) / (OUT1 - OUT0));
      items.forEach(function (it) {
        var p = Math.min(1, Math.max(0, (t - it.s) / (it.e - it.s)));
        p = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        if (it.k === "fade") it.el.style.opacity = p * out;
        else if (it.k === "unfade") it.el.style.opacity = 1 - p;
        else if (it.k === "draw") {
          it.el.style.strokeDashoffset = it.len * (1 - p);
          it.el.style.opacity = (p > 0 ? 1 : 0) * out;
          if (it.marker) {
            if (p >= .97) it.el.setAttribute("marker-end", it.marker);
            else it.el.removeAttribute("marker-end");
          }
        }
      });
    }
    requestAnimationFrame(frame);
  });
})();
