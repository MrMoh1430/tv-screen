// طبقة موحّدة للتطبيقات في كل التلفزيونات: قائمة التطبيقات، وتشغيل تطبيق، وفتح إعدادات التلفزيون
// TVHOST.apps(cb) ← cb([{pkg, label, icon}])   TVHOST.launch(id)   TVHOST.systemSettings (إذا متوفر)
(function () {
  "use strict";
  function iconUrl(p) { return !p ? "" : /^(data:|https?:|file:)/.test(p) ? p : "file://" + p; }

  // أندرويد: الجسر من تطبيقنا
  if (window.AndroidTV) {
    window.TVHOST = {
      name: "android",
      apps: function (cb) { try { cb(JSON.parse(window.AndroidTV.apps())); } catch (e) { cb([]); } },
      launch: function (id) { window.AndroidTV.launch(id); },
      systemSettings: function () { window.AndroidTV.systemSettings(); }
    };
    return;
  }

  // سامسونج Tizen
  if (window.tizen && tizen.application) {
    var SKIP = /widget|service|org\.tizen|com\.samsung\.tv\.(store|csfs)|MrMohTvScr/i;
    window.TVHOST = {
      name: "tizen",
      apps: function (cb) {
        try {
          tizen.application.getAppsInfo(function (list) {
            cb(list.filter(function (a) { return a.show !== false && a.name && !SKIP.test(a.id); })
              .map(function (a) { return { pkg: a.id, label: a.name, icon: iconUrl(a.iconPath) }; })
              .sort(function (x, y) { return x.label.localeCompare(y.label); }));
          }, function () { cb([]); });
        } catch (e) { cb([]); }
      },
      launch: function (id) { try { tizen.application.launch(id); } catch (e) {} }
    };
    return;
  }

  // webOS (LG، MTC وغيرها)
  if (window.PalmServiceBridge) {
    var call = function (uri, params, cb) {
      try {
        var b = new PalmServiceBridge();
        b.onservicecallback = function (msg) { try { cb && cb(JSON.parse(msg)); } catch (e) { cb && cb({}); } };
        b.call(uri, JSON.stringify(params || {}));
      } catch (e) { cb && cb({}); }
    };
    window.TVHOST = {
      name: "webos",
      apps: function (cb) {
        call("luna://com.webos.applicationManager/listLaunchPoints", {}, function (r) {
          var lp = (r && r.launchPoints) || [];
          cb(lp.filter(function (a) { return a.title && a.id !== "com.mrmoh.tvscreen" && a.id.indexOf("com.webos.app.inputcommon") < 0; })
            .map(function (a) { return { pkg: a.id, label: a.title, icon: iconUrl(a.largeIcon || a.icon), params: a.params }; })
            .sort(function (x, y) { return x.label.localeCompare(y.label); }));
        });
      },
      launch: function (id) { call("luna://com.webos.applicationManager/launch", { id: id }); },
      systemSettings: function () { call("luna://com.webos.applicationManager/launch", { id: "com.palm.app.settings" }); }
    };
  }
})();
