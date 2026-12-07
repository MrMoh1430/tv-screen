// بيانات تجريبية تُعرض فقط إذا تعذّر الاتصال ولا توجد بيانات محفوظة (مثل صفحة المعاينة)
(function () {
  var d = new Date(), day = 864e5;
  function iso(ms) { return new Date(ms).toISOString().slice(0, 19); }
  window.SAMPLE = {
    prayer: {
      timings: { Imsak: "04:51", Fajr: "05:01", Sunrise: "06:25", Dhuhr: "11:45", Asr: "14:45", Maghrib: "17:05", Isha: "18:35" },
      hijri: { day: "27", month: "جمادى الآخرة", m: 6, year: "1448" }
    },
    weather: {
      current: { temperature_2m: 22, weather_code: 1, relative_humidity_2m: 28, wind_speed_10m: 12 },
      daily: {
        time: [0, 1, 2, 3, 4].map(function (i) { return new Date(+d + i * day).toISOString().slice(0, 10); }),
        weather_code: [1, 0, 2, 3, 61],
        temperature_2m_max: [25, 26, 24, 22, 21],
        temperature_2m_min: [13, 14, 13, 12, 11]
      }
    },
    next: { strHomeTeam: "Al-Hilal", strAwayTeam: "Al-Nassr", strTimestamp: iso(+d + 2.3 * day), strLeague: "Saudi-Arabian Pro League", strVenue: "Kingdom Arena" },
    last: { strHomeTeam: "Al-Hilal", strAwayTeam: "Shabab Al-Ahli Dubai", intHomeScore: "2", intAwayScore: "0", dateEvent: "2026-11-03", strLeague: "AFC Champions League Elite" },
    news: [
      { title: "عنوان خبر تجريبي أول يظهر هنا عند الاتصال بالإنترنت", src: "معاينة" },
      { title: "عنوان خبر تجريبي ثانٍ من مصادر الأخبار العربية", src: "معاينة" },
      { title: "عنوان خبر تجريبي ثالث يتبدّل تلقائيًا كل بضع ثوانٍ", src: "معاينة" },
      { title: "عنوان خبر تجريبي رابع، والمصدر يظهر تحته", src: "معاينة" }
    ]
  };
})();
