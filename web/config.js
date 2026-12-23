// الإعدادات الافتراضية والقوائم. كل شي هنا يتغيّر من شاشة الإعدادات في التلفزيون.
(function () {
  var GN = "https://news.google.com/rss";
  var TAIL = "hl=ar&gl=SA&ceid=SA:ar";
  window.TV_CATALOG = {
    // المدينة، الاسم، خط العرض، خط الطول، رمز أقرب مطار يرصد الحرارة، وشبكته إذا مو سعودية (مكة ما لها محطة قريبة)
    cities: [
      ["riyadh", "الرياض", 24.7136, 46.6753, "OERK"], ["jeddah", "جدة", 21.4858, 39.1925, "OEJN"], ["makkah", "مكة المكرمة", 21.3891, 39.8579],
      ["madinah", "المدينة المنورة", 24.5247, 39.5692, "OEMA"], ["dammam", "الدمام", 26.4207, 50.0888, "OEDR"], ["khobar", "الخبر", 26.2172, 50.1971, "OEDR"],
      ["ahsa", "الأحساء", 25.3833, 49.5833, "OEAH"], ["qassim", "بريدة", 26.326, 43.975, "OEGS"], ["hail", "حائل", 27.5114, 41.7208, "OEHL"],
      ["tabuk", "تبوك", 28.3835, 36.5662, "OETB"], ["abha", "أبها", 18.2164, 42.5053, "OEAB"], ["taif", "الطائف", 21.2703, 40.4158, "OETF"],
      ["jazan", "جازان", 16.8892, 42.5511, "OEGN"], ["najran", "نجران", 17.5656, 44.2289, "OENG"], ["kuwait", "الكويت", 29.3759, 47.9774, "OKKK", "KW"],
      ["dubai", "دبي", 25.2048, 55.2708, "OMDB", "AE"], ["doha", "الدوحة", 25.2854, 51.531, "OTHH", "QA"], ["manama", "المنامة", 26.2285, 50.586, "OBBI", "BH"], ["muscat", "مسقط", 23.588, 58.3829, "OOMS", "OM"]
    ],
    // اسم الفريق كما في TheSportsDB، والاسم العربي، ورقمه في TheSportsDB، ورقمه في ESPN
    teams: [
      ["Al-Hilal", "الهلال", "136013", "929"], ["Al-Nassr", "النصر", "136022", "817"], ["Al-Ittihad", "الاتحاد", "136018", "2276"], ["Al-Ahli", "الأهلي", "137721", "8346"],
      ["Al-Shabab", "الشباب", "136020", "793"], ["Al-Qadsiah", "القادسية", "136015", "22022"], ["Al-Ettifaq", "الاتفاق", "136017", "8363"], ["Al-Taawoun", "التعاون", "136012", "18459"],
      ["Al-Fateh", "الفتح", "136011", "13033"], ["Al-Khaleej", "الخليج", "139080", "21829"], ["Al-Fayha", "الفيحاء", "136014", "21827"], ["Al-Riyadh", "الرياض", "147445", "21965"], ["Damac", "ضمك"]
    ],
    news: [
      ["sa", "أهم الأخبار", GN + "?" + TAIL],
      ["sports", "رياضة", GN + "/headlines/section/topic/SPORTS?" + TAIL],
      ["team", "أخبار فريقك", GN + "/search?q={team}&" + TAIL],
      ["business", "اقتصاد", GN + "/headlines/section/topic/BUSINESS?" + TAIL],
      ["tech", "تقنية", GN + "/headlines/section/topic/TECHNOLOGY?" + TAIL],
      ["world", "العالم", GN + "/headlines/section/topic/WORLD?" + TAIL]
    ],
    methods: [[4, "أم القرى"], [3, "رابطة العالم الإسلامي"], [8, "منطقة الخليج"], [9, "الكويت"], [10, "قطر"], [16, "دبي"], [5, "الهيئة المصرية"]]
  };
  // نسخة احتياطية من قائمة الخلفيات، تُستخدم إذا ملف bg/list.js ما وصل
  window.BG_FALLBACK = [{"file": "bg01.jpg", "name": "جزيرة بادار", "by": "Jakub Hałun", "lic": "CC BY 4.0"}, {"file": "bg02.jpg", "name": "شفق لوفوتين", "by": "Johannes Groll followhansi", "lic": "CC0"}, {"file": "bg03.jpg", "name": "بحيرة جبلية في نيبال", "by": "Vyacheslav Argenberg", "lic": "CC BY 4.0"}, {"file": "bg04.jpg", "name": "خليج ها لونغ", "by": "Jakub Hałun", "lic": "CC BY 4.0"}, {"file": "bg05.jpg", "name": "ميلفورد ساوند", "by": "Krzysztof Golik", "lic": "CC BY-SA 4.0"}, {"file": "bg06.jpg", "name": "وادي رم", "by": "Berthold Werner", "lic": "CC BY-SA 3.0"}, {"file": "bg07.jpg", "name": "بحيرة لويز", "by": "Chensiyuan", "lic": "CC BY-SA 4.0"}, {"file": "bg08.jpg", "name": "شلالات بليتفيتش", "by": "Tesla Delacroix", "lic": "CC BY-SA 4.0"}, {"file": "bg09.jpg", "name": "ماترهورن", "by": "Liridon", "lic": "CC BY-SA 4.0"}, {"file": "bg10.jpg", "name": "جانغجياجيه", "by": "chensiyuan", "lic": "CC BY-SA 4.0"}];
  window.TV_DEFAULTS = {
    // الأقسام
    showClock: true, showDhikr: true, showPrayer: true, showMatch: true, showLast: true, showWeather: true, showNews: true, showApps: true,
    // المظهر
    fontScale: 1, textColor: "auto", fontWeight: "normal", textShadow: "off", clockSize: 1, motion: "calm", accent: "gold", cards: "glass", sky: "photos", plainMode: "solid", plainColor: "navy", plainColor2: "purple", gradDir: "160", cycleEvery: 5, plainPattern: "none", plainInk: "auto", plainOccasion: false, plainHue: 220, plainSat: 45, plainLight: 18, bgPick: "all", bgEvery: 10, clock24: false, digits: "ar",
    // الصلاة والأذكار
    city: "riyadh", method: 4, dhikrEvery: 15, dhikrMode: "auto",
    // المباريات
    football: true, team: "Al-Hilal",
    // رمضان، التعتيم الليلي، الجوال
    showRamadan: true, showOccasions: true, matchAlert: 15, leagueToday: true, quranWird: true, seasonNames: "days", gregMonths: "both", ramadanLead: 30, nightDim: "off", dimLevel: 0.55, phoneControl: true, autoUpdate: true,
    // الأخبار
    news: "sa", newsCount: 4,
    // الطقس
    weatherDays: 5,
    // التطبيقات المفضلة (أندرويد)
    favApps: [], hiddenApps: [], showSystemApps: false,
    // وضع التلفزيون الخفيف (يتفعّل تلقائيًا على التلفزيونات)
    perf: "auto",
    // مقاس الواجهة: تلقائي حسب الشاشة، وهامش الحواف للتلفزيونات اللي تقص الأطراف، وفتح Itv بعد تشغيل جهاز أندرويد
    uiScale: "auto", overscan: 0, bootOpen: false
  };
  window.TV_VERSION = "1.9.2";
  window.TV_CONFIG = { repo: "MrMoh1430/tv-screen", phoneUrl: "https://mrmoh1430.github.io/tv-screen/phone/", relay: "https://ntfy.sh/", sportsKey: "123", refreshMinutes: { prayer: 360, weather: 30, matches: 15, news: 20 } };
})();
