package com.mrmoh.tvscreen;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.BaseAdapter;
import android.widget.FrameLayout;
import android.widget.GridView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;

/** شاشة البيت لأندرويد TV: تعرض الصفحة، وزر OK يفتح قائمة التطبيقات. */
public class MainActivity extends Activity {
  private WebView web;
  private GridView grid;
  private final List<App> apps = new ArrayList<>();

  static class App { String label; Drawable icon; Intent intent; }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    FrameLayout root = new FrameLayout(this);
    root.setBackgroundColor(Color.rgb(11, 20, 48));

    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    s.setAllowUniversalAccessFromFileURLs(true); // يسمح بقراءة الأخبار والبيانات بدون قيود CORS
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setBackgroundColor(Color.rgb(11, 20, 48));
    web.setFocusable(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public void onPageFinished(WebView v, String url) {
        v.evaluateJavascript("window.TV_HOST='android';if(window.showAppsHint)showAppsHint();", null);
      }
    });
    web.loadUrl("file:///android_asset/web/index.html");
    root.addView(web, new FrameLayout.LayoutParams(-1, -1));

    grid = new GridView(this);
    grid.setNumColumns(6);
    grid.setPadding(80, 80, 80, 80);
    grid.setHorizontalSpacing(24);
    grid.setVerticalSpacing(24);
    grid.setBackgroundColor(Color.argb(235, 8, 12, 24));
    grid.setVisibility(View.GONE);
    grid.setAdapter(new Adapter());
    grid.setOnItemClickListener((p, v, i, id) -> {
      try { startActivity(apps.get(i).intent); } catch (Exception ignored) {}
      hideApps();
    });
    root.addView(grid, new FrameLayout.LayoutParams(-1, -1));
    setContentView(root);
  }

  private void loadApps() {
    apps.clear();
    PackageManager pm = getPackageManager();
    HashSet<String> seen = new HashSet<>();
    seen.add(getPackageName());
    for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER}) {
      Intent q = new Intent(Intent.ACTION_MAIN).addCategory(cat);
      for (ResolveInfo r : pm.queryIntentActivities(q, 0)) {
        String pkg = r.activityInfo.packageName;
        if (!seen.add(pkg)) continue;
        App a = new App();
        a.label = String.valueOf(r.loadLabel(pm));
        a.icon = r.loadIcon(pm);
        Intent li = pm.getLeanbackLaunchIntentForPackage(pkg);
        if (li == null) li = pm.getLaunchIntentForPackage(pkg);
        if (li == null) continue;
        a.intent = li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        apps.add(a);
      }
    }
    Collections.sort(apps, (x, y) -> x.label.compareToIgnoreCase(y.label));
    App st = new App();
    st.label = "الإعدادات";
    st.icon = getDrawable(android.R.drawable.ic_menu_preferences);
    st.intent = new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    apps.add(0, st);
  }

  private void showApps() {
    loadApps();
    ((BaseAdapter) grid.getAdapter()).notifyDataSetChanged();
    grid.setVisibility(View.VISIBLE);
    grid.requestFocus();
    grid.setSelection(0);
  }

  private void hideApps() { grid.setVisibility(View.GONE); }

  @Override public boolean onKeyDown(int code, KeyEvent e) {
    boolean open = grid.getVisibility() == View.VISIBLE;
    if (!open && (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER
        || code == KeyEvent.KEYCODE_MENU || code == KeyEvent.KEYCODE_DPAD_DOWN)) { showApps(); return true; }
    if (open && code == KeyEvent.KEYCODE_BACK) { hideApps(); return true; }
    if (!open && code == KeyEvent.KEYCODE_BACK) return true; // الشاشة الرئيسية ما تُقفل بزر الرجوع
    return super.onKeyDown(code, e);
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); hideApps(); }

  private class Adapter extends BaseAdapter {
    public int getCount() { return apps.size(); }
    public Object getItem(int i) { return apps.get(i); }
    public long getItemId(int i) { return i; }
    public View getView(int i, View cv, ViewGroup parent) {
      LinearLayout box;
      if (cv == null) {
        box = new LinearLayout(MainActivity.this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(16, 20, 16, 20);
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(24);
        bg.setColor(Color.argb(40, 255, 255, 255));
        GradientDrawable focus = new GradientDrawable();
        focus.setCornerRadius(24);
        focus.setColor(Color.argb(110, 242, 196, 109));
        android.graphics.drawable.StateListDrawable sl = new android.graphics.drawable.StateListDrawable();
        sl.addState(new int[]{android.R.attr.state_selected}, focus);
        sl.addState(new int[]{android.R.attr.state_focused}, focus);
        sl.addState(new int[]{}, bg);
        box.setBackground(sl);
        ImageView iv = new ImageView(MainActivity.this);
        box.addView(iv, new LinearLayout.LayoutParams(140, 100));
        TextView tv = new TextView(MainActivity.this);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(16);
        tv.setGravity(Gravity.CENTER);
        tv.setSingleLine(true);
        box.addView(tv);
      } else box = (LinearLayout) cv;
      App a = apps.get(i);
      ((ImageView) box.getChildAt(0)).setImageDrawable(a.icon);
      ((TextView) box.getChildAt(1)).setText(a.label);
      return box;
    }
  }
}
