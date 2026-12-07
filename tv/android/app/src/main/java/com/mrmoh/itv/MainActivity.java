package com.mrmoh.itv;

import android.app.Activity;
import android.content.Intent;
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

    @JavascriptInterface public void systemSettings() {
      startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
  }

  @Override public boolean onKeyDown(int code, KeyEvent e) {
    if (code == KeyEvent.KEYCODE_BACK) { // الرجوع يقفل الإعدادات، والشاشة الرئيسية نفسها ما تنقفل
      web.evaluateJavascript("window.tvBack&&tvBack()", null);
      return true;
    }
    return super.onKeyDown(code, e);
  }

  @Override protected void onResume() { super.onResume(); web.requestFocus(); }
}
