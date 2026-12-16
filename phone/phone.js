// Itv من الجوال: يقرأ إعدادات الشاشة ويرسل التغييرات عبر ntfy.sh
(function () {
  "use strict";
  var C = window.TV_CONFIG, SC = window.TV_SCHEMA, D = window.TV_DEFAULTS;
  var $ = function (id) { return document.getElementById(id); };
  var id = (location.hash || "").replace("#", "").trim().toLowerCase();
  var S = {}, hasApps = true, isAndroid = false, toastT;
  Object.keys(D).forEach(function (k) { S[k] = D[k]; });

  function toast(t) { var e = $("toast"); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { e.hidden = true; }, 1800); }
  function send(body) {
    return fetch(C.relay + "itv-" + id, { method: "POST", body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw 0; toast("وصل للشاشة ✓"); })
      .catch(function () { toast("ما قدرت أرسل، تأكد من النت"); });
  }
  function label(row) {
    var o = row[2].filter(function (x) { return String(x[0]) === String(S[row[0]]); })[0];
    return o ? o[1] : "";
  }
  // يظهر صفوف اللون السادة بس إذا لها معنى، ويلوّن الدائرة جنبها
  function refresh() {
    SC.SCHEMA.forEach(function (g) { g[2].forEach(function (r) {
      var e = $("r_" + r[0]); if (!e) return;
      e.hidden = !SC.shown(r[0], S);
      var sw = e.querySelector(".sw"); if (sw) sw.style.background = SC.swatchColor(r[4], S);
    }); });
  }
  function render() {
    var h = "";
    SC.SCHEMA.forEach(function (g) {
      if (g[0] === "phone" || g[0] === "secret" || (g[0] === "apps" && !hasApps) || (g[0] === "home" && !isAndroid)) return;
      h += '<details class="card"><summary>' + g[1] + "<small>" + g[2].slice(0, 2).map(label).join(" · ") + "</small></summary>";
      g[2].forEach(function (r) {
        h += '<div class="row" id="r_' + r[0] + '"' + (SC.shown(r[0], S) ? "" : " hidden") + '><label for="k_' + r[0] + '">' + (/^plain/.test(r[4] || "") ? '<i class="sw"></i>' : "") + r[1] + '</label><select id="k_' + r[0] + '" data-k="' + r[0] + '">' +
          r[2].map(function (o, i) { return '<option value="' + i + '"' + (String(o[0]) === String(S[r[0]]) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") +
          "</select></div>";
      });
      h += "</details>";
    });
    h += '<button class="ghost" id="reset">إرجاع كل الإعدادات للأصل</button>';
    $("list").innerHTML = h;
    refresh();
    $("reset").onclick = function () { if (confirm("أكيد ترجع كل الإعدادات للأصل؟")) send({ reset: true }); };
    Array.prototype.forEach.call(document.querySelectorAll("select"), function (sel) {
      sel.onchange = function () {
        var k = sel.getAttribute("data-k"), row = SC.SCHEMA.reduce(function (a, g) { return a || g[2].filter(function (r) { return r[0] === k; })[0]; }, null);
        var v = row[2][+sel.value][0], o = {}; o[k] = v; S[k] = v;
        send({ set: o });
        var sum = sel.closest("details").querySelector("small"), g = SC.SCHEMA.filter(function (g) { return g[2].indexOf(row) >= 0; })[0];
        sum.textContent = g[2].slice(0, 2).map(label).join(" · ");
        refresh();
      };
    });
  }
  function loadState() {
    return fetch(C.relay + "itv-" + id + "-s/json?poll=1&since=12h").then(function (r) { return r.text(); }).then(function (t) {
      var last = null;
      t.split("\n").forEach(function (l) { try { var e = JSON.parse(l); if (e.event === "message") last = e; } catch (x) {} });
      if (!last) { $("status").textContent = "متصل. ما وصلتني إعدادات الشاشة، افتح صفحة الجوال في التلفزيون مرة"; return; }
      var m = JSON.parse(last.message);
      Object.keys(m.s || {}).forEach(function (k) { S[k] = m.s[k]; });
      hasApps = !!m.apps; isAndroid = !!m.android; $("ver").textContent = "Itv " + (m.v || "");
      $("status").textContent = "متصل بشاشتك. أي تغيير يوصل خلال ثواني";
    }).catch(function () { $("status").textContent = "ما قدرت أتصل، تأكد من النت"; });
  }
  if (!/^[a-z0-9]{8,20}$/.test(id)) {
    $("codeBox").hidden = false; $("status").textContent = "امسح الرمز اللي في التلفزيون أو اكتبه هنا";
    $("codeForm").onsubmit = function (e) { e.preventDefault(); location.hash = $("codeIn").value.trim().toLowerCase(); location.reload(); };
    return;
  }
  loadState().then(render);
})();
