package com.mrmoh.itv;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.util.DisplayMetrics;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;

/** Itv لأندرويد TV: الواجهة كلها صفحة ويب، وهذا الجسر يعطيها قائمة التطبيقات ويشغّلها. */
public class MainActivity extends Activity {
  private WebView web;
  private final HashMap<String, String> iconCache = new HashMap<>();

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    s.setAllowUniversalAccessFromFileURLs(true); // يسمح بقراءة الأخبار والبيانات بدون قيود CORS
    s.setTextZoom(100); // تجاهل تكبير الخط في إعدادات الجهاز (كان يكبّر الواجهة على بعض الرسيفرات مثل Skyworth)
    s.setUseWideViewPort(false); s.setLoadWithOverviewMode(false); s.setSupportZoom(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setBackgroundColor(Color.rgb(11, 20, 48));
    web.setWebViewClient(new WebViewClient());
    web.addJavascriptInterface(new Bridge(), "AndroidTV");
    web.loadUrl("file:///android_asset/web/index.html");
    setContentView(web);
    web.requestFocus();
  }

  private String iconData(ResolveInfo r, PackageManager pm) {
    String pkg = r.activityInfo.packageName;
    if (iconCache.containsKey(pkg)) return iconCache.get(pkg);
    try {
      Drawable d = r.activityInfo.loadBanner(pm);
      if (d == null) d = r.loadIcon(pm);
      int w = 240, h = d.getIntrinsicWidth() > d.getIntrinsicHeight() * 1.3 ? 135 : 240;
      Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
      Canvas c = new Canvas(bm);
      d.setBounds(0, 0, w, h);
      d.draw(c);
      ByteArrayOutputStream out = new ByteArrayOutputStream();
      bm.compress(Bitmap.CompressFormat.PNG, 100, out);
      String uri = "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
      iconCache.put(pkg, uri);
      return uri;
    } catch (Exception e) { return ""; }
  }

  private class Bridge {
    @JavascriptInterface public String apps() {
      PackageManager pm = getPackageManager();
      HashSet<String> seen = new HashSet<>();
      seen.add(getPackageName());
      List<JSONObject> list = new ArrayList<>();
      for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER}) {
        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(cat), 0)) {
          String pkg = r.activityInfo.packageName;
          if (!seen.add(pkg)) continue;
          try {
            JSONObject o = new JSONObject();
            o.put("pkg", pkg);
            o.put("label", String.valueOf(r.loadLabel(pm)));
            o.put("icon", iconData(r, pm));
            o.put("sys", pm.getLeanbackLaunchIntentForPackage(pkg) == null); // تطبيق مو مصمم للتلفزيون
            list.add(o);
          } catch (Exception ignored) {}
        }
      }
      Collections.sort(list, (x, y) -> x.optString("label").compareToIgnoreCase(y.optString("label")));
      JSONArray arr = new JSONArray();
      for (JSONObject o : list) arr.put(o);
      return arr.toString();
    }

    @JavascriptInterface public void launch(String pkg) {
      PackageManager pm = getPackageManager();
      Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
      if (i == null) i = pm.getLaunchIntentForPackage(pkg);
      if (i != null) startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /** المقاس الحقيقي للشاشة بالبكسل والكثافة، للعرض في صفحة «مقاس الشاشة». */
    @JavascriptInterface public String screen() {
      DisplayMetrics m = new DisplayMetrics();
      if (Build.VERSION.SDK_INT >= 17) getWindowManager().getDefaultDisplay().getRealMetrics(m);
      else getWindowManager().getDefaultDisplay().getMetrics(m);
      try { return new JSONObject().put("w", m.widthPixels).put("h", m.heightPixels).put("d", m.density).put("model", Build.MANUFACTURER + " " + Build.MODEL).toString(); }
      catch (Exception e) { return "{}"; }
    }

    @JavascriptInterface public boolean isHome() {
      ResolveInfo r = getPackageManager().resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY);
      return (r != null && r.activityInfo != null && getPackageName().equals(r.activityInfo.packageName)) || homeKey();
    }

    /** هل خدمة «زر البيت» مفعّلة من تسهيل الاستخدام؟ */
    @JavascriptInterface public boolean homeKey() {
      String on = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
      return on != null && on.contains("com.mrmoh.itv.homekey/");
    }

    /** هل تطبيق «Itv زر البيت» الإضافي مثبّت؟ */
    @JavascriptInterface public boolean hasHomeKey() {
      try { getPackageManager().getPackageInfo("com.mrmoh.itv.homekey", 0); return true; } catch (Exception e) { return false; }
    }

    /** يفتح «تسهيل الاستخدام» عشان يشغّل/يطفي خدمة «Itv زر البيت». */
    @JavascriptInterface public void openHomeKey() {
      for (String a : new String[]{Settings.ACTION_ACCESSIBILITY_SETTINGS, Settings.ACTION_SETTINGS}) {
        try { startActivity(new Intent(a).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; } catch (Exception ignored) {}
      }
    }

    /** يفتح اختيار الشاشة الرئيسية. ما نفرض شي: المستخدم يختار Itv أو الأصلية. */
    @JavascriptInterface public void pickHome() {
      runOnUiThread(() -> {
        Intent hs = new Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (hs.resolveActivity(getPackageManager()) != null) { try { startActivity(hs); return; } catch (Exception ignored) {} }
        // أجهزة أندرويد TV غالبًا ما فيها صفحة الشاشة الرئيسية: نشغّل مكوّن وهمي لحظة فيرجع النظام يسأل
        PackageManager pm = getPackageManager();
        ComponentName fake = new ComponentName(MainActivity.this, getPackageName() + ".HomeChooser");
        pm.setComponentEnabledSetting(fake, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
        try { startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) {}
        pm.setComponentEnabledSetting(fake, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
      });
    }

    /** «يفتح Itv بعد تشغيل الجهاز»: نحفظه لـ BootReceiver. أندرويد ١٠+ يحتاج إذن «العرض فوق التطبيقات». */
    @JavascriptInterface public void setBoot(boolean on) {
      SharedPreferences p = getSharedPreferences("itv", MODE_PRIVATE);
      boolean was = p.getBoolean("bootOpen", false);
      p.edit().putBoolean("bootOpen", on).apply();
      if (on && !was && Build.VERSION.SDK_INT >= 29 && !Settings.canDrawOverlays(MainActivity.this)) {
        try {
          startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) {}
      }
    }

    @JavascriptInterface public void systemSettings() {
      startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
  }

  @Override public boolean onKeyDown(int code, KeyEvent e) {
    if (code == KeyEvent.KEYCODE_BACK) { // الرجوع يقفل الإعدادات، والشاشة الرئيسية نفسها ما تنقفل
      web.evaluateJavascript("window.tvBack&&tvBack()", null);
      return true;
    }
    if (code == KeyEvent.KEYCODE_MENU || code == KeyEvent.KEYCODE_SETTINGS) { // زر القائمة/الإعدادات في الريموت يفتح إعدادات Itv
      web.evaluateJavascript("window.tvMenu&&tvMenu()", null);
      return true;
    }
    return super.onKeyDown(code, e);
  }

  @Override protected void onResume() { super.onResume(); web.requestFocus(); }
}
