// Itv: منطق العرض. بدون مكتبات، ويعمل على متصفحات التلفزيونات القديمة (بدون ?. و ??)
(function () {
  "use strict";
  var C = window.TV_CONFIG, S = window.SAMPLE, A = window.ADHKAR, SET = window.SET;
  var CITY = TVSET.city(), TEAM = TVSET.team();
  TVUI.init();
  var $ = function (id) { return document.getElementById(id); };
  var state = { prayer: null, weather: null, next: null, last: null, news: null, sample: {} };

  // ---------- أدوات ----------
  var DIG = "٠١٢٣٤٥٦٧٨٩";
  function ar(s) { return SET.digits === "en" ? String(s) : String(s).replace(/[0-9]/g, function (d) { return DIG[d]; }); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function todayKey(d) { d = d || new Date(); return pad(d.getDate()) + "-" + pad(d.getMonth() + 1) + "-" + d.getFullYear(); }
  function save(k, v) { try { localStorage.setItem("tv." + k, JSON.stringify(v)); } catch (e) {} }
  function load(k) { try { return JSON.parse(localStorage.getItem("tv." + k)); } catch (e) { return null; } }
  function getText(url) {
    return new Promise(function (ok, fail) {
      var t = setTimeout(function () { fail(new Error("timeout")); }, 12000);
      // no-store: بعض المصادر تطلب من المتصفح يحتفظ بالرد ٤ ساعات، فتعلّق النتيجة على القديم
      fetch(url, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (x) { clearTimeout(t); ok(x); }, function (e) { clearTimeout(t); fail(e); });
    });
  }
  function kickOf(e) {
    var ts = e.strTimestamp || (e.dateEvent + "T" + (e.strTime || "00:00:00"));
    var d = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(ts) ? ts : ts + "Z"); return isNaN(d) ? null : d; // توقيت TheSportsDB عالمي UTC
  }
  function getJSON(url) { return getText(url).then(JSON.parse); }
  function hm(str) { var p = str.split(":"); var d = new Date(); d.setHours(+p[0], +p[1].slice(0, 2), 0, 0); return d; }
  function clock12(d) {
    if (SET.clock24) return { t: ar(pad(d.getHours()) + ":" + pad(d.getMinutes())), ap: "" };
    var h = d.getHours() % 12 || 12;
    return { t: ar(h + ":" + pad(d.getMinutes())), ap: d.getHours() < 12 ? "ص" : "م" };
  }
  function span(ms) {
    if (ms < 0) ms = 0;
    var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    if (d > 0) return "بعد " + (d === 1 ? "يوم" : d === 2 ? "يومين" : ar(d) + (d <= 10 ? " أيام" : " يومًا")) + (h ? " و" + (h === 1 ? "ساعة" : h === 2 ? "ساعتين" : ar(h) + (h <= 10 ? " ساعات" : " ساعة")) : "");
    return ar(pad(h) + ":" + pad(m) + ":" + pad(s % 60));
  }
  // كل مصدر: جرّب الشبكة، ثم آخر بيانات محفوظة، ثم التجريبية
  // المحفوظ مربوط بالمدينة والفريق، عشان ما تطلع بيانات مدينة أو فريق قديم بعد التغيير
  var CKEY = { prayer: CITY.id, weather: CITY.id, dust: CITY.id, obs: CITY.id, next: TEAM.name, last: TEAM.name, news: SET.news };
  function source(name, fetcher, every) {
    var key = name + (CKEY[name] ? "." + CKEY[name] : ""), fails = 0, retry = null;
    function run() {
      clearTimeout(retry);
      fetcher().then(function (v) { fails = 0; state[name] = v; state.sample[name] = false; save(key, v); render(); })
        .catch(function () {
          // فشل (مثلًا التلفزيون فتح قبل الواي فاي): نعيد بعد دقيقة ثم ٢ ثم ٤... بدل انتظار الدورة كاملة
          clearTimeout(retry); retry = setTimeout(run, Math.min(every, Math.pow(2, fails++)) * 60000);
          if (state[name] && !state.sample[name]) return;
          var c = load(key);
          state[name] = c || S[name]; state.sample[name] = !c && !!S[name]; render();
        });
    }
    run(); setInterval(run, every * 60000);
    runners[name] = run;
  }
  var runners = {};

  // ---------- مصادر البيانات ----------
  source("prayer", function () {
    return getJSON("https://api.aladhan.com/v1/timings/" + todayKey() + "?latitude=" + CITY.lat + "&longitude=" + CITY.lon +
      "&method=" + SET.method).then(function (j) {
      var h = j.data.date.hijri;
      return { timings: j.data.timings, hijri: { day: h.day, month: h.month.ar, m: h.month.number, year: h.year }, day: todayKey() };
    });
  }, C.refreshMinutes.prayer);

  source("weather", function () {
    return getJSON("https://api.open-meteo.com/v1/forecast?latitude=" + CITY.lat + "&longitude=" + CITY.lon +
      "&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m" +
      "&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto");
  }, C.refreshMinutes.weather);
  // الحرارة المرصودة فعليًا في أقرب مطار (METAR كل ساعة). توقعات Open-Meteo تزيد أو تنقص درجتين أحيانًا فنصححها بها
  if (CITY.station) source("obs", function () {
    return getJSON("https://mesonet.agron.iastate.edu/json/current.py?station=" + CITY.station + "&network=" + CITY.net + "__ASOS").then(function (j) {
      var o = j.last_ob || {}, f = o["airtemp[F]"], at = Date.parse(o.utc_valid);
      if (f == null || isNaN(at)) throw new Error("obs");
      return { t: (f - 32) * 5 / 9, at: at };
    });
  }, 10);
  // الغبار من خدمة جودة الهواء المجانية في Open-Meteo (إذا فشلت نكمل بدونه)
  source("dust", function () {
    return getJSON("https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" + CITY.lat + "&longitude=" + CITY.lon +
      "&current=dust,pm10&timezone=auto").then(function (j) { if (!j.current) throw new Error("dust"); return j.current; });
  }, C.refreshMinutes.weather);


  var SDB = "https://www.thesportsdb.com/api/v1/json/" + C.sportsKey + "/";
  // رقم الفريق: معروف مسبقًا أو نبحث عنه مرة ونحفظه
  function teamId() {
    if (TEAM.id) return Promise.resolve(TEAM.id);
    var c = load("teamId." + TEAM.name); if (c) return Promise.resolve(c);
    return getJSON(SDB + "searchteams.php?t=" + encodeURIComponent(TEAM.name)).then(function (j) {
      var t = (j.teams || []).filter(function (x) { return x.strSport === "Soccer" && x.strCountry === "Saudi Arabia"; })[0] || (j.teams || [])[0];
      if (!t) throw new Error("team"); save("teamId." + TEAM.name, t.idTeam); return t.idTeam;
    });
  }
  // المصدر الأساسي للمباريات: ESPN (كل مباريات الفريق مع النتيجة المباشرة).
  // TheSportsDB المجاني احتياطي فقط، لأنه يعطي آخر مباراة على أرض الفريق ويتجاهل مبارياته خارج أرضه
  var ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/";
  function espnEvent(e, slug) {
    var c = e.competitions[0], st = (c.status || e.status).type, by = {};
    c.competitors.forEach(function (t) { by[t.homeAway] = t; });
    function name(t) { return t.team.id === TEAM.espn ? TEAM.name : t.team.displayName; }
    function logo(t) { return t.team.logo || (t.team.logos && t.team.logos[0] && t.team.logos[0].href) || ""; }
    function score(t) { var v = t.score; if (v && typeof v === "object") v = v.displayValue; return st.state === "in" || st.completed ? v : null; }
    return { idEvent: e.id, strTimestamp: e.date, slug: slug || (e.league && e.league.slug), strLeague: (e.league && e.league.name) || "",
      strHomeTeam: name(by.home), strAwayTeam: name(by.away), strHomeTeamBadge: logo(by.home), strAwayTeamBadge: logo(by.away),
      intHomeScore: score(by.home), intAwayScore: score(by.away), strVenue: (c.venue && c.venue.fullName) || "",
      state: st.state, strStatus: st.completed ? "FT" : st.state === "in" ? "LIVE" : st.state === "post" ? "PST" : "NS",
      clock: st.name === "STATUS_HALFTIME" ? "بين الشوطين" : (c.status || e.status).displayClock || "" };
  }
  function espnDay(slug, day) { // day مثل 20261217
    return getJSON(ESPN + slug + "/scoreboard?dates=" + day).then(function (j) { return (j.events || []).map(function (e) { return espnEvent(e, slug); }); });
  }
  var sched = null, schedAt = 0, picked = null, pickedAt = 0;
  function espnSched() { // جدول الموسم ثقيل شوي، فنقرأه مرة كل ١٠ دقائق
    if (sched && Date.now() - schedAt < 600000) return sched;
    var u = ESPN + "all/teams/" + TEAM.espn + "/schedule", p;
    schedAt = Date.now();
    p = sched = Promise.all([getJSON(u), getJSON(u + "?fixture=true")]).then(function (r) {
      var seen = {}, out = [];
      r[0].events.concat(r[1].events || []).forEach(function (e) { if (!seen[e.id]) { seen[e.id] = 1; out.push(espnEvent(e)); } });
      return out.sort(function (a, b) { return kickOf(a) - kickOf(b); });
    });
    p.catch(function () { if (sched === p) sched = null; });
    return p;
  }
  function pick(list) {
    var next = null, last = null, now = Date.now();
    list.forEach(function (e) {
      if (e.strStatus === "FT") last = e;
      else if (!next && (e.state === "in" || e.state === "pre") && kickOf(e) > now - LIVE_MS) next = e;
    });
    return { next: next, last: last };
  }
  var LIVE_MS = 3.5 * 3600000; // أقصى مدة نعتبر المباراة فيها ممكن تكون جارية
  function espnMatches() {
    if (!TEAM.espn) return Promise.reject(new Error("no espn id"));
    if (picked && Date.now() - pickedAt < 20000) return picked;
    var p; pickedAt = Date.now();
    p = picked = espnSched().then(function (list) {
      var cur = list.filter(function (e) { var d = Date.now() - kickOf(e); return e.strStatus !== "FT" && d > -600000 && d < LIVE_MS; })[0];
      if (!cur) return pick(list);
      // وقت المباراة: نأخذ النتيجة المباشرة من صفحة اليوم (اليوم عندهم بتوقيت شرق أمريكا)
      return espnDay(cur.slug, new Date(+kickOf(cur) - 5 * 3600000).toISOString().slice(0, 10).replace(/-/g, "")).then(function (day) {
        day.forEach(function (e) { if (e.idEvent === cur.idEvent) ["intHomeScore", "intAwayScore", "state", "strStatus", "clock"].forEach(function (k) { cur[k] = e[k]; }); });
        return pick(list);
      }, function () { return pick(list); });
    });
    p.catch(function () { if (picked === p) picked = null; });
    return p;
  }
  function need(v) { if (!v) throw new Error("none"); return v; }
  if (SET.football) source("next", function () {
    return espnMatches().then(function (m) { return need(m.next); }).catch(function () {
      return teamId().then(function (id) { return getJSON(SDB + "eventsnext.php?id=" + id); }).then(function (j) { return need(j.events && j.events[0]); });
    });
  }, C.refreshMinutes.matches);
  if (SET.football) source("last", function () {
    return espnMatches().then(function (m) { return need(m.last); }).catch(function () {
      return teamId().then(function (id) { return getJSON(SDB + "eventslast.php?id=" + id); }).then(function (j) {
        var v = need(j.results && j.results[0]), old = (!state.sample.last && state.last) || load("last." + TEAM.name);
        return old && kickOf(old) > kickOf(v) ? old : v; // الاحتياطي ما يرجّعنا لنتيجة أقدم
      });
    });
  }, C.refreshMinutes.matches);

  // نتائج مباريات دوري روشن اليوم
  function localDay(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  if (SET.football && SET.leagueToday) source("today", function () {
    var now = new Date(), days = [localDay(now), localDay(new Date(+now - 864e5))];
    return Promise.all(days.map(function (d) { return espnDay("ksa.1", d.replace(/-/g, "")); })).catch(function () {
      return Promise.all(days.map(function (d) { return getJSON(SDB + "eventsday.php?d=" + d + "&l=4668").then(function (j) { return j.events || []; }); }));
    }).then(function (lists) {
      var seen = {}, out = [];
      [].concat.apply([], lists).forEach(function (e) {
        if (seen[e.idEvent]) return; seen[e.idEvent] = 1;
        var k = kickOf(e); if (k && localDay(k) === localDay(now)) out.push(e);
      });
      out.sort(function (a, b) { return kickOf(a) - kickOf(b); });
      return out;
    });
  }, 10);
  // وقت مباراة فريقك نحدّث النتيجة كل دقيقة، وأول ما تخلص تنتقل لـ"آخر نتيجة"
  if (SET.football) setInterval(function () {
    var d = state.kick ? Date.now() - state.kick : -1;
    if (d < 0 || d > LIVE_MS || state.sample.next) return;
    runners.next(); runners.last();
  }, 60000);

  // الأخبار: نقرأ RSS مباشرة، وإذا منعها المتصفح (CORS) نمرّ عبر rss2json المجاني
  function cleanTitle(t, s) { if (s && t.slice(-s.length) === s) t = t.slice(0, -s.length).replace(/\s*-\s*$/, ""); return t; }
  function splitSrc(t) { var m = t.match(/^(.*)\s+-\s+([^-]+)$/); return m ? { title: m[1], src: m[2] } : { title: t, src: "" }; }
  source("news", function () {
    return getText(TVSET.newsUrl()).then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "text/xml");
      return Array.prototype.slice.call(doc.getElementsByTagName("item"), 0, SET.newsCount).map(function (it) {
        var t = (it.getElementsByTagName("title")[0] || {}).textContent || "";
        var s = (it.getElementsByTagName("source")[0] || {}).textContent || "";
        return { title: cleanTitle(t, s), src: s };
      });
    }).catch(function () {
      return getJSON("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(TVSET.newsUrl())).then(function (j) {
        return (j.items || []).slice(0, SET.newsCount).map(function (it) { return splitSrc(it.title || ""); });
      });
    }).then(function (items) { if (!items.length) throw new Error("empty"); return items; });
  }, C.refreshMinutes.news);

  // ---------- الأسماء بالعربي ----------
  var TEAMS = { "Al-Hilal": "الهلال", "Al-Nassr": "النصر", "Al-Ittihad": "الاتحاد", "Al-Ahli": "الأهلي", "Al-Ahli Saudi": "الأهلي",
    "Al-Qadsiah": "القادسية", "Al-Shabab": "الشباب", "Al-Ettifaq": "الاتفاق", "Al-Taawoun": "التعاون", "Al-Fateh": "الفتح",
    "Al-Fayha": "الفيحاء", "Al-Khaleej": "الخليج", "Al-Riyadh": "الرياض", "Al-Kholood": "الخلود", "Al-Okhdood": "الأخدود",
    "Damac": "ضمك", "Abha": "أبها", "Al-Diriyah": "الدرعية", "Al-Faisaly": "الفيصلي", "Neom SC": "نيوم", "Al-Hazem": "الحزم", "Al-Najma": "النجمة", "NEOM": "نيوم", "Neom": "نيوم", "Shabab Al-Ahli Dubai": "شباب الأهلي دبي" };
  var LEAGUES = { "Saudi-Arabian Pro League": "دوري روشن", "Saudi Pro League": "دوري روشن", "AFC Champions League Elite": "أبطال آسيا للنخبة",
    "AFC Champions League": "أبطال آسيا", "Saudi King's Cup": "كأس الملك", "King's Cup": "كأس الملك", "Saudi Super Cup": "السوبر السعودي",
    "FIFA Club World Cup": "كأس العالم للأندية" };
  // أندية آسيا والخليج (الأسماء تختلف كتابتها، فنقارن بدون شرطات ومسافات)
  var MORE = { "Al Ain": "العين", "Al Wahda": "الوحدة", "Al Jazira": "الجزيرة", "Sharjah": "الشارقة", "Al Sharjah": "الشارقة",
    "Shabab Al Ahli": "شباب الأهلي", "Al Wasl": "الوصل", "Al Nasr Dubai": "النصر الإماراتي", "Al Duhail": "الدحيل", "Al Sadd": "السد",
    "Al Gharafa": "الغرافة", "Al Shamal": "الشمال", "Neftchi Fergana": "نفتشي فرغانة", "Al Rayyan": "الريان", "Al Arabi": "العربي", "Al Wakrah": "الوكرة", "Al Shorta": "الشرطة",
    "Al Zawraa": "الزوراء", "Al Quwa Al Jawiya": "القوة الجوية", "Al Kuwait": "الكويت", "Al Qadsia": "القادسية الكويتي",
    "Al Seeb": "السيب", "Al Muharraq": "المحرق", "Al Faisaly": "الفيصلي", "Al Wehdat": "الوحدات", "Al Hussein": "الحسين",
    "Esteghlal": "استقلال طهران", "Persepolis": "برسبوليس", "Tractor": "تراكتور", "Sepahan": "سباهان", "Nasaf": "ناساف",
    "Pakhtakor": "باختاكور", "Vissel Kobe": "فيسيل كوبي", "Yokohama F Marinos": "يوكوهاما مارينوس", "Kawasaki Frontale": "كاواساكي فرونتال",
    "Urawa Red Diamonds": "أوراوا", "Urawa Reds": "أوراوا", "Sanfrecce Hiroshima": "سانفريتشي هيروشيما", "Machida Zelvia": "ماتشيدا زيلفيا",
    "Ulsan HD": "أولسان", "Ulsan Hyundai": "أولسان", "Gangwon": "غانغوون", "FC Seoul": "إف سي سيول", "Pohang Steelers": "بوهانغ ستيلرز",
    "Jeonbuk Hyundai Motors": "جونبوك", "Buriram United": "بوريرام", "Johor Darul Tazim": "جوهور", "Shanghai Port": "شنغهاي بورت",
    "Shanghai Shenhua": "شنغهاي شينهوا", "Chengdu Rongcheng": "تشنغدو", "Melbourne City": "ملبورن سيتي", "Al Hilal Omdurman": "الهلال السوداني",
    "Real Madrid": "ريال مدريد", "Manchester City": "مانشستر سيتي", "Fluminense": "فلومينينسي", "Pachuca": "باتشوكا", "Salzburg": "سالزبورغ" };
  var NORM = {};
  function nk(n) { return String(n).toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^(fc|al)/, "").replace(/(fc|sfc|saudi|club)$/, ""); }
  [TEAMS, MORE].forEach(function (m) { Object.keys(m).forEach(function (k) { if (!NORM[nk(k)]) NORM[nk(k)] = m[k]; }); });
  function teamAr(n) { return TEAMS[n] || (n && NORM[nk(n)]) || n || ""; }

  // ---------- العرض ----------
  var PR = [["Fajr", "الفجر"], ["Sunrise", "الشروق"], ["Dhuhr", "الظهر"], ["Asr", "العصر"], ["Maghrib", "المغرب"], ["Isha", "العشاء"]];
  var FMT_D = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "long", day: "numeric", month: "long" });
  var FMT_M = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { month: "long" });
  var FMT_WD = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "short" });
  var FMT_KO = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "long", hour: "numeric", minute: "2-digit" });

  function badge(name, img, fav) {
    var b = document.createElement("div"), word = teamAr(name).split(" ")[0].replace(/^ال/, "");
    b.className = "badge" + (fav ? " fav" : "");
    b.textContent = word;
    if (img) {
      var im = new Image(); im.alt = "";
      im.onload = function () { b.textContent = ""; b.className = "badge img"; b.appendChild(im); };
      im.src = img;
    }
    var nm = document.createElement("span"); nm.textContent = teamAr(name);
    return [b, nm];
  }
  function put(el, nodes) { el.innerHTML = ""; nodes.forEach(function (n) { el.appendChild(n); }); }

  function renderPrayer() {
    var p = state.prayer; if (!p) return;
    var now = new Date(), next = null;
    $("prayerList").innerHTML = PR.map(function (x) {
      var t = hm(p.timings[x[0]]), cls = t < now ? "past" : "";
      if (!next && t >= now && x[0] !== "Sunrise") { next = { name: x[1], at: t }; cls = "next"; }
      var c = clock12(t);
      return '<li class="' + cls + '"><span>' + x[1] + "</span><span>" + c.t + " " + c.ap + "</span></li>";
    }).join("");
    if (!next) { var f = hm(p.timings.Fajr); f.setDate(f.getDate() + 1); next = { name: "الفجر", at: f }; }
    state.nextPrayer = next;
    $("nextName").textContent = "باقي على " + next.name;
    var h = hijriNow();
    $("hijri").textContent = ar(h.day) + " " + h.month + " " + ar(h.year) + "هـ";
  }

  var WC = function (c) {
    if (c === 0) return ["صحو", "sun"]; if (c <= 2) return ["غائم جزئيًا", "part"]; if (c === 3) return ["غائم", "cloud"];
    if (c === 45 || c === 48) return ["ضباب", "fog"]; if (c <= 57) return ["رذاذ", "rain"]; if (c <= 67) return ["مطر", "rain"];
    if (c <= 77) return ["ثلج", "snow"]; if (c <= 82) return ["زخات مطر", "rain"]; return ["عواصف رعدية", "storm"];
  };
  function icon(kind) {
    var sun = '<g class="sun"><circle cx="32" cy="30" r="12" fill="#f6c453"/><g stroke="#f6c453" stroke-width="2.5" stroke-linecap="round" opacity=".7"><path d="M32 12v-5M32 53v-5M14 30H9M55 30h-5M19 17l-3-3M48 46l-3-3M19 43l-3 3M48 14l-3 3"/></g></g>';
    var cloud = '<path class="cloud" d="M18 46h28a10 10 0 0 0 0-20 14 14 0 0 0-27 3 9 9 0 0 0-1 17z" fill="#e8ecf4"/>';
    var drops = '<path d="M24 52l-3 7M34 52l-3 7M44 52l-3 7" stroke="#7fb3ff" stroke-width="3" stroke-linecap="round"/>';
    var g = { sun: sun, part: '<g transform="translate(8 -6)">' + sun + "</g>" + cloud, cloud: cloud, fog: cloud + '<path d="M14 54h36M18 60h28" stroke="#cfd6e2" stroke-width="3" stroke-linecap="round"/>',
      rain: cloud + drops, snow: cloud + '<g fill="#fff"><circle cx="24" cy="56" r="2.5"/><circle cx="34" cy="58" r="2.5"/><circle cx="44" cy="56" r="2.5"/></g>',
      storm: cloud + '<path d="M34 48l-6 9h6l-4 8" stroke="#f6c453" stroke-width="3" fill="none"/>' };
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + g[kind] + "</svg>";
  }
  // حرارة التوقعات في لحظة معيّنة (بين الساعتين)، عشان الرقم ما يعلّق على آخر تحديث لو انقطع النت
  function modelAt(w, ms) {
    var h = w.hourly, off = (w.utc_offset_seconds || 0) * 1000; if (!h || !h.time) return null;
    var x = (ms - (Date.parse(h.time[0] + ":00Z") - off)) / 3600000;
    if (x < 0 && x > -3) x = 0;
    var i = Math.floor(x), a = h.temperature_2m[i], b = h.temperature_2m[i + 1];
    if (a == null) return null;
    return { t: b == null ? a : a + (b - a) * (x - i), code: h.weather_code[i] };
  }
  function tempNow(w) {
    var now = Date.now(), m = modelAt(w, now), o = state.obs, t = m ? m.t : w.current.temperature_2m;
    if (!o || now - o.at > 150 * 60000) return t;
    var then = modelAt(w, o.at), diff = then ? o.t - then.t : 0;
    if (!m || !then) return o.t;
    return Math.abs(diff) <= 8 ? t + diff : t; // فرق أكبر من كذا غالبًا قراءة خربانة
  }
  function renderWeather() {
    var w = state.weather; if (!w) return;
    var c = w.current, h = modelAt(w, Date.now()), temp = Math.round(tempNow(w));
    var old = c.time && Date.now() - (Date.parse(c.time + ":00Z") - (w.utc_offset_seconds || 0) * 1000) > 90 * 60000;
    var k = WC(old && h ? h.code : c.weather_code);
    $("wIcon").innerHTML = icon(k[1]);
    $("wTemp").textContent = ar(temp) + "°";
    $("wDesc").textContent = k[0] + " · رطوبة " + ar(c.relative_humidity_2m) + "٪";
    var wind = "رياح " + (c.wind_direction_10m != null ? windDir(c.wind_direction_10m) + " " : "") + ar(Math.round(c.wind_speed_10m || 0)) + " كم/س";
    var du = state.dust, dt = "";
    if (du && !state.sample.dust) { var v = Math.max(du.dust || 0, (du.pm10 || 0) * 0.6); dt = v >= 400 ? "غبار كثيف" : v >= 150 ? "غبار" : v >= 70 ? "غبار خفيف" : "الجو صافٍ من الغبار"; }
    if (!/^غبار/.test(dt) && c.wind_gusts_10m > 40) dt = "هبّات " + ar(Math.round(c.wind_gusts_10m));
    $("wWind").textContent = wind + (dt && dt !== "الجو صافٍ من الغبار" ? " · " + dt : "");
    $("wWind").className = "muted" + (/^غبار/.test(dt) ? " dusty" : "");
    var from = Math.max(0, w.daily.time.indexOf(localDay(new Date()))); // بيانات أمس المحفوظة ما تنحسب "اليوم"
    $("wDays").innerHTML = w.daily.time.slice(from, from + SET.weatherDays).map(function (d, n) {
      var i = from + n, hi = Math.round(w.daily.temperature_2m_max[i]), lo = Math.round(w.daily.temperature_2m_min[i]);
      if (n === 0) { hi = Math.max(hi, temp); lo = Math.min(lo, temp); }
      var name = n === 0 ? "اليوم" : FMT_WD.format(new Date(d + "T12:00:00"));
      return "<div>" + esc(name) + icon(WC(w.daily.weather_code[i])[1]) + "<div>" + ar(hi) +
        '°</div><div class="lo">' + ar(lo) + "°</div></div>";
    }).join("");
  }

  function windDir(deg) { return ["شمالية", "شمالية شرقية", "شرقية", "جنوبية شرقية", "جنوبية", "جنوبية غربية", "غربية", "شمالية غربية"][Math.round(deg / 45) % 8]; }

  // كل رقم جنب فريقه (الأول يمين) سواء الأرقام عربية أو إنجليزية
  function scoreHtml(e) { return '<bdi dir="rtl"><bdi>' + ar(+e.intHomeScore) + "</bdi> - <bdi>" + ar(+e.intAwayScore) + "</bdi></bdi>"; }
  function renderMatch() {
    var n = state.next;
    if (n) {
      var fav = function (t) { return t === TEAM.name; };
      if (state.shownMatch !== n.idEvent + n.strTimestamp) {
        state.shownMatch = n.idEvent + n.strTimestamp;
        put($("home"), badge(n.strHomeTeam, n.strHomeTeamBadge, fav(n.strHomeTeam)));
        put($("away"), badge(n.strAwayTeam, n.strAwayTeamBadge, fav(n.strAwayTeam)));
      }
      $("league").textContent = LEAGUES[n.strLeague] || n.strLeague || "";
      state.kick = kickOf(n);
      var live = n.state === "in";
      $("matchTitle").textContent = "مباراة " + TEAM.ar + (live ? "" : " القادمة");
      $("kickoff").textContent = live ? "جارية الآن" + (n.clock ? " · " + ar(n.clock) : "") : state.kick ? FMT_KO.format(state.kick) : "";
      $("venue").textContent = n.strVenue ? "الملعب: " + n.strVenue : "";
    }
    renderLast();
  }
  // بطاقة "آخر نتيجة" تتبدل بينها وبين مباريات الدوري اليوم
  var lastIdx = 0;
  function lastSlides() {
    var out = [], l = state.last;
    if (l) {
      var h = +l.intHomeScore, a = +l.intAwayScore, mine = l.strHomeTeam === TEAM.name ? h - a : a - h;
      out.push(["آخر نتيجة", "<span>" + esc(teamAr(l.strHomeTeam)) + '</span><span class="score ' + (mine > 0 ? "win" : mine < 0 ? "loss" : "") + '">' +
        scoreHtml(l) + "</span><span>" + esc(teamAr(l.strAwayTeam)) + "</span>"]);
    }
    if (SET.leagueToday && !state.sample.today) (state.today || []).forEach(function (e) {
      var done = e.intHomeScore != null && e.intHomeScore !== "" && e.intAwayScore != null && e.intAwayScore !== "", k = kickOf(e);
      var off = /^(PST|CANC|ABD)$/.test(e.strStatus || ""), mid = off ? "مؤجلة" : done ? scoreHtml(e) : (k ? clock12(k).t + " " + clock12(k).ap : "");
      out.push([(done && !/^(FT|AET|PEN|Match Finished)$/i.test(e.strStatus || "FT") ? "الدوري اليوم · جارية" : "الدوري اليوم"),
        "<span>" + esc(teamAr(e.strHomeTeam)) + '</span><span class="score' + (done ? "" : " at") + '">' + mid + "</span><span>" + esc(teamAr(e.strAwayTeam)) + "</span>"]);
    });
    return out;
  }
  function renderLast() {
    var sl = lastSlides(); if (!sl.length) return;
    var x = sl[lastIdx % sl.length];
    $("lastLabel").textContent = x[0]; $("lastRow").innerHTML = x[1];
  }

  var newsIdx = 0;
  function renderNews() {
    var n = state.news || []; if (!n.length) return;
    $("newsList").innerHTML = n.map(function (x, i) {
      return '<li class="' + (i === newsIdx % n.length ? "on" : "") + '">' + esc(x.title) + (x.src ? "<small>" + esc(x.src) + "</small>" : "") + "</li>";
    }).join("");
    // نخفي الأخبار اللي ما تكفيها المساحة بدل ما تنقص
    var box = $("newsList").parentNode, lis = $("newsList").children, lim = box.getBoundingClientRect().bottom;
    for (var j = lis.length - 1; j > 0; j--) if (lis[j].getBoundingClientRect().bottom > lim) lis[j].style.display = "none";
  }

  function render() {
    renderPrayer(); renderWeather(); renderMatch(); renderNews(); renderRamadan(); renderOccasion(); sky();
    var anySample = Object.keys(state.sample).some(function (k) { return state.sample[k]; });
    $("sampleNote").hidden = !anySample;
    if (dSet && adhkarSet().length !== dSet.length) nextDhikr();
    setTimeout(noOverlap, 300);
  }
  // إذا ما كفت المساحة فوق صف التطبيقات نخفي "آخر نتيجة" بدل ما تدخل تحته
  function noOverlap() {
    var apps = $("appsRow"), last = document.querySelector(".center .last");
    if (!apps || !last) return;
    last.style.visibility = "";
    if (apps.hidden || !document.body.classList.contains("has-apps")) return;
    if (last.getBoundingClientRect().bottom > apps.getBoundingClientRect().top - 8) last.style.visibility = "hidden";
  }

  // ---------- الأذكار ----------
  var dIdx = 0, dSet = null;
  function adhkarSet() {
    var p = state.prayer; if (!p || SET.dhikrMode === "general") return A.general;
    var now = new Date();
    if (now >= hm(p.timings.Fajr) && now < hm(p.timings.Asr)) return A.morning.concat(A.general);
    if (now >= hm(p.timings.Asr) && now < hm(p.timings.Isha)) return A.evening.concat(A.general);
    return A.general;
  }
  // ---------- ورد اليوم: صفحة من المصحف كل يوم، تتبدل آياتها مع الأذكار ----------
  var wird = null, wirdStep = 0, wirdAyah = 0;
  function wirdPage() {
    var st = load("wirdStart"), t = new Date(); t.setHours(0, 0, 0, 0);
    if (!st) { st = { day: +t, page: 1 }; save("wirdStart", st); }
    return (st.page - 1 + Math.round((t - st.day) / 864e5)) % 604 + 1;
  }
  function loadWird() {
    if (!SET.quranWird) return;
    var pg = wirdPage(); if (wird && wird.page === pg) return;
    var c = load("wird"); if (c && c.page === pg) { wird = c; return; }
    getJSON("https://api.alquran.cloud/v1/page/" + pg + "/quran-uthmani").then(function (j) {
      var ay = (j.data && j.data.ayahs || []).map(function (a) { return { t: a.text, n: a.numberInSurah, s: a.surah && a.surah.name || "" }; });
      if (!ay.length) return;
      wird = { page: pg, ayahs: ay }; wirdAyah = 0; save("wird", wird);
    }).catch(function () {});
  }
  function nextDhikr() {
    loadWird();
    if (SET.quranWird && wird && wird.page === wirdPage() && ++wirdStep % 3 === 0) return showWird();
    var set = adhkarSet(); if (set !== dSet && (!dSet || set.length !== dSet.length)) { dSet = set; dIdx = 0; }
    var d = dSet[dIdx % dSet.length], el = $("dhikrText");
    el.classList.add("fade");
    setTimeout(function () {
      el.textContent = d.t; el.style.fontSize = ""; el.classList.remove("fade");
      // تصغير الخط إذا الذكر أطول من البطاقة
      var size = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollHeight > el.clientHeight + 1 && size > 18) { size -= 2; el.style.fontSize = size + "px"; }
      $("dhikrCount").textContent = d.n > 1 ? ar(d.n) + " مرات" : "";
      $("dhikrTitle").textContent = dSet[0] === A.morning[0] ? "أذكار الصباح" : dSet[0] === A.evening[0] ? "أذكار المساء" : "ذكر";
      $("dhikrDots").innerHTML = dSet.map(function (_, i) { return '<i class="' + (i === dIdx % dSet.length ? "on" : "") + '"></i>'; }).join("");
      dIdx++;
    }, 800);
  }
  function showWird() {
    var a = wird.ayahs[wirdAyah % wird.ayahs.length], el = $("dhikrText");
    el.classList.add("fade");
    setTimeout(function () {
      el.textContent = a.t.replace(/^\uFEFF/, "") + " ﴿" + ar(a.n) + "﴾"; el.style.fontSize = ""; el.classList.remove("fade");
      var size = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollHeight > el.clientHeight + 1 && size > 18) { size -= 2; el.style.fontSize = size + "px"; }
      $("dhikrTitle").textContent = "ورد اليوم · صفحة " + ar(wird.page);
      $("dhikrCount").textContent = a.s ? "سورة " + a.s.replace(/^سُورَةُ\s*/, "") : "";
      $("dhikrDots").innerHTML = "";
      wirdAyah++;
    }, 800);
  }

  // ---------- السماء ----------
  var PH = {
    night:   ["#060a1c", "#111a3a", "#2a2f55", "#e9eefc", "#2b2540", "#1f1a30", "#151121"],
    dawn:    ["#1c2450", "#7a5f8c", "#f0a37a", "#ffe2b8", "#8a5a48", "#6a4334", "#452b22"],
    day:     ["#2f7fd0", "#7fb8e8", "#f2dcb4", "#fff6dc", "#d9a56a", "#bf8a55", "#9a6a40"],
    asr:     ["#3f84c8", "#a9c6dc", "#f4c98e", "#fff0c8", "#d49a5e", "#b57c48", "#8c5c35"],
    sunset:  ["#22285a", "#b0567a", "#f39a52", "#ffd08a", "#9a5a3c", "#74402c", "#4a2a1e"]
  };
  var lastPhase = "";
  function sky() {
    var p = state.prayer, now = new Date(), ph = "night", f = 0.5;
    if (p) {
      var T = function (k) { return hm(p.timings[k]); };
      var mag = T("Maghrib"), fj = T("Fajr"), sr = T("Sunrise");
      if (now >= fj && now < new Date(+sr + 30 * 60000)) ph = "dawn";
      else if (now >= sr && now < T("Asr")) ph = "day";
      else if (now >= T("Asr") && now < new Date(+mag - 40 * 60000)) ph = "asr";
      else if (now >= new Date(+mag - 40 * 60000) && now < T("Isha")) ph = "sunset";
      f = (now - sr) / (mag - sr); // موقع الشمس على مدارها
    }
    window.TVPHASE = ph; window.TVHIJRI = hijriNow();
    if (window.TVPLAIN) window.TVPLAIN();
    var o = $("orb"), x, y;
    if (ph === "night") { x = 1500; y = 220; } else { f = Math.max(0, Math.min(1, f)); x = 1760 - f * 1600; y = 780 - Math.sin(f * Math.PI) * 730; }
    o.setAttribute("transform", "translate(" + x + " " + y + ")");
    if (PH[SET.sky]) { ph = SET.sky; if (ph !== "night") { f = ph === "day" ? 0.45 : 0.92; x = 1760 - f * 1600; y = 780 - Math.sin(f * Math.PI) * 730; } else { x = 1500; y = 220; } o.setAttribute("transform", "translate(" + x + " " + y + ")"); }
    if (ph === lastPhase) return; lastPhase = ph;
    var c = PH[ph], r = document.documentElement.style;
    ["--s1", "--s2", "--s3", "--orb", "--d1", "--d2", "--d3"].forEach(function (k, i) { r.setProperty(k, c[i]); });
    $("stars").style.opacity = ph === "night" ? 1 : ph === "dawn" || ph === "sunset" ? 0.3 : 0;
  }
  (function stars() {
    var s = "", seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 140; i++) s += '<circle cx="' + (rnd() * 1920 | 0) + '" cy="' + (rnd() * 650 | 0) + '" r="' + (rnd() * 1.8 + 0.4).toFixed(1) + '" opacity="' + (rnd() * 0.7 + 0.3).toFixed(2) + '"/>';
    $("stars").innerHTML = s;
  })();

  // ---------- الساعة والتحجيم ----------

  // ---------- رمضان والأعياد ----------
  // تقويم أم القرى لسنوات ١٤٤٨–١٤٦٢ داخل التطبيق: لكل سنة ١٢ بت (محرم أولًا)، ١ = الشهر ٣٠ يوم و٠ = ٢٩.
  // كذا التاريخ والعدّاد صح حتى لو النت مقطوع أو البيانات المحفوظة من يوم قديم
  var HY = 1448, HSTART = Date.UTC(2026, 5, 16), HBITS = [1461, 694, 2646, 3661, 2853, 2898, 2922, 1453, 686, 2351, 1175, 1611, 1701, 1708, 2774];
  var HMONTHS = ["مُحَرَّم", "صَفَر", "رَبيع الأوّل", "رَبيع الثاني", "جُمادى الأولى", "جُمادى الآخرة", "رَجَب", "شَعْبان", "رَمَضان", "شَوّال", "ذوالقعدة", "ذوالحجة"];
  function hLen(y, m) { return 29 + (HBITS[y - HY] >> (12 - m) & 1); }
  function localHijri(t) {
    var n = Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - HSTART) / 864e5);
    if (n < 0) return null;
    for (var y = HY; y < HY + HBITS.length; y++) for (var m = 1; m <= 12; m++) {
      if (n < hLen(y, m)) return { day: n + 1, m: m, month: HMONTHS[m - 1], year: y };
      n -= hLen(y, m);
    }
    return null;
  }
  // هجري اليوم: من Aladhan إذا كانت بياناته لليوم نفسه، وإلا من الجدول
  function hijriNow() {
    var p = state.prayer;
    if (p && p.hijri && p.hijri.m && p.day === todayKey()) return p.hijri;
    return localHijri(new Date()) || (p && p.hijri) || null;
  }
  function hijriToDate(d, m, y) {
    if (y >= HY && y < HY + HBITS.length) {
      var n = d - 1, s = new Date(HSTART);
      for (var i = HY; i <= y; i++) for (var k = 1; k <= (i === y ? m - 1 : 12); k++) n += hLen(i, k);
      return new Date(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate() + n);
    }
    var h = hijriNow(), diff = ((y - h.year) * 12 + (m - h.m)) * 29.53 + (d - h.day); // بعد نهاية الجدول: تقريب
    var t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() + Math.round(diff)); return t;
  }
  function daysTo(dt) { var t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((dt - t) / 864e5); }
  function dayWord(n) { return n === 1 ? "يوم واحد" : n === 2 ? "يومين" : ar(n) + (n <= 10 ? " أيام" : " يوم"); }
  function renderRamadan() {
    var card = $("ramadan"), p = state.prayer, h = hijriNow();
    state.iftar = null;
    if (!SET.showRamadan || !p || !h) { card.hidden = true; document.body.classList.remove("has-ramadan"); return; }
    var m = +h.m, d = +h.day, y = +h.year, title = "", big = "", sub = "";
    if (m === 9) {
      title = "رمضان مبارك";
      var eid = daysTo(hijriToDate(1, 10, y)); if (eid > 0) sub = "العيد بعد " + dayWord(eid);
      state.iftar = true;
    } else if (m === 10 && d <= 3) { title = "عيد فطر مبارك"; big = "عساكم من عوّاده"; }
    else if (m === 12 && d >= 10 && d <= 13) { title = "عيد أضحى مبارك"; big = "عساكم من عوّاده"; }
    else {
      var ram = daysTo(hijriToDate(1, 9, m < 9 ? y : y + 1)), adha = m === 12 && d < 10 || m < 12 ? daysTo(hijriToDate(10, 12, y)) : 999;
      if (adha > 0 && adha < ram && adha <= SET.ramadanLead) { title = "باقي على عيد الأضحى"; big = dayWord(adha); }
      // الأيام الكاملة الباقية قبل رمضان، بدون عدّ ١ رمضان نفسه. وآخر يوم من شعبان "غدًا" بدل صفر
      else if (ram === 1) { title = "رمضان"; big = "غدًا"; }
      else if (ram > 0 && ram <= SET.ramadanLead) { title = "باقي على رمضان"; big = dayWord(ram - 1); }
    }
    document.body.classList.toggle("has-ramadan", !!title);
    if (!title) { card.hidden = true; return; }
    card.hidden = false;
    $("rTitle").textContent = title; $("rSub").textContent = sub; $("rSub").hidden = !sub;
    if (!state.iftar) { $("rLabel").textContent = ""; $("rBig").textContent = big; }
    tickRamadan();
  }
  // في رمضان: عدّاد الإفطار (من الفجر للمغرب) والسحور (من المغرب للإمساك)
  function tickRamadan() {
    if (!state.iftar) return;
    var t = state.prayer.timings, now = new Date(), fajr = hm(t.Fajr), mag = hm(t.Maghrib), ims = hm(t.Imsak || t.Fajr);
    if (now >= fajr && now < mag) { $("rLabel").textContent = "باقي على الإفطار"; $("rBig").textContent = span(mag - now); }
    else { if (now >= mag) ims.setDate(ims.getDate() + 1); $("rLabel").textContent = "باقي على السحور (الإمساك)"; $("rBig").textContent = span(ims - now); }
  }

  // ---------- التعتيم الليلي ----------
  var wakeUntil = 0; window.TVDIM = function () { dim(); };
  addEventListener("keydown", function () { wakeUntil = Date.now() + 120000; dim(); }, true);
  function dim() {
    var el = $("dim"), p = state.prayer, on = false;
    if (SET.nightDim !== "off" && p) {
      var now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
      var toM = function (k) { var a = p.timings[k].split(":"); return +a[0] * 60 + parseInt(a[1], 10); };
      var start = SET.nightDim === "isha" ? toM("Isha") + 60 : +SET.nightDim * 60, end = toM("Fajr");
      on = start > end ? (mins >= start || mins < end) : (mins >= start && mins < end);
    }
    if (Date.now() < wakeUntil) on = false;
    el.style.opacity = on ? SET.dimLevel : 0;
  }

  // ---------- المواسم (تقويم الأنواء المتعارف عليه في السعودية والخليج، تواريخ تقريبية) ----------
  // [شهر، يوم البداية، الموسم، النجم/الطالع داخل الموسم]
  var SEASONS = [
    [1, 16, "الشبط", ""], [2, 10, "العقارب", ""], [3, 8, "الحميمين", ""], [4, 3, "الذراعين", ""],
    [4, 29, "الكنة", "الثريا"], [6, 7, "القيظ", "الثريا"], [6, 20, "القيظ", "التويبع"], [7, 3, "القيظ", "الجوزاء الأولى"],
    [7, 16, "القيظ", "جمرة القيظ"], [7, 29, "القيظ", "المرزم"], [8, 11, "القيظ", "الكليبين"],
    [8, 24, "سهيل", ""], [10, 16, "الوسم", ""], [12, 7, "المربعانية", ""]
  ];
  var GMONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
  function season(now) {
    var t = new Date(now.getFullYear(), now.getMonth(), now.getDate()), y = t.getFullYear();
    function at(i, yy) { var s = SEASONS[(i + SEASONS.length) % SEASONS.length]; return new Date(yy, s[0] - 1, s[1]); }
    var i = SEASONS.length - 1, sy = y - 1;
    for (var k = 0; k < SEASONS.length; k++) if (at(k, y) <= t) { i = k; sy = y; }
    var name = SEASONS[i][2], a = i, ay = sy;
    while (SEASONS[(a - 1 + SEASONS.length) % SEASONS.length][2] === name) { a--; if (a < 0) { a += SEASONS.length; ay--; } } // بداية الموسم كاملًا
    var b = i + 1, by = sy;
    while (SEASONS[b % SEASONS.length][2] === name) b++;
    if (b >= SEASONS.length) { b -= SEASONS.length; by++; }
    var start = at(a, ay), end = at(b, by), day = Math.round((t - start) / 864e5) + 1, len = Math.round((end - start) / 864e5);
    return { name: name, star: SEASONS[i][3], day: day, len: len };
  }
  function renderSeason(now) {
    var el = $("season");
    var parts = [];
    if (SET.gregMonths === "both") parts.push(GMONTHS[now.getMonth()]); // اسم الشهر الثاني في سطر المواسم عشان ما يلتف التاريخ
    if (SET.seasonNames !== "off") {
      var s = season(now);
      parts.push("موسم " + s.name + (s.star && s.star !== s.name ? " (" + s.star + ")" : ""));
      if (SET.seasonNames === "days") parts.push("اليوم " + ar(s.day) + " من " + ar(s.len));
    }
    el.textContent = parts.join(" · "); el.hidden = !parts.length;
  }
  function gregText(now) {
    var txt = FMT_D.format(now), syr = GMONTHS[now.getMonth()];
    if (SET.gregMonths === "syriac") return txt.replace(FMT_M.format(now), syr);
    return txt;
  }

  // ---------- المناسبات (من التاريخ الهجري) ----------
  function occasionFor(m, d) {
    if (m === 1 && d === 9) return "تاسوعاء · يُسنّ صيامه مع عاشوراء";
    if (m === 1 && d === 10) return "عاشوراء · صيامه يكفّر السنة الماضية";
    if (m === 12 && d === 9) return "يوم عرفة · صيامه يكفّر سنتين";
    if (m === 12 && d === 10) return "عيد الأضحى";
    if (m === 12 && d >= 11 && d <= 13) return "أيام التشريق · أيام أكل وشرب وذكر لله";
    if (m === 12 && d >= 1 && d <= 8) return "عشر ذي الحجة · العمل الصالح فيها أحب إلى الله";
    if (m === 10 && d === 1) return "عيد الفطر";
    if (m === 10 && d >= 2) return "صيام ست من شوال";
    if (m !== 9 && d >= 13 && d <= 15) return "الأيام البيض · صيام ثلاثة أيام من الشهر";
    return "";
  }
  function renderOccasion() {
    var el = $("occasion"), h = hijriNow();
    if (!SET.showOccasions || !h) { el.hidden = true; return; }
    var m = +h.m, d = +h.day, today = occasionFor(m, d), tm = d < 29 ? occasionFor(m, d + 1) : "", txt = "";
    var big = tm && !/^(عشر|صيام ست|أيام التشريق|الأيام البيض)/.test(tm);
    if (today && !(big && /^(عشر|صيام ست)/.test(today))) txt = "اليوم: " + today;
    else if (big || (tm && !today && /^الأيام البيض/.test(tm))) txt = "غدًا: " + tm;
    el.textContent = txt; el.hidden = !txt;
  }

  // ---------- تنبيه المباراة ----------
  function tickAlert(now) {
    var el = $("toast"), lead = +SET.matchAlert, k = state.kick;
    if (!lead || !SET.football || !k || state.sample.next) { el.hidden = true; return; }
    var left = k - now, other = state.next ? teamAr(state.next.strHomeTeam === TEAM.name ? state.next.strAwayTeam : state.next.strHomeTeam) : "";
    if (left > 0 && left <= lead * 60000) {
      var mins = Math.ceil(left / 60000);
      el.textContent = "⚽ مباراة " + TEAM.ar + (other ? " و" + other : "") + " بعد " + (mins === 1 ? "دقيقة" : mins === 2 ? "دقيقتين" : ar(mins) + (mins <= 10 ? " دقائق" : " دقيقة"));
      el.hidden = false;
    } else if (left <= 0 && left > -10 * 60000) { el.textContent = "⚽ بدأت مباراة " + TEAM.ar + (other ? " و" + other : ""); el.hidden = false; }
    else el.hidden = true;
  }

  function countText(now) {
    var n = state.next || {};
    if (n.state === "in" && n.intHomeScore != null) return scoreHtml(n);
    if (state.kick > now) return span(state.kick - now);
    return now - state.kick < 2.25 * 3600000 ? "جارية الآن" : "انتهت";
  }
  var lastDay = "";
  function tick() {
    var now = new Date(), c = clock12(now);
    $("time").innerHTML = c.t.replace(":", '<span class="colon">:</span>') + "<small>" + c.ap + "</small>";
    $("greg").textContent = gregText(now);
    if (todayKey(now) !== lastDay) { lastDay = todayKey(now); renderSeason(now); renderOccasion(); renderPrayer(); renderRamadan(); sky(); }
    if (state.nextPrayer) $("nextIn").textContent = span(state.nextPrayer.at - now);
    tickRamadan(); tickAlert(now); if (now.getSeconds() === 0) dim();
    if (state.kick) $("countdown").innerHTML = countText(now);
    // يوم جديد: نجيب مواقيت اليوم (مرة كل ١٠ دقائق إذا ما فيه نت)
    if (state.prayer && state.prayer.day && state.prayer.day !== todayKey() && now - (state.prayerTry || 0) > 600000) {
      state.prayerTry = +now; runners.prayer();
    }
  }
  // ضبط تلقائي لأي شاشة: نقيس مساحة العرض الفعلية، نمد اللوح على نسبة الشاشة (مو لازم ١٦:٩)،
  // ونصغّر/نكبّر الكل بنسبة وحدة. إذا الشاشة 1920×1080 بالضبط ما نستخدم تحويل (أخف على المعالج)
  function fit() {
    var de = document.documentElement, vv = window.visualViewport;
    var w = innerWidth || de.clientWidth || (vv && vv.width) || screen.width, h = innerHeight || de.clientHeight || (vv && vv.height) || screen.height;
    if (!w || !h) return setTimeout(fit, 250); // بعض أجهزة أندرويد تعطي صفر أول ما تفتح
    var r = Math.max(4 / 3, Math.min(21 / 9, w / h)), W = 1920, Hh = 1080;
    if (r > 16 / 9) W = Math.round(1080 * r); else Hh = Math.round(1920 / r);
    var m = 1 - 2 * (+SET.overscan || 0) / 100, user = SET.uiScale === "auto" ? 1 : +SET.uiScale || 1;
    var k = Math.min(w / W, h / Hh) * m * user, st = document.getElementById("stage").style;
    st.width = W + "px"; st.height = Hh + "px";
    if (Math.abs(k - 1) < 0.01 && W === w && Hh === h) { st.transform = "none"; st.left = st.top = "0"; }
    else { st.transform = ""; st.left = st.top = ""; st.setProperty("--k", k); }
    window.TVSCREEN = { w: Math.round(w), h: Math.round(h), k: k };
  }
  window.TVFIT = fit;
  addEventListener("resize", fit); addEventListener("load", fit); fit(); setTimeout(fit, 1000);

  $("cityName").textContent = CITY.ar; $("wCity").textContent = CITY.ar;
  $("newsSrc").textContent = TVSET.newsName();
  $("matchTitle").textContent = "مباراة " + TEAM.ar + " القادمة";
  tick(); setInterval(tick, 1000); setTimeout(dim, 1500);
  setInterval(function () { renderPrayer(); sky(); }, 60000);
  setInterval(renderWeather, 600000); // الحرارة تمشي مع الوقت حتى لو انقطع النت
  nextDhikr(); setInterval(nextDhikr, SET.dhikrEvery * 1000);
  setInterval(function () { newsIdx++; renderNews(); }, 9000);
  setInterval(function () { lastIdx++; renderLast(); }, 8000);
})();
