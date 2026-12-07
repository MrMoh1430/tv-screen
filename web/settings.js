// الإعدادات: حفظها، وشاشة تعديلها بالريموت، والشريط العلوي، وصف التطبيقات، والتنقل بالأسهم
(function () {
  "use strict";
  var D = window.TV_DEFAULTS, K = window.TV_CATALOG;
  if (!window.BG_LIST || !window.BG_LIST.length) window.BG_LIST = window.BG_FALLBACK || [];
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  // ---------- تحميل وحفظ ----------
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem("tv.settings")) || {}; } catch (e) {}
  var S = {}; Object.keys(D).forEach(function (k) { S[k] = saved.hasOwnProperty(k) ? saved[k] : D[k]; });
  window.SET = S;
  function persist() { try { localStorage.setItem("tv.settings", JSON.stringify(S)); } catch (e) {} }
  window.TVSET = {
    city: function () { var c = K.cities.filter(function (x) { return x[0] === S.city; })[0] || K.cities[0]; return { id: c[0], ar: c[1], lat: c[2], lon: c[3] }; },
    team: function () { var t = K.teams.filter(function (x) { return x[0] === S.team; })[0] || K.teams[0]; return { name: t[0], ar: t[1], id: t[2] || "" }; },
    newsUrl: function () { var n = K.news.filter(function (x) { return x[0] === S.news; })[0] || K.news[0]; return n[2].replace("{team}", encodeURIComponent(TVSET.team().ar)); },
    newsName: function () { var n = K.news.filter(function (x) { return x[0] === S.news; })[0] || K.news[0]; return n[1]; }
  };

  // ---------- قائمة الإعدادات ----------
  var ON = [[true, "ظاهر"], [false, "مخفي"]];
  // اسم، عربي، اللون، لون النص فوقه
  var ACCENTS = [["gold", "ذهبي", "#f2c46d", "#1a1205"], ["blue", "أزرق", "#5aa2ff", "#04142e"], ["mint", "نعناعي", "#5fe0b0", "#04231a"],
    ["rose", "وردي", "#ff8fb8", "#2e0616"], ["violet", "بنفسجي", "#b79bff", "#160c33"], ["orange", "برتقالي", "#ffa45c", "#2b1200"],
    ["sand", "رملي", "#e8d3b0", "#231a0c"], ["white", "أبيض", "#ffffff", "#111111"]];
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  var TEXTC = [["auto", "تلقائي", ""], ["white", "أبيض ناصع", "#ffffff"], ["cream", "كريمي", "#fbf2e0"], ["sand", "رملي", "#ecd9b4"],
    ["sky", "أزرق سماوي", "#d6e8ff"], ["mint", "نعناعي فاتح", "#d4f7e8"], ["accent", "نفس اللون المميز", "acc"]];
  // كل قسم صفحة خاصة: [المعرف، الاسم، الإعدادات، أزرار إضافية]
  var SCHEMA = [
    ["font", "الخط", [
      ["fontScale", "حجم الخط", [[0.85, "صغير"], [1, "عادي"], [1.15, "كبير"], [1.3, "كبير جدًا"]]],
      ["textColor", "لون الخط", TEXTC.map(function (c) { return [c[0], c[1]]; }), "", "text"],
      ["fontWeight", "سماكة الخط", [["normal", "عادي"], ["bold", "عريض"]]],
      ["textShadow", "ظل الخط", [["off", "بدون"], ["soft", "خفيف"], ["strong", "قوي (أوضح فوق الصور)"]]],
      ["clockSize", "حجم الساعة", [[0.8, "صغير"], [1, "عادي"], [1.2, "كبير"]]]
    ]],
    ["colors", "الألوان", [
      ["accent", "اللون المميز", ACCENTS.map(function (a) { return [a[0], a[1]]; }), "", "acc"],
      ["cards", "شكل البطاقات", [["glass", "زجاجي ضبابي"], ["light", "فاتح"], ["clear", "شفاف"], ["normal", "عادي"], ["dark", "غامق"]]]
    ]],
    ["bg", "الخلفية", [
      ["sky", "نوع الخلفية", [["photos", "صور طبيعة"], ["auto", "صحراء تتغير مع الوقت"], ["day", "صحراء نهار"], ["sunset", "صحراء غروب"], ["night", "صحراء ليل"], ["plain", "لون سادة"]]],
      ["bgPick", "الصورة", [["all", "كل الصور بالتناوب"]].concat((window.BG_LIST || []).map(function (b) { return [b.file, b.name]; }))],
      ["bgEvery", "تبديل الصورة كل", [[10, "١٠ دقائق"], [30, "٣٠ دقيقة"], [60, "ساعة"], [1440, "يوم"]]]
    ]],
    ["sections", "الأقسام", [
      ["showClock", "الساعة والتاريخ", ON], ["showDhikr", "الأذكار", ON], ["showPrayer", "مواقيت الصلاة", ON],
      ["showMatch", "المباراة القادمة", ON], ["showLast", "آخر نتيجة", ON], ["showWeather", "الطقس", ON], ["showNews", "الأخبار", ON]
    ]],
    ["clock", "الساعة والأرقام", [
      ["clock24", "نظام الساعة", [[false, "١٢ ساعة"], [true, "٢٤ ساعة"]]],
      ["digits", "الأرقام", [["ar", "عربية ١٢٣"], ["en", "إنجليزية 123"]]]
    ]],
    ["prayer", "الصلاة والأذكار", [
      ["city", "المدينة", K.cities.map(function (c) { return [c[0], c[1]]; })],
      ["method", "طريقة الحساب", K.methods],
      ["dhikrMode", "الأذكار المعروضة", [["auto", "صباح ومساء حسب الوقت"], ["general", "أذكار عامة فقط"]]],
      ["dhikrEvery", "تبديل الذكر كل", [[10, "١٠ ثوانٍ"], [15, "١٥ ثانية"], [30, "٣٠ ثانية"], [60, "دقيقة"]]]
    ]],
    ["match", "المباريات", [["team", "فريقك", K.teams.map(function (t) { return [t[0], t[1]]; })]]],
    ["news", "الأخبار", [
      ["news", "المصدر", K.news.map(function (n) { return [n[0], n[1]]; })],
      ["newsCount", "عدد الأخبار", [[3, "٣"], [4, "٤"], [5, "٥"]]]
    ]],
    ["weather", "الطقس", [["weatherDays", "أيام التوقعات", [[3, "٣ أيام"], [5, "٥ أيام"]]]]],
    ["apps", "التطبيقات", [
      ["showApps", "صف التطبيقات", ON],
      ["showSystemApps", "تطبيقات النظام", [[false, "مخفية"], [true, "ظاهرة"]]]
    ], [["pickFav", "اختيار التطبيقات المفضلة"], ["pickHide", "إخفاء تطبيقات من القائمة"]]],
    ["perf", "الحركة والأداء", [
      ["motion", "الحركة", [["calm", "حركة هادئة"], ["off", "بدون حركة"]]],
      ["perf", "الأداء", [["auto", "تلقائي"], ["lite", "خفيف وسريع"], ["full", "كل التأثيرات (للأجهزة القوية)"]]]
    ]]
  ];
  var H = window.TVHOST, hasApps = !!H;
  var changed = false, page = null; // page = null يعني قائمة الأقسام
  var LOOK = { fontScale: 1, accent: 1, cards: 1, textColor: 1, fontWeight: 1, textShadow: 1, clockSize: 1, motion: 1 };

  function valLabel(row) {
    var v = S[row[0]], o = row[2].filter(function (x) { return x[0] === v; })[0];
    return o ? o[1] : String(v);
  }
  function swatch(row) {
    var c = "";
    if (row[4] === "acc") c = (ACCENTS.filter(function (a) { return a[0] === S.accent; })[0] || ACCENTS[0])[2];
    if (row[4] === "text") { var t = TEXTC.filter(function (x) { return x[0] === S.textColor; })[0] || TEXTC[0]; c = t[2] === "acc" ? "var(--gold)" : (t[2] || "var(--ink)"); }
    return c ? '<i class="sw" style="background:' + c + '"></i>' : "";
  }
  function rowHtml(r) {
    return '<div class="row focusable" tabindex="-1" data-k="' + r[0] + '"><span>' + r[1] + '</span><span class="val">' + swatch(r) + '‹ <b>' + esc(valLabel(r)) + "</b> ›</span></div>";
  }
  function btn(act, label, extra) { return '<div class="row focusable" tabindex="-1" data-act="' + act + '"' + (extra || "") + '><span>' + label + '</span><span class="val">' + (act.indexOf("cat:") === 0 ? "‹" : "OK") + "</span></div>"; }
  function cats() { return SCHEMA.filter(function (g) { return g[0] !== "apps" || hasApps; }); }
  function summary(g) { return g[2].slice(0, 2).map(valLabel).join(" · "); }
  function buildPanel(focusCat) {
    var g = page && SCHEMA.filter(function (x) { return x[0] === page; })[0];
    var h = '<div class="panel-head"><h2>' + (g ? '<span class="muted crumb">الإعدادات ›</span> ' + g[1] : "الإعدادات") +
      ' <small class="muted">Itv ' + (window.TV_VERSION || "") + '</small></h2><span class="muted">' +
      (g ? "يمين ويسار للتغيير، رجوع للأقسام" : "اختر القسم واضغط OK") + '</span></div><div class="panel-body">';
    if (g) {
      if (page === "font") h += '<div class="preview" id="fontPreview"><span class="pt">١٠:٣٠</span><span>هذا شكل الخط على الشاشة</span></div>';
      h += g[2].map(rowHtml).join("");
      (g[3] || []).forEach(function (a) { h += btn(a[0], a[1]); });
      h += '<h3></h3>' + btn("back", "رجوع للأقسام");
    } else {
      h += cats().map(function (c) {
        return '<div class="row cat focusable" tabindex="-1" data-act="cat:' + c[0] + '"><span>' + c[1] + '</span><span class="val"><em>' + esc(summary(c)) + '</em> ›</span></div>';
      }).join("");
      h += '<h3></h3>' + btn("reset", "إرجاع كل الإعدادات للأصل") + btn("close", "حفظ وإغلاق");
    }
    $("settings").innerHTML = h + "</div>";
    if (focusCat) focusEl($("settings").querySelector('[data-act="cat:' + focusCat + '"]'));
    else focusFirst();
  }
  function rowOf(k) { for (var i = 0; i < SCHEMA.length; i++) for (var j = 0; j < SCHEMA[i][2].length; j++) if (SCHEMA[i][2][j][0] === k) return SCHEMA[i][2][j]; }
  function cycle(el, dir) {
    var k = el.getAttribute("data-k"); if (!k) return;
    var r = rowOf(k), opts = r[2], i = 0;
    for (var j = 0; j < opts.length; j++) if (opts[j][0] === S[k]) i = j;
    S[k] = opts[(i + dir + opts.length) % opts.length][0];
    persist(); changed = true;
    if (LOOK[k]) applyLook();
    el.querySelector(".val").innerHTML = swatch(r) + "‹ <b>" + esc(valLabel(r)) + "</b> ›";
    if (k === "accent" || k === "textColor") Array.prototype.forEach.call($("settings").querySelectorAll("[data-k]"), function (e) {
      var rr = rowOf(e.getAttribute("data-k")); if (rr[4]) e.querySelector(".val").innerHTML = swatch(rr) + "‹ <b>" + esc(valLabel(rr)) + "</b> ›";
    });
  }
  function act(el) {
    var a = el.getAttribute("data-act");
    if (!a) return cycle(el, 1);
    if (a.indexOf("cat:") === 0) { page = a.slice(4); return buildPanel(); }
    if (a === "back") return subBack();
    if (a === "close") return closeLayer();
    if (a === "reset") { localStorage.removeItem("tv.settings"); location.reload(); return; }
    if (a === "pickFav") return openApps("fav");
    if (a === "pickHide") return openApps("hide");
  }
  function subBack() { var c = page; page = null; buildPanel(c); }

  // ---------- طبقات العرض ----------
  var layer = "main";
  function openSettings(cat) { page = cat || null; $("settings").hidden = false; layer = "settings"; buildPanel(); }
  function closeLayer() {
    if (layer === "settings" && page) return subBack();
    if (layer === "settings") { $("settings").hidden = true; layer = "main"; if (changed) location.reload(); else focusFirst(); }
    else if (layer === "apps" && picking) { $("allApps").hidden = true; picking = false; openSettings("apps"); }
    else if (layer === "apps") { $("allApps").hidden = true; layer = "main"; if (changed) location.reload(); else focusFirst(); }
  }
  window.tvBack = function () { if (layer !== "main") { closeLayer(); return true; } return false; };

  // ---------- التطبيقات (أندرويد) ----------
  var APPS = [];
  var appsAt = 0;
  function visible(a) { return S.hiddenApps.indexOf(a.pkg) < 0 && (S.showSystemApps || !a.sys); }
  // نجيب القائمة مرة كل ١٠ دقائق بس، لأن قراءتها ثقيلة على التلفزيون
  function loadApps(cb) {
    if (APPS.length && Date.now() - appsAt < 600000) return cb();
    H.apps(function (list) { APPS = list || []; appsAt = Date.now(); cb(); });
  }
  function tile(a, fav, hid) {
    return '<div class="app focusable' + (hid ? " hid" : "") + '" tabindex="-1" data-pkg="' + esc(a.pkg) + '">' +
      (a.icon ? '<img src="' + esc(a.icon) + '" alt="" onerror="this.style.display=\'none\'">' : "") +
      "<span>" + esc(a.label) + "</span>" + (fav ? '<i class="star">★</i>' : "") + (hid ? '<i class="star">مخفي</i>' : "") + "</div>";
  }
  var picking = false; // false أو "fav" أو "hide"
  function openApps(pick) {
    picking = pick || false;
    $("settings").hidden = true; $("allApps").hidden = false; layer = "apps";
    $("allApps").innerHTML = '<div class="panel-head"><h2>كل التطبيقات</h2></div><p class="muted">جاري التحميل…</p>';
    loadApps(function () {
    var list = picking === "hide" ? APPS.filter(function (a) { return S.showSystemApps || !a.sys; }) : APPS.filter(visible);
    var title = picking === "fav" ? "اختر المفضلة (OK للتثبيت)" : picking === "hide" ? "اختر التطبيقات اللي تبي تخفيها (OK)" : "كل التطبيقات";
    $("allApps").innerHTML = '<div class="panel-head"><h2>' + title + '</h2><span class="muted">رجوع للإغلاق</span></div><div class="grid">' +
      (list.length ? list.map(function (a) {
        return tile(a, picking === "fav" && S.favApps.indexOf(a.pkg) >= 0, picking === "hide" && S.hiddenApps.indexOf(a.pkg) >= 0);
      }).join("")
        : '<p class="muted">التلفزيون ما سمح بعرض التطبيقات. استخدم زر Home في الريموت.</p>') + "</div>";
    focusFirst();
    });
  }
  function appPress(el) {
    var pkg = el.getAttribute("data-pkg");
    if (pkg === "__all") return openApps(false);
    if (pkg === "__settings") return H.systemSettings && H.systemSettings();
    if (layer === "apps" && picking) {
      var arr = picking === "fav" ? S.favApps : S.hiddenApps, i = arr.indexOf(pkg);
      if (i >= 0) arr.splice(i, 1); else arr.push(pkg);
      persist(); changed = true;
      var st = el.querySelector(".star");
      if (st) { st.parentNode.removeChild(st); el.classList.remove("hid"); }
      else { el.insertAdjacentHTML("beforeend", '<i class="star">' + (picking === "fav" ? "★" : "مخفي") + "</i>"); if (picking === "hide") el.classList.add("hid"); }
      return;
    }
    H.launch(pkg);
  }
  function buildAppsRow() {
    if (!hasApps || !S.showApps) return;
    loadApps(function () {
    if (!APPS.length) return;
    var fav = S.favApps.length ? S.favApps : APPS.filter(visible).slice(0, 7).map(function (a) { return a.pkg; });
    var list = fav.map(function (p) { return APPS.filter(function (a) { return a.pkg === p; })[0]; }).filter(Boolean);
    $("appsRow").innerHTML = list.map(function (a) { return tile(a); }).join("") + tile({ pkg: "__all", label: "كل التطبيقات" });
    $("appsRow").hidden = false; document.body.classList.add("has-apps");
    });
  }

  // ---------- الشريط العلوي ----------
  function buildTopbar() {
    var h = '<button class="tb focusable" tabindex="-1" id="btnSettings">⚙ الإعدادات</button>';
    if (hasApps) h += '<button class="tb focusable" tabindex="-1" id="btnApps">▦ كل التطبيقات</button>';
    if (hasApps && H.systemSettings) h += '<button class="tb focusable" tabindex="-1" id="btnSys">إعدادات التلفزيون</button>';
    $("topbar").innerHTML = h;
  }

  // ---------- التنقل بالأسهم ----------
  function scope() { return layer === "settings" ? $("settings") : layer === "apps" ? $("allApps") : document.getElementById("stage"); }
  function items() {
    return Array.prototype.filter.call(scope().querySelectorAll(".focusable"), function (e) { return e.offsetParent !== null && !e.closest("[hidden]"); });
  }
  function focusEl(e) { if (!e) return; e.focus(); if (e.scrollIntoView) e.scrollIntoView({ block: "nearest" }); }
  function focusFirst() { focusEl(items()[0]); }
  function move(dir) {
    var list = items(), cur = document.activeElement;
    if (list.indexOf(cur) < 0) return focusEl(list[0]);
    var a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, bd = 1e9;
    list.forEach(function (e) {
      if (e === cur) return;
      var b = e.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, dx = bx - ax, dy = by - ay;
      var ok = dir === "up" ? dy < -4 : dir === "down" ? dy > 4 : dir === "left" ? dx < -4 : dx > 4;
      if (!ok) return;
      var d = (dir === "up" || dir === "down") ? Math.abs(dy) + Math.abs(dx) * 3 : Math.abs(dx) + Math.abs(dy) * 3;
      if (d < bd) { bd = d; best = e; }
    });
    focusEl(best);
  }
  var KEYS = { 37: "left", 38: "up", 39: "right", 40: "down", 13: "ok", 27: "back", 8: "back", 461: "back", 10009: "back" };
  document.addEventListener("keydown", function (e) {
    var k = KEYS[e.keyCode]; if (!k) return;
    var cur = document.activeElement, isRow = cur && cur.classList && cur.classList.contains("row");
    if (k === "back") { if (window.tvBack()) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    e.preventDefault();
    if (k === "ok") return press(cur);
    if (isRow && (k === "left" || k === "right")) return cycle(cur, k === "left" ? 1 : -1);
    move(k);
  });
  function press(cur) {
    if (!cur || items().indexOf(cur) < 0) return focusFirst();
    if (cur.classList.contains("row")) return act(cur);
    if (cur.id === "btnSettings") return openSettings();
    if (cur.id === "btnApps") return openApps(false);
    if (cur.id === "btnSys") return H.systemSettings();
    if (cur.getAttribute("data-pkg")) return appPress(cur);
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest(".focusable") : null; if (!t) return;
    t.focus(); press(t);
  });

  // ---------- تطبيق المظهر ----------
  function applyLook() {
    var b = document.body, r = document.documentElement.style;
    r.setProperty("--f", S.fontScale);
    var ac = ACCENTS.filter(function (a) { return a[0] === S.accent; })[0] || ACCENTS[0];
    r.setProperty("--gold", ac[2]); r.setProperty("--acc-soft", rgba(ac[2], .2)); r.setProperty("--acc-focus", rgba(ac[2], .92)); r.setProperty("--on-acc", ac[3]);
    var P = { glass: "rgba(18,22,34,.34)", light: "rgba(255,255,255,.78)", clear: "rgba(10,12,22,.26)", normal: "rgba(10,12,22,.52)", dark: "rgba(6,8,14,.8)" };
    r.setProperty("--panel", P[S.cards] || P.normal);
    // على التلفزيون نطفي الضبابية والظلال لأنها تعلّق المعالج وتسبب كراش
    var isTV = !!window.TVHOST || /Tizen|Web0S|webOS|SMART-TV|SmartTV|Android TV|BRAVIA|AFT/i.test(navigator.userAgent);
    var lite = S.perf === "lite" || (S.perf === "auto" && isTV);
    b.classList.toggle("lite", lite);
    if (lite && S.cards === "glass") r.setProperty("--panel", "rgba(16,20,32,.62)");
    if (lite && S.cards === "light") r.setProperty("--panel", "rgba(250,251,253,.9)");
    b.classList.toggle("glass", !lite && (S.cards === "glass" || S.cards === "light"));
    b.classList.toggle("theme-light", S.cards === "light");
    // الخط: اللون والسماكة والظل وحجم الساعة
    var tc = TEXTC.filter(function (x) { return x[0] === S.textColor; })[0] || TEXTC[0];
    var ink = tc[2] === "acc" ? ac[2] : tc[2];
    if (ink) { b.style.setProperty("--ink", ink); b.style.setProperty("--mute", rgba(ink, .66)); }
    else { b.style.removeProperty("--ink"); b.style.removeProperty("--mute"); }
    r.setProperty("--cs", S.clockSize);
    b.classList.toggle("bold", S.fontWeight === "bold");
    b.classList.toggle("shadow-soft", S.textShadow === "soft");
    b.classList.toggle("shadow-strong", S.textShadow === "strong");
    [["showClock", "no-clock"], ["showDhikr", "no-dhikr"], ["showPrayer", "no-prayer"], ["showMatch", "no-match"], ["showLast", "no-last"],
      ["showWeather", "no-weather"], ["showNews", "no-news"]].forEach(function (p) { b.classList.toggle(p[1], !S[p[0]]); });
    b.classList.toggle("no-left", !S.showDhikr && !S.showPrayer);
    b.classList.toggle("no-right", !S.showWeather && !S.showNews);
    b.classList.toggle("sky-plain", S.sky === "plain");
    b.classList.toggle("motion", S.motion !== "off");
    b.classList.toggle("sky-photos", S.sky === "photos" && (window.BG_LIST || []).length > 0);
  }

  // ---------- خلفيات الصور ----------
  function startPhotos() {
    var L = window.BG_LIST || [];
    if (S.sky !== "photos" || !L.length) return;
    $("photos").hidden = false;
    var ph = $("photos").querySelectorAll(".ph"), cur = 0;
    var pool = S.bgPick === "all" ? L : L.filter(function (b) { return b.file === S.bgPick; });
    if (!pool.length) pool = L;
    var i = 0;
    var tries = 0;
    function show() {
      var next = ph[1 - cur], img = new Image();
      img.onerror = function () { // صورة ما فتحت: نروح للي بعدها بدل ما تطلع الشاشة فاضية
        if (++tries < pool.length) { i = (i + 1) % pool.length; show(); }
      };
      img.onload = function () {
        tries = 0;
        next.style.backgroundImage = "url('bg/" + pool[i].file + "')";
        next.classList.add("on"); ph[cur].classList.remove("on"); cur = 1 - cur;
        $("photoCap").textContent = [pool[i].name, pool[i].by, pool[i].lic].filter(Boolean).join(" · ");
      };
      img.src = "bg/" + pool[i].file;
    }
    show();
    if (pool.length > 1) setInterval(function () { i = (i + 1) % pool.length; show(); }, S.bgEvery * 60000);
  }

  window.TVUI = { init: function () {
    applyLook(); buildTopbar(); buildAppsRow(); startPhotos();
    if (location.hash === "#settings") setTimeout(function () { openSettings(); }, 50);
  } };
})();
