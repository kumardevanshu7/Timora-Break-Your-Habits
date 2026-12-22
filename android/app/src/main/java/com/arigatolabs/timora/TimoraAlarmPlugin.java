package com.arigatolabs.timora;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TimoraAlarm")
public class TimoraAlarmPlugin extends Plugin {

    @PluginMethod
    public void scheduleDaily(PluginCall call) {
        int hour = call.getInt("hour", 20);
        int minute = call.getInt("minute", 30);
        TimoraAlarmHelper.scheduleDaily(getContext(), hour, minute);

        JSObject out = new JSObject();
        out.put("scheduled", true);
        out.put("exactAllowed", TimoraAlarmHelper.canScheduleExact(getContext()));
        out.put("fullScreenAllowed", TimoraAlarmHelper.canUseFullScreenIntent(getContext()));
        call.resolve(out);
    }

    @PluginMethod
    public void cancelDaily(PluginCall call) {
        TimoraAlarmHelper.cancelDaily(getContext());
        JSObject out = new JSObject();
        out.put("cancelled", true);
        call.resolve(out);
    }

    @PluginMethod
    public void scheduleTest(PluginCall call) {
        int seconds = call.getInt("seconds", 5);
        TimoraAlarmHelper.scheduleTestInSeconds(getContext(), seconds);
        JSObject out = new JSObject();
        out.put("scheduled", true);
        out.put("seconds", seconds);
        out.put("exactAllowed", TimoraAlarmHelper.canScheduleExact(getContext()));
        out.put("fullScreenAllowed", TimoraAlarmHelper.canUseFullScreenIntent(getContext()));
        call.resolve(out);
    }

    @PluginMethod
    public void getAlarmStatus(PluginCall call) {
        JSObject out = new JSObject();
        out.put("exactAllowed", TimoraAlarmHelper.canScheduleExact(getContext()));
        out.put("fullScreenAllowed", TimoraAlarmHelper.canUseFullScreenIntent(getContext()));
        call.resolve(out);
    }

    @PluginMethod
    public void openFullScreenSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
                && !TimoraAlarmHelper.canUseFullScreenIntent(getContext())) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve(new JSObject().put("opened", true));
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !TimoraAlarmHelper.canScheduleExact(getContext())) {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve(new JSObject().put("opened", true));
                return;
            }
            Intent appIntent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            appIntent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            appIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(appIntent);
            call.resolve(new JSObject().put("opened", true));
        } catch (Exception e) {
            call.resolve(new JSObject().put("opened", false));
        }
    }
}
