package io.github.firetbs.vsoshai;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/** Локальные напоминания через AlarmManager. Список хранится, чтобы восстановить после перезагрузки. */
final class Reminders {
    private static final String PREFS = "reminders";

    static int replaceAll(Context ctx, String json) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        cancelAll(ctx, p.getString("list", "[]"));
        p.edit().putString("list", json).apply();
        return scheduleList(ctx, json);
    }

    static void restore(Context ctx) {
        scheduleList(ctx, ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("list", "[]"));
    }

    private static int scheduleList(Context ctx, String json) {
        int n = 0;
        long now = System.currentTimeMillis();
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                long at = o.getLong("at");
                if (at <= now) continue;
                scheduleOne(ctx, o.getInt("id"), o.optString("title"), o.optString("body"), at, o.optString("url"));
                n++;
            }
        } catch (Exception ignored) { }
        return n;
    }

    private static void cancelAll(Context ctx, String json) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) {
                am.cancel(pending(ctx, a.getJSONObject(i).getInt("id"), "", "", ""));
            }
        } catch (Exception ignored) { }
    }

    static void scheduleOne(Context ctx, int id, String title, String body, long at, String url) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(ctx, id, title, body, url));
    }

    private static PendingIntent pending(Context ctx, int id, String title, String body, String url) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        i.putExtra("id", id).putExtra("title", title).putExtra("body", body).putExtra("url", url);
        return PendingIntent.getBroadcast(ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
