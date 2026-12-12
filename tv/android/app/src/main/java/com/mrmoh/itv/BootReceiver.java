package com.mrmoh.itv;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** يفتح Itv بعد تشغيل الجهاز، فقط إذا المستخدم فعّل الخيار من الإعدادات. */
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    if (!c.getSharedPreferences("itv", Context.MODE_PRIVATE).getBoolean("bootOpen", false)) return;
    try { c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) {}
  }
}
