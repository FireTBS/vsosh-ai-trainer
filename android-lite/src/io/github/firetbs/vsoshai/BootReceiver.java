package io.github.firetbs.vsoshai;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** После перезагрузки телефона заново ставит сохранённые напоминания. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent in) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(in.getAction())) Reminders.restore(ctx);
    }
}
