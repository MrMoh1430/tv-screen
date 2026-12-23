// تكييف بسيط لكل نظام تلفزيون: إبقاء الشاشة شغالة وتجاهل أزرار الريموت غير المطلوبة
(function () {
  "use strict";
  // سامسونج Tizen: إيقاف شاشة التوقف وإبقاء الشاشة مضاءة
  try {
    if (window.webapis && webapis.appcommon) {
      webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF);
    }
    if (window.tizen && tizen.power) tizen.power.request("SCREEN", "SCREEN_NORMAL");
  } catch (e) {}
  // webOS: زر الرجوع يقفل التطبيق بدل ما يسوي شي غريب
  document.addEventListener("keydown", function (e) {
    if (e.keyCode === 461 && window.webOS && webOS.platformBack) webOS.platformBack();
    if (e.keyCode === 10009 && window.tizen) { try { tizen.application.getCurrentApplication().exit(); } catch (x) {} }
  });
})();
// أندرويد: تلميح صغير إن زر OK يفتح التطبيقات
window.showAppsHint = function () {
  var n = document.getElementById("sampleNote");
  var h = document.createElement("div");
  h.className = "sample"; h.style.bottom = "60px"; h.textContent = "اضغط OK لعرض التطبيقات";
  n.parentNode.appendChild(h);
  setTimeout(function () { h.remove(); }, 8000);
};
