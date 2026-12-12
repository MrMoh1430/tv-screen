package com.mrmoh.itv;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

import java.util.HashSet;

/**
 * لأجهزة أندرويد TV اللي ما تسمح بتغيير الشاشة الرئيسية (مثل Skyworth LEAP-S1):
 * إذا المستخدم شغّل الخدمة من «تسهيل الاستخدام»، زر البيت يفتح Itv،
 * وإذا طلعت الشاشة الأصلية لأي سبب نرجّع Itv فوقها. تطفيها من نفس المكان.
 */
public class HomeService extends AccessibilityService {
  private final HashSet<String> launchers = new HashSet<>();

  @Override protected void onServiceConnected() {
    PackageManager pm = getPackageManager();
    for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0))
      if (!getPackageName().equals(r.activityInfo.packageName)) launchers.add(r.activityInfo.packageName);
    launchers.remove("com.android.settings"); // بعض الأجهزة تسجّل الإعدادات كشاشة رئيسية احتياطية
    launchers.remove("com.android.tv.settings");
  }

  private void openItv() {
    try {
      startActivity(new Intent(this, MainActivity.class)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT));
    } catch (Exception ignored) {}
  }

  @Override protected boolean onKeyEvent(KeyEvent e) {
    if (e.getKeyCode() != KeyEvent.KEYCODE_HOME) return false;
    if (e.getAction() == KeyEvent.ACTION_UP) openItv();
    return true;
  }

  @Override public void onAccessibilityEvent(AccessibilityEvent e) {
    if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || e.getPackageName() == null) return;
    if (launchers.contains(e.getPackageName().toString())) openItv();
  }

  @Override public void onInterrupt() {}
}
