// Itv: يشغّل الملفات. إذا فيه تحديث نزل من داخل التطبيق نشغّل النسخة الأحدث من jsDelivr، وإذا فشلت نرجع للنسخة المثبتة
(function () {
  "use strict";
  var BUILT = "1.4.1"; // النسخة المثبتة (تتغير مع VERSION)
  var me = document.currentScript || document.querySelector("script[data-files]");
  var FILES = me.getAttribute("data-files").split(/\s+/);
  window.TV_BUILT = BUILT;
  function newer(a, b) {
    a = String(a).split("."); b = String(b).split(".");
    for (var i = 0; i < 3; i++) { var x = +a[i] || 0, y = +b[i] || 0; if (x !== y) return x > y; }
    return false;
  }
  window.TV_NEWER = newer;
  function load(list, base, done, fail) {
    var i = 0;
    (function next() {
      if (i >= list.length) return done && done();
      var s = document.createElement("script");
      s.src = base + list[i++];
      s.onload = next;
      s.onerror = function () { if (fail) fail(); };
      document.body.appendChild(s);
    })();
  }
  function local() { window.TV_RUNNING = BUILT; load(FILES, ""); }

  var ota = null;
  try { ota = JSON.parse(localStorage.getItem("tv.ota")); } catch (e) {}
  var failed = false; try { failed = sessionStorage.getItem("tv.otaFailed") === "1"; } catch (e) {}
  if (!ota || !ota.base || !newer(ota.ver, BUILT) || failed || !window.fetch) return local();

  // نسخة أحدث: نجيب الصفحة، نبدّل المحتوى، ونشغّل ملفاتها
  var gaveUp = false;
  function giveUp() {
    if (gaveUp) return; gaveUp = true;
    try { sessionStorage.setItem("tv.otaFailed", "1"); } catch (e) {}
    location.reload();
  }
  var timer = setTimeout(giveUp, 15000);
  function run(html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var bs = doc.querySelector("script[data-files]");
    if (!bs || !doc.getElementById("stage")) throw new Error("bad page");
    var files = bs.getAttribute("data-files").split(/\s+/);
    var b = document.createElement("base"); b.href = ota.base; document.head.appendChild(b);
    var css = document.querySelector('link[href="style.css"]'); if (css) css.href = ota.base + "style.css";
    Array.prototype.forEach.call(document.body.querySelectorAll("body > :not(script)"), function (e) { e.parentNode.removeChild(e); });
    Array.prototype.forEach.call(doc.body.children, function (e) { if (e.tagName !== "SCRIPT") document.body.insertBefore(document.importNode(e, true), me); });
    window.TV_RUNNING = ota.ver;
    load(files, ota.base, function () { clearTimeout(timer); }, giveUp);
  }
  fetch(ota.base + "index.html").then(function (r) { if (!r.ok) throw 0; return r.text(); })
    .then(function (t) { try { localStorage.setItem("tv.otaHtml", t); } catch (e) {} return t; })
    .catch(function () { var t = localStorage.getItem("tv.otaHtml"); if (!t) throw 0; return t; })
    .then(run).catch(giveUp);
})();
