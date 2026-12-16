// قائمة الإعدادات: يستخدمها التلفزيون (settings.js) وصفحة الجوال (phone/)
(function () {
  "use strict";
  var K = window.TV_CATALOG;
  if (!window.BG_LIST || !window.BG_LIST.length) window.BG_LIST = window.BG_FALLBACK || [];
  var ON = [[true, "ظاهر"], [false, "مخفي"]];
  // اسم، عربي، اللون، لون النص فوقه
  var ACCENTS = [["gold", "ذهبي", "#f2c46d", "#1a1205"], ["blue", "أزرق", "#5aa2ff", "#04142e"], ["mint", "نعناعي", "#5fe0b0", "#04231a"],
    ["rose", "وردي", "#ff8fb8", "#2e0616"], ["violet", "بنفسجي", "#b79bff", "#160c33"], ["orange", "برتقالي", "#ffa45c", "#2b1200"],
    ["sand", "رملي", "#e8d3b0", "#231a0c"], ["white", "أبيض", "#ffffff", "#111111"]];
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  var TEXTC = [["auto", "تلقائي", ""], ["white", "أبيض ناصع", "#ffffff"], ["cream", "كريمي", "#fbf2e0"], ["sand", "رملي", "#ecd9b4"],
    ["sky", "أزرق سماوي", "#d6e8ff"], ["mint", "نعناعي فاتح", "#d4f7e8"], ["accent", "نفس اللون المميز", "acc"]];
  // ألوان الخلفية السادة: اسم، عربي، اللون. "custom" يبني اللون من الدرجة والتشبع والفتاحة
  var PLAIN = [["navy", "كحلي ليلي", "#101626"], ["black", "أسود", "#000000"], ["charcoal", "رمادي فحمي", "#1f2226"], ["slate", "رمادي مزرق", "#2c3744"],
    ["blue", "أزرق غامق", "#0d2a5c"], ["teal", "فيروزي غامق", "#0b3a40"], ["green", "أخضر غامق", "#0f3a24"], ["olive", "زيتي", "#33361a"],
    ["brown", "بني قهوة", "#3a2618"], ["burgundy", "عنابي", "#4a1020"], ["red", "أحمر غامق", "#5a1414"], ["purple", "بنفسجي غامق", "#2e1748"],
    ["plum", "برقوقي", "#45193f"], ["sand", "رملي", "#8a7356"], ["custom", "لون مخصص (تختاره بنفسك)", ""]];
  var HUES = [[0, "أحمر"], [25, "برتقالي"], [45, "ذهبي"], [65, "زيتي"], [120, "أخضر"], [155, "زمردي"], [180, "فيروزي"], [200, "سماوي"],
    [220, "أزرق"], [245, "نيلي"], [270, "بنفسجي"], [300, "أرجواني"], [330, "وردي"]];
  function hex2(n) { n = Math.max(0, Math.min(255, Math.round(n))); return (n < 16 ? "0" : "") + n.toString(16); }
  function rgbHex(r, g, b) { return "#" + hex2(r) + hex2(g) + hex2(b); }
  function hslHex(h, s, l) {
    s /= 100; l /= 100;
    var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
    var f = function (n) { return 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))); };
    return rgbHex(f(0), f(8), f(4));
  }
  function lum(hex) { var n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; }
  function pick(id) { return (PLAIN.filter(function (c) { return c[0] === id && c[2]; })[0] || PLAIN[0])[2]; }
  // اللون الأول (أو الوحيد) للخلفية السادة
  function plainColor(S) { return S.plainColor === "custom" ? hslHex(+S.plainHue, +S.plainSat, +S.plainLight) : pick(S.plainColor); }
  function swatchColor(t, S) { return t === "plain2" ? pick(S.plainColor2) : plainColor(S); }
  // ألوان "يتغير مع وقت اليوم" (فوق، تحت) حسب وقت الصلاة
  var PHASE = { night: ["#0b1026", "#1c2446"], dawn: ["#2b2d5c", "#9c6478"], day: ["#2d6fb8", "#86b6e0"], asr: ["#3c74ad", "#c9a274"], sunset: ["#2a2456", "#b85a3c"] };
  var CYCLE = ["navy", "blue", "teal", "green", "olive", "brown", "burgundy", "purple", "plum", "slate"];
  var PATTERN = {
    dots: function (c) { return "<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><circle cx='22' cy='22' r='2.2' fill='" + c + "' fill-opacity='.10'/></svg>"; },
    lines: function (c) { return "<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><path d='M-7 7L7-7M0 28L28 0M21 35L35 21' stroke='" + c + "' stroke-opacity='.07' stroke-width='2'/></svg>"; },
    stars: function (c) { return "<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><g fill='none' stroke='" + c + "' stroke-opacity='.08' stroke-width='1.5'><rect x='28' y='28' width='40' height='40'/><rect x='28' y='28' width='40' height='40' transform='rotate(45 48 48)'/><circle cx='48' cy='48' r='9'/><path d='M0 0L14 14M96 0L82 14M0 96L14 82M96 96L82 82'/></g></svg>"; }
  };
  // الخلفية السادة كاملة: env = {phase, hijri:{m,day}, accent:"#hex", now}
  function plainBg(S, env) {
    env = env || {};
    var a = plainColor(S), b = null, mode = S.plainMode, h = env.hijri, occ = null;
    if (S.plainOccasion && h && h.m) {
      var m = +h.m, d = +h.day;
      if (m === 9) occ = ["#1a1240", "#3a2a6a"]; // رمضان
      else if ((m === 10 && d <= 3) || (m === 12 && d >= 10 && d <= 13)) occ = ["#0f4a2e", "#2a7a4c"]; // العيد
    }
    if (occ) { a = occ[0]; b = occ[1]; mode = "time"; }
    else if (mode === "gradient") b = pick(S.plainColor2);
    else if (mode === "time") { var t = PHASE[env.phase] || PHASE.night; a = t[0]; b = t[1]; }
    else if (mode === "cycle") { var i = Math.floor((env.now || Date.now()) / (S.cycleEvery * 60000)) % CYCLE.length; a = pick(CYCLE[i]); }
    else if (mode === "accent" && env.accent) { var n = parseInt(env.accent.slice(1), 16); a = rgbHex((n >> 16) * .3 + 8, (n >> 8 & 255) * .3 + 10, (n & 255) * .3 + 16); }
    var L = b ? (lum(a) + lum(b)) / 2 : lum(a), bright = L > 0.55;
    var layers = [];
    if (PATTERN[S.plainPattern]) layers.push('url("data:image/svg+xml,' + encodeURIComponent(PATTERN[S.plainPattern](bright ? "black" : "white")) + '")');
    if (b) layers.push(mode === "gradient" && S.gradDir === "radial" ? "radial-gradient(circle at 50% 45%," + b + "," + a + ")" :
      "linear-gradient(" + (mode === "gradient" ? S.gradDir : 180) + "deg," + a + "," + b + ")");
    return { bg: (layers.length ? layers.join(",") + " " : "") + a, color: a, bright: bright };
  }
  // الوضع الخاص: أيام الشهر بالأرقام العربية، والأشهر لاشتراك سنوي
  var AD = "٠١٢٣٤٥٦٧٨٩", MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function arN(n) { return String(n).replace(/[0-9]/g, function (d) { return AD.charAt(+d); }); }
  var DAYS = [[0, "ما حددته"]]; for (var dd = 1; dd <= 31; dd++) DAYS.push([dd, "يوم " + arN(dd)]);
  // صفوف تظهر بس إذا لها معنى
  function shown(k, S) {
    var p = S.sky === "plain", m = S.plainMode;
    if (k === "bgPick" || k === "bgEvery") return S.sky === "photos";
    if (k === "plainMode" || k === "plainPattern" || k === "plainInk" || k === "plainOccasion") return p;
    if (k === "plainColor") return p && (m === "solid" || m === "gradient");
    if (k === "plainHue" || k === "plainSat" || k === "plainLight") return p && (m === "solid" || m === "gradient") && S.plainColor === "custom";
    if (k === "plainColor2" || k === "gradDir") return p && m === "gradient";
    if (k === "cycleEvery") return p && m === "cycle";
    return true;
  }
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
      ["plainMode", "طريقة التلوين", [["solid", "لون واحد (بدون إضافات)"], ["gradient", "تدرّج لونين"], ["time", "يتغير مع وقت اليوم"], ["cycle", "ألوان تتبدل ببطء"], ["accent", "نفس اللون المميز (غامق)"]]],
      ["plainColor", "اللون", PLAIN.map(function (c) { return [c[0], c[1]]; }), "", "plain"],
      ["plainHue", "اللون المخصص: الدرجة", HUES, "", "plain"],
      ["plainSat", "اللون المخصص: الحيوية", [[0, "رمادي"], [25, "هادئ"], [45, "متوسط"], [65, "زاهي"], [85, "زاهي جدًا"]], "", "plain"],
      ["plainLight", "اللون المخصص: الفتاحة", [[6, "غامق جدًا"], [12, "غامق"], [18, "متوسط الغامق"], [26, "متوسط"], [36, "فاتح شوي"], [48, "فاتح"], [62, "فاتح جدًا"]], "", "plain"],
      ["plainColor2", "اللون الثاني للتدرّج", PLAIN.filter(function (c) { return c[2]; }).map(function (c) { return [c[0], c[1]]; }), "", "plain2"],
      ["gradDir", "اتجاه التدرّج", [["160", "مائل"], ["180", "من فوق لتحت"], ["90", "من اليمين لليسار"], ["radial", "دائري من النص"]]],
      ["cycleEvery", "تبديل اللون كل", [[1, "دقيقة"], [5, "٥ دقائق"], [15, "ربع ساعة"], [60, "ساعة"]]],
      ["plainPattern", "النقشة", [["none", "بدون"], ["dots", "نقاط خفيفة"], ["lines", "خطوط مائلة"], ["stars", "زخرفة إسلامية"]]],
      ["plainInk", "الخط فوق الخلفية الفاتحة", [["auto", "يصير غامق تلقائي"], ["off", "بدون (يبقى مثل ما هو)"]]],
      ["plainOccasion", "ألوان رمضان والعيد", [[false, "بدون"], [true, "تتغير لوحدها وترجع بعدها"]]],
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
      ["quranWird", "ورد اليوم (صفحة من المصحف كل يوم)", [[true, "ظاهر بين الأذكار"], [false, "مخفي"]]],
      ["dhikrEvery", "تبديل الذكر كل", [[10, "١٠ ثوانٍ"], [15, "١٥ ثانية"], [30, "٣٠ ثانية"], [60, "دقيقة"]]]
    ]],
    ["match", "المباريات", [
      ["football", "ميزة الكورة", [[true, "شغالة"], [false, "مقفلة (بدون مباريات)"]]],
      ["team", "فريقك", K.teams.map(function (t) { return [t[0], t[1]]; })],
      ["matchAlert", "تنبيه قبل المباراة", [[15, "قبلها بربع ساعة"], [30, "قبلها بنص ساعة"], [60, "قبلها بساعة"], [0, "بدون تنبيه"]]],
      ["leagueToday", "مباريات الدوري اليوم", [[true, "تتبدل مع آخر نتيجة"], [false, "مخفية"]]]
    ]],
    ["ramadan", "رمضان والمناسبات", [
      ["showRamadan", "عدّاد رمضان والعيد", ON],
      ["showOccasions", "تذكير المناسبات (البيض، عرفة، عاشوراء…)", ON],
      ["ramadanLead", "يطلع العدّاد", [[15, "قبل رمضان بأسبوعين"], [30, "قبل رمضان بشهر"], [60, "قبل رمضان بشهرين"], [400, "دائمًا"]]]
    ]],
    ["season", "الأشهر والمواسم", [
      ["seasonNames", "اسم الموسم (المربعانية، الوسم…)", [["days", "ظاهر مع عدد الأيام"], ["name", "الاسم فقط"], ["off", "مخفي"]]],
      ["gregMonths", "أسماء الأشهر الميلادية", [["both", "ديسمبر + كانون الأول تحته"], ["syriac", "كانون الأول بدل ديسمبر"], ["plain", "ديسمبر فقط"]]]
    ]],
    ["night", "التعتيم الليلي", [
      ["nightDim", "تعتيم الشاشة", [["off", "مطفي"], ["isha", "بعد العشاء بساعة"], [22, "من ١٠ مساءً"], [23, "من ١١ مساءً"], [0, "من ١٢ بالليل"]]],
      ["dimLevel", "قوة التعتيم", [[0.35, "خفيف"], [0.55, "متوسط"], [0.75, "قوي"]]]
    ]],
    ["news", "الأخبار", [
      ["news", "المصدر", K.news.map(function (n) { return [n[0], n[1]]; })],
      ["newsCount", "عدد الأخبار", [[3, "٣"], [4, "٤"], [5, "٥"]]]
    ]],
    ["weather", "الطقس", [["weatherDays", "أيام التوقعات", [[3, "٣ أيام"], [5, "٥ أيام"]]]]],
    ["apps", "التطبيقات", [
      ["showApps", "صف التطبيقات", ON],
      ["showSystemApps", "تطبيقات النظام", [[false, "مخفية"], [true, "ظاهرة"]]]
    ], [["pickFav", "اختيار التطبيقات المفضلة"], ["pickHide", "إخفاء تطبيقات من القائمة"]]],
    ["phone", "التحكم من الجوال", [
      ["phoneControl", "التحكم من الجوال", [[true, "شغال"], [false, "مطفي"]]]
    ], [["newCode", "تغيير الرمز (الجوالات القديمة ما تقدر تتحكم)"]]],
    ["update", "التحديث", [
      ["autoUpdate", "التحديث التلقائي", [[true, "شغال"], [false, "مطفي"]]]
    ], [["checkUpdate", "تحقق من التحديث الحين"], ["rollback", "رجوع للنسخة المثبتة"]]],
    ["screen", "مقاس الشاشة", [
      ["uiScale", "حجم الواجهة", [["auto", "تلقائي (حسب الشاشة)"], [0.7, "٧٠٪"], [0.8, "٨٠٪"], [0.9, "٩٠٪"], [1.1, "١١٠٪"]]],
      ["overscan", "هامش الحواف (إذا الأطراف مقصوصة)", [[0, "بدون"], [2.5, "صغير"], [5, "متوسط"], [7.5, "كبير"]]]
    ]],
    ["home", "الشاشة الرئيسية (أندرويد)", [
      ["bootOpen", "يفتح Itv بعد تشغيل الجهاز", [[false, "لا"], [true, "نعم"]]]
    ], [["homeKey", "زر البيت يفتح Itv (الطريقة المضمونة)"], ["pickHome", "اختيار الشاشة الرئيسية (للأجهزة اللي تسمح)"]]],
    ["perf", "الحركة والأداء", [
      ["motion", "الحركة", [["calm", "حركة هادئة"], ["off", "بدون حركة"]]],
      ["perf", "الأداء", [["auto", "تلقائي"], ["lite", "خفيف وسريع"], ["full", "كل التأثيرات (للأجهزة القوية)"]]]
    ]],
    // يظهر بس بعد كتابة الرمز بأرقام الريموت، وما يطلع في الجوال
    ["secret", "الوضع الخاص", [
      ["claudeDay", "يوم تجديد اشتراك Claude", DAYS],
      ["claudeMonth", "نوع الاشتراك", [["every", "شهري (يتجدد كل شهر)"]].concat(MONTHS.map(function (m, i) { return [i + 1, "سنوي (يتجدد في " + m + ")"]; }))],
      ["claudePlan", "الخطة", [["pro", "Pro"], ["max5", "Max 5x"], ["max20", "Max 20x"], ["none", "بدون اسم الخطة"]]]
    ], [["secretOff", "إطفاء الوضع الخاص"]]]
  ];
  window.TV_SCHEMA = { ACCENTS: ACCENTS, TEXTC: TEXTC, PLAIN: PLAIN, SCHEMA: SCHEMA, MONTHS: MONTHS, rgba: rgba, ON: ON, plainColor: plainColor, swatchColor: swatchColor, plainBg: plainBg, shown: shown };
})();
