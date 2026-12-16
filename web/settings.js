// الإعدادات: حفظها، وشاشة تعديلها بالريموت، والشريط العلوي، وصف التطبيقات، والتنقل بالأسهم
(function () {
  "use strict";
  var D = window.TV_DEFAULTS, K = window.TV_CATALOG;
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

  // ---------- قائمة الإعدادات (من schema.js، نفسها اللي يستخدمها الجوال) ----------
  var SC = window.TV_SCHEMA, ACCENTS = SC.ACCENTS, TEXTC = SC.TEXTC, SCHEMA = SC.SCHEMA, rgba = SC.rgba;
  var H = window.TVHOST, hasApps = !!H;
  var changed = false, page = null; // page = null يعني قائمة الأقسام
  var LOOK = { uiScale: 1, overscan: 1, bootOpen: 1, nightDim: 1, dimLevel: 1, fontScale: 1, accent: 1, cards: 1, textColor: 1, fontWeight: 1, textShadow: 1, clockSize: 1, motion: 1, plainMode: 1, plainColor: 1, plainHue: 1, plainSat: 1, plainLight: 1, plainColor2: 1, gradDir: 1, cycleEvery: 1, plainPattern: 1, plainInk: 1, plainOccasion: 1, claudeDay: 1, claudeMonth: 1, claudePlan: 1 };

  function valLabel(row) {
    var v = S[row[0]], o = row[2].filter(function (x) { return x[0] === v; })[0];
    return o ? o[1] : String(v);
  }
  function swatch(row) {
    var c = "";
    if (row[4] === "acc") c = (ACCENTS.filter(function (a) { return a[0] === S.accent; })[0] || ACCENTS[0])[2];
    if (row[4] === "text") { var t = TEXTC.filter(function (x) { return x[0] === S.textColor; })[0] || TEXTC[0]; c = t[2] === "acc" ? "var(--gold)" : (t[2] || "var(--ink)"); }
    if (row[4] === "plain" || row[4] === "plain2") c = SC.swatchColor(row[4], S);
    return c ? '<i class="sw" style="background:' + c + '"></i>' : "";
  }
  function rowHtml(r) {
    return '<div class="row focusable" tabindex="-1" data-k="' + r[0] + '"><span>' + r[1] + '</span><span class="val">' + swatch(r) + '‹ <b>' + esc(valLabel(r)) + "</b> ›</span></div>";
  }
  function btn(act, label, extra) { return '<div class="row focusable" tabindex="-1" data-act="' + act + '"' + (extra || "") + '><span>' + label + '</span><span class="val">' + (act.indexOf("cat:") === 0 ? "‹" : "OK") + "</span></div>"; }
  var isAndroid = !!(H && H.name === "android");
  function cats() { return SCHEMA.filter(function (g) { return (g[0] !== "apps" || hasApps) && (g[0] !== "home" || isAndroid) && (g[0] !== "secret" || S.secretOn); }); }
  function summary(g) { return g[2].slice(0, 2).map(valLabel).join(" · "); }
  function buildPanel(focusCat) {
    var g = page && SCHEMA.filter(function (x) { return x[0] === page; })[0];
    var h = '<div class="panel-head"><h2>' + (g ? '<span class="muted crumb">الإعدادات ›</span> ' + g[1] : "الإعدادات") +
      ' <small class="muted">Itv ' + (window.TV_VERSION || "") + '</small></h2><span class="muted">' +
      (g ? "يمين ويسار للتغيير، رجوع للأقسام" : "اختر القسم واضغط OK") + '</span></div><div class="panel-body">';
    if (g) {
      if (page === "phone") h += phoneBox();
      if (page === "update") h += updateBox();
      if (page === "screen") h += screenBox();
      if (page === "home") h += homeBox();
      if (page === "secret") { var ci = window.TVCLAUDE_INFO ? window.TVCLAUDE_INFO() : null;
        h += '<div class="preview claude-prev"><span class="cl-mark">✳</span><span>' + (ci ? esc(ci.title) + " · <b>" + esc(ci.big) + "</b> · " + esc(ci.sub) : "") + '</span></div>' +
          '<p class="muted hint">تكتب الرمز مرة ثانية بالريموت (أو تضغط «إطفاء» تحت) وينطفي الوضع الخاص.</p>'; }
      if (page === "font") h += '<div class="preview" id="fontPreview"><span class="pt">١٠:٣٠</span><span>هذا شكل الخط على الشاشة</span></div>';
      h += g[2].filter(function (r) { return SC.shown(r[0], S); }).map(rowHtml).join("");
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
    if (k === "sky" || k === "plainColor" || k === "plainMode" || /^claude/.test(k)) { buildPanel(); focusEl($("settings").querySelector('[data-k="' + k + '"]')); return; }
    if (k === "phoneControl") { buildPanel(); focusEl($("settings").querySelector('[data-k="phoneControl"]')); pollPhone(); return; }
    el.querySelector(".val").innerHTML = swatch(r) + "‹ <b>" + esc(valLabel(r)) + "</b> ›";
    if (k === "accent" || k === "textColor" || /^plain/.test(k)) Array.prototype.forEach.call($("settings").querySelectorAll("[data-k]"), function (e) {
      var rr = rowOf(e.getAttribute("data-k")); if (rr[4]) e.querySelector(".val").innerHTML = swatch(rr) + "‹ <b>" + esc(valLabel(rr)) + "</b> ›";
    });
  }
  function act(el) {
    var a = el.getAttribute("data-act");
    if (!a) return cycle(el, 1);
    if (a.indexOf("cat:") === 0) { page = a.slice(4); return buildPanel(); }
    if (a === "back") return subBack();
    if (a === "close") return closeLayer();
    if (a === "reset") return resetAll();
    if (a === "secretOff") { setSecret(false); return; }
    if (a === "pickFav") return openApps("fav");
    if (a === "pickHide") return openApps("hide");
    if (a === "checkUpdate") return checkUpdate(true);
    if (a === "pickHome" || a === "homeKey") {
      if (!H || !H.native || !H.native(a === "pickHome" ? "pickHome" : "openHomeKey")) return; // المربع فوق يشرح إنه يحتاج تثبيت التطبيق الجديد
      if (a === "homeKey" && !H.hasHomeKey()) return; // المربع فوق يقول وش يثبّت
      return a === "pickHome" ? H.pickHome() : H.openHomeKey();
    }
    if (a === "rollback") {
      try { localStorage.removeItem("tv.ota"); localStorage.removeItem("tv.otaHtml"); } catch (e) {}
      S.autoUpdate = false; persist(); location.reload(); return;
    }
    if (a === "newCode") { phoneId(true); phoneSince = 0; return buildPanel(); }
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
  window.tvMenu = function () { if (layer === "main") openSettings(); else closeLayer(); };
  window.tvBack = function () { if (pin) { pinClose(); return true; } if (layer !== "main") { closeLayer(); return true; } return false; };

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
  // ---------- الوضع الخاص ----------
  // يتفعّل (أو ينطفي) إذا انكتب الرمز بأزرار الأرقام في الريموت. ما يطلع في الجوال، ويبقى حتى بعد إرجاع الإعدادات للأصل
  var SECRET = { secretOn: 1, claudeDay: 1, claudeMonth: 1, claudePlan: 1 };
  function resetAll() {
    var keep = {}; Object.keys(SECRET).forEach(function (k) { keep[k] = S[k]; });
    try { localStorage.setItem("tv.settings", JSON.stringify(keep)); } catch (e) {}
    location.reload();
  }
  var noteT = null;
  function note(t) {
    var el = $("secretNote");
    if (!el) { el = document.createElement("div"); el.id = "secretNote"; el.className = "toast secret-note"; $("stage").appendChild(el); }
    el.textContent = t; el.hidden = false; clearTimeout(noteT); noteT = setTimeout(function () { el.hidden = true; }, 3500);
  }
  function setSecret(on) {
    S.secretOn = on; persist(); applyLook();
    note(on ? "✳ تفعّل الوضع الخاص" : "انطفى الوضع الخاص");
    if (layer === "settings") { if (!on && page === "secret") page = null; buildPanel(on ? null : undefined); }
    else if (on && !S.claudeDay) openSettings("secret"); // أول مرة: نطلب يوم التجديد
  }
  // ريموتات بدون أزرار أرقام (مثل سامسونج): السهم فوق ٥ مرات ورا بعض يفتح لوحة الرمز، وتختار الأرقام بالأسهم
  var ups = [], pin = null;
  function pinHtml() {
    return '<div class="pin-box"><h2>اكتب الرمز</h2><div class="pin-digits">' + pin.d.map(function (v, i) {
      return '<span class="' + (i === pin.i ? "on" : "") + '">' + (i < pin.i ? "•" : v) + "</span>";
    }).join("") + '</div><p class="muted">فوق وتحت لتغيير الرقم، OK للرقم اللي بعده، رجوع للإلغاء</p></div>';
  }
  function pinShow() { var el = $("pinPad"); if (!el) { el = document.createElement("section"); el.id = "pinPad"; el.className = "pin"; $("stage").appendChild(el); } el.innerHTML = pinHtml(); el.hidden = false; }
  function pinClose() { pin = null; var el = $("pinPad"); if (el) el.hidden = true; }
  document.addEventListener("keydown", function (e) {
    var c = e.keyCode;
    if (pin) {
      var k = KEYS[c]; e.preventDefault(); e.stopImmediatePropagation();
      if (k === "back") return pinClose();
      if (k === "up" || k === "down") pin.d[pin.i] = (pin.d[pin.i] + (k === "up" ? 1 : 9)) % 10;
      if (k === "right" && pin.i < 3) pin.i++;
      if (k === "left" && pin.i > 0) pin.i--;
      if (k === "ok") {
        if (pin.i < 3) pin.i++;
        else { var ok = pin.d.join("") === String(C.secretCode || "1390"); pinClose(); if (ok) setSecret(!S.secretOn); else note("الرمز غلط"); return; }
      }
      return pinShow();
    }
    if (c !== 38) return;
    var now = Date.now(); ups = ups.filter(function (t) { return now - t < 3000; }); ups.push(now);
    if (ups.length >= 5) { ups = []; pin = { d: [0, 0, 0, 0], i: 0 }; pinShow(); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  var typed = "", typedAt = 0;
  document.addEventListener("keydown", function (e) {
    var c = e.keyCode, d = c >= 48 && c <= 57 ? c - 48 : c >= 96 && c <= 105 ? c - 96 : -1;
    if (d < 0) return;
    var now = Date.now(); if (now - typedAt > 4000) typed = ""; typedAt = now;
    var code = String(C.secretCode || "1390");
    typed = (typed + d).slice(-code.length);
    if (typed === code) { typed = ""; setSecret(!S.secretOn); }
  });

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
    b.classList.toggle("no-football", !S.football);
    if (window.TVDIM) window.TVDIM();
    if (window.TVFIT) window.TVFIT();
    if (window.TVCLAUDE) window.TVCLAUDE();
    if (H && H.setBoot) H.setBoot(!!S.bootOpen);
    b.classList.toggle("sky-plain", S.sky === "plain");
    applyPlain();
    b.classList.toggle("motion", S.motion !== "off");
    b.classList.toggle("sky-photos", S.sky === "photos" && (window.BG_LIST || []).length > 0);
  }

  // ---------- الخلفية السادة: لون، تدرّج، حسب الوقت، يتبدل، نقشة ----------
  var lastPlain = "";
  function applyPlain() {
    var b = document.body, on = S.sky === "plain";
    var ac = (ACCENTS.filter(function (a) { return a[0] === S.accent; })[0] || ACCENTS[0])[2];
    var p = SC.plainBg(S, { phase: window.TVPHASE, hijri: window.TVHIJRI, accent: ac, now: Date.now() });
    var bright = on && p.bright && S.plainInk === "auto" && S.textColor === "auto" && S.cards !== "light";
    b.classList.toggle("plain-bright", bright);
    if (p.bg === lastPlain) return; lastPlain = p.bg;
    document.documentElement.style.setProperty("--plain", p.bg);
  }
  window.TVPLAIN = applyPlain;
  setInterval(function () { if (S.sky === "plain") applyPlain(); }, 30000);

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

  // ---------- التحكم من الجوال ----------
  // الجوال يرسل التغييرات لقناة خاصة على ntfy.sh (رمز عشوائي لكل تلفزيون)، والتلفزيون يقرأها كل شوي
  var C = window.TV_CONFIG || {}, phoneSince = 0, phoneTimer = null, reloadT = null;
  function phoneId(fresh) {
    var id = localStorage.getItem("tv.phoneId");
    if (!id || fresh) {
      id = ""; var ch = "abcdefghjkmnpqrstuvwxyz23456789";
      for (var i = 0; i < 12; i++) id += ch.charAt(Math.floor(Math.random() * ch.length));
      try { localStorage.setItem("tv.phoneId", id); localStorage.removeItem("tv.phoneLast"); } catch (e) {}
    }
    return id;
  }
  function phoneUrl() { return C.phoneUrl + "#" + phoneId(); }
  function phoneBox() {
    if (!S.phoneControl) return '<div class="preview phone"><span>شغّل الخيار تحت عشان يطلع لك الرمز</span></div>';
    var svg = "";
    try { var q = qrcode(0, "M"); q.addData(phoneUrl()); q.make(); svg = q.createSvgTag(7, 3); } catch (e) {}
    publishState();
    return '<div class="preview phone"><div class="qr">' + svg + '</div><div><b>امسح الرمز بكاميرا جوالك</b>' +
      '<p>وتطلع لك كل الإعدادات على الجوال. أي تغيير يوصل التلفزيون خلال ثواني.</p><p class="muted">الرمز: <span class="code">' + phoneId() + "</span></p></div></div>";
  }
  function postTo(topic, body) {
    try { fetch(C.relay + topic, { method: "POST", body: JSON.stringify(body) }).catch(function () {}); } catch (e) {}
  }
  function publishState() {
    var o = {}; Object.keys(D).forEach(function (k) { if (k !== "favApps" && k !== "hiddenApps" && !SECRET[k]) o[k] = S[k]; });
    postTo("itv-" + phoneId() + "-s", { v: window.TV_VERSION, s: o, apps: hasApps, android: isAndroid });
  }
  function validValue(k, v) {
    var r = rowOf(k); if (!r) return undefined;
    for (var i = 0; i < r[2].length; i++) if (String(r[2][i][0]) === String(v)) return r[2][i][0];
    return undefined;
  }
  function applyRemote(msg) {
    var m; try { m = JSON.parse(msg); } catch (e) { return false; }
    if (m.reset) { resetAll(); return false; }
    var look = true, any = false;
    Object.keys(m.set || {}).forEach(function (k) {
      var v = validValue(k, m.set[k]); if (v === undefined || k === "phoneControl") return;
      S[k] = v; any = true; if (!LOOK[k]) look = false;
    });
    if (!any) return false;
    persist(); applyLook(); publishState();
    if (layer === "settings") { changed = true; if (page !== "phone") buildPanel(); }
    else if (!look) { clearTimeout(reloadT); reloadT = setTimeout(function () { location.reload(); }, 1500); }
    return true;
  }
  function pollPhone() {
    clearTimeout(phoneTimer);
    if (!S.phoneControl) return;
    var last = localStorage.getItem("tv.phoneLast");
    var since = last || phoneSince || Math.floor(Date.now() / 1000);
    if (!phoneSince) phoneSince = since;
    fetch(C.relay + "itv-" + phoneId() + "/json?poll=1&since=" + since).then(function (r) { return r.text(); }).then(function (t) {
      t.split("\n").forEach(function (line) {
        if (!line) return; var e; try { e = JSON.parse(line); } catch (x) { return; }
        if (e.event !== "message") return;
        try { localStorage.setItem("tv.phoneLast", e.id); } catch (x) {}
        applyRemote(e.message);
      });
    }).catch(function () {}).then(function () {
      phoneTimer = setTimeout(pollPhone, layer === "settings" && page === "phone" ? 5000 : 15000);
    });
  }

  // ---------- التحديث من داخل التطبيق ----------
  // نقرأ رقم آخر نسخة من GitHub، ونشغّل ملفاتها من jsDelivr (boot.js). التطبيق المثبت نفسه ما يتغير، فالرجوع سهل
  var upMsg = "";
  function running() { return window.TV_RUNNING || window.TV_VERSION; }
  // مقاس الشاشة: وش اكتشف التطبيق، عشان لو الواجهة كبيرة أو صغيرة يعرف ليش
  function screenBox() {
    var i = window.TVSCREEN || {}, n = H && H.screen ? H.screen() : null;
    var real = n ? n.w + "×" + n.h : Math.round((screen.width || 0) * (devicePixelRatio || 1)) + "×" + Math.round((screen.height || 0) * (devicePixelRatio || 1));
    return '<div class="preview update"><div><b>الشاشة <bdi dir="ltr">' + esc(real) + '</bdi></b><p>مساحة العرض: <bdi dir="ltr">' + esc((i.w || 0) + "×" + (i.h || 0)) + "</bdi>" +
      " · الكثافة " + esc(n ? n.d : (devicePixelRatio || 1)) + " · الواجهة " + esc(Math.round((i.k || 1) * 100)) + "٪</p>" +
      '<p class="muted">التلقائي يضبط نفسه على أي شاشة. لو الأطراف مقصوصة زِد هامش الحواف</p></div></div>';
  }
  function homeBox() {
    if (!H || !H.native || !H.native("openHomeKey")) return '<div class="preview update"><div><b>تحتاج تثبيت تطبيق Itv الجديد</b>' +
      '<p class="muted">الواجهة تحدّثت لحالها، بس هذي الميزة في تطبيق أندرويد نفسه. قل لـ ChatGPT: «حدثلي الشاشة».</p></div></div>';
    var on = H.isHome(), key = H.homeKey(), has = H.hasHomeKey();
    if (!on && !has) return '<div class="preview update"><div><b>Itv مو الشاشة الرئيسية الحين</b>' +
      '<p class="muted">أجهزة أندرويد TV (مثل Skyworth) غالبًا تمنع تغيير الشاشة الرئيسية. الحل تطبيق صغير اختياري اسمه «Itv زر البيت»: ' +
      "قل لـ ChatGPT: «ثبّت لي زر البيت». حماية قوقل ممكن تحذّر منه، اختر «التثبيت على أي حال». أو جرّب «اختيار الشاشة الرئيسية» تحت.</p></div></div>";
    return '<div class="preview update"><div><b>' + (key ? "زر البيت يفتح Itv ✓" : on ? "Itv هو الشاشة الرئيسية الحين ✓" : "Itv مو الشاشة الرئيسية الحين") +
      '</b><p class="muted">أجهزة أندرويد TV (مثل Skyworth) غالبًا تمنع تغيير الشاشة الرئيسية. الطريقة المضمونة: اضغط «زر البيت يفتح Itv»، ' +
      "بتفتح لك «تسهيل الاستخدام»، اختر «Itv زر البيت» وشغّله. وتطفيه من نفس المكان متى ما تبي.</p></div></div>";
  }
  function updateBox() {
    var ota = null; try { ota = JSON.parse(localStorage.getItem("tv.ota")); } catch (e) {}
    var last = +localStorage.getItem("tv.otaChecked") || 0;
    return '<div class="preview update"><div><b>Itv ' + esc(running()) + '</b><p>النسخة المثبتة على التلفزيون: ' + esc(window.TV_BUILT || "") +
      (last ? " · آخر فحص: " + new Date(last).toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" }) : "") +
      '</p><p id="upMsg" class="muted">' + esc(upMsg || (ota && running() === ota.ver ? "شغال على آخر تحديث نزل من داخل التطبيق" : "يتحقق تلقائيًا كل ٦ ساعات")) + "</p></div></div>";
  }
  function say(t) { upMsg = t; var e = $("upMsg"); if (e) e.textContent = t; }
  function checkUpdate(manual) {
    if (!window.fetch || !C.repo) return;
    if (manual) say("جاري التحقق…");
    fetch("https://raw.githubusercontent.com/" + C.repo + "/main/VERSION?t=" + Date.now()).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      var ver = t.trim();
      try { localStorage.setItem("tv.otaChecked", Date.now()); } catch (e) {}
      if (!/^\d+\.\d+\.\d+$/.test(ver) || !window.TV_NEWER(ver, running())) { if (manual) say("عندك آخر نسخة ✓"); return; }
      var base = "https://cdn.jsdelivr.net/gh/" + C.repo + "@v" + ver + "/web/";
      if (manual) say("فيه نسخة جديدة " + ver + "، جاري التنزيل…");
      return fetch(base + "index.html").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
        if (html.indexOf("data-files") < 0) throw 0;
        if (!window.TV_NEWER(ver, window.TV_BUILT)) { localStorage.removeItem("tv.ota"); }
        else { localStorage.setItem("tv.ota", JSON.stringify({ ver: ver, base: base })); localStorage.setItem("tv.otaHtml", html); }
        try { sessionStorage.removeItem("tv.otaFailed"); } catch (e) {}
        say("تم التحديث إلى " + ver + "، يعيد التشغيل…");
        (function go() { if (layer === "main" || manual) setTimeout(function () { location.reload(); }, manual ? 1500 : 0); else setTimeout(go, 30000); })();
      });
    }).catch(function () { if (manual) say("ما قدرت أتحقق، تأكد من النت وجرب بعد شوي"); });
  }

  window.TVUI = { init: function () {
    if (S.autoUpdate) { setTimeout(checkUpdate, 20000); setInterval(checkUpdate, 6 * 3600000); }
    applyLook(); buildTopbar(); buildAppsRow(); startPhotos();
    if (window.fetch) setTimeout(pollPhone, 3000);
    if (location.hash === "#settings") setTimeout(function () { openSettings(); }, 50);
  } };
})();
