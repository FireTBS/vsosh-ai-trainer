package io.github.firetbs.vsoshai;

import android.Manifest;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Мост для JS: window.VsoshAndroid (см. src/lib/native.ts). */
public class Bridge {
    private final MainActivity activity;

    Bridge(MainActivity a) { activity = a; }

    @JavascriptInterface
    public boolean notificationsAllowed() { return activity.notificationsAllowed(); }

    /** Запрашивает разрешение; ответ придёт в window.__vsoshPerm(bool). */
    @JavascriptInterface
    public void requestNotifications() {
        activity.runOnUiThread(new Runnable() { @Override public void run() {
            if (activity.notificationsAllowed()) {
                activity.web.evaluateJavascript("window.__vsoshPerm && window.__vsoshPerm(true)", null);
            } else {
                activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, MainActivity.PERM_REQUEST);
            }
        }});
    }

    /** Заменяет все запланированные напоминания. json: [{id,title,body,at(мс),url}] */
    @JavascriptInterface
    public int schedule(String json) {
        return Reminders.replaceAll(activity, json);
    }

    @JavascriptInterface
    public void test() {
        Reminders.scheduleOne(activity, 9999, "Проверка напоминаний", "Если ты это видишь, уведомления работают.",
                System.currentTimeMillis() + 5000, "");
    }

    /** Сохраняет файл в «Загрузки». Возвращает пустую строку при успехе или текст ошибки. */
    @JavascriptInterface
    public String saveFile(String name, String text, String mime) {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                v.put(MediaStore.Downloads.MIME_TYPE, mime.split(";")[0]);
                Uri uri = activity.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) return "не удалось создать файл";
                try (OutputStream os = activity.getContentResolver().openOutputStream(uri)) { os.write(bytes); }
            } else {
                if (activity.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != 0) {
                    activity.runOnUiThread(new Runnable() { @Override public void run() {
                        activity.requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 3);
                    }});
                    return "разреши доступ к файлам и нажми ещё раз";
                }
                File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                dir.mkdirs();
                try (FileOutputStream os = new FileOutputStream(new File(dir, name))) { os.write(bytes); }
            }
            return "";
        } catch (Exception e) {
            return String.valueOf(e.getMessage());
        }
    }

    static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
}
