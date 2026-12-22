package com.arigatolabs.timora;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import java.util.Calendar;

public class TimoraAlarmHelper {
    public static final String PREFS_NAME = "timora_alarm_prefs";
    public static final String KEY_ENABLED = "enabled";
    public static final String KEY_HOUR = "hour";
    public static final String KEY_MINUTE = "minute";

    public static final String CHANNEL_ID = "timora-daily-alarm-v2";
    public static final int NOTIFICATION_ID = 7001;
    public static final int REQUEST_CODE_DAILY = 7101;
    public static final int REQUEST_CODE_TEST = 7102;
    public static final String ACTION_ALARM_FIRE = "com.arigatolabs.timora.ACTION_ALARM_FIRE";
    public static final String ACTION_ALARM_DISMISS = "com.arigatolabs.timora.ACTION_ALARM_DISMISS";
    public static final String EXTRA_IS_TEST = "is_test";

    public static void createAlarmChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
        if (existing != null) return;

        Uri soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (soundUri == null) {
            soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        }

        AudioAttributes audioAttrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();

        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            "Daily Habit Alarm",
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Alarm-style daily check-in reminder to protect your Timora streaks.");
        channel.enableVibration(true);
        channel.setVibrationPattern(new long[]{0, 450, 250, 450, 250, 450});
        channel.enableLights(true);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        channel.setBypassDnd(true);
        if (soundUri != null) {
            channel.setSound(soundUri, audioAttrs);
        }
        nm.createNotificationChannel(channel);
    }

    public static long computeNextTriggerMs(int hour, int minute) {
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, Math.max(0, Math.min(23, hour)));
        cal.set(Calendar.MINUTE, Math.max(0, Math.min(59, minute)));
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis() + 1500L) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }
        return cal.getTimeInMillis();
    }

    public static void scheduleDaily(Context context, int hour, int minute) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean(KEY_ENABLED, true)
            .putInt(KEY_HOUR, hour)
            .putInt(KEY_MINUTE, minute)
            .apply();

        long triggerAtMs = computeNextTriggerMs(hour, minute);
        scheduleAt(context, triggerAtMs, REQUEST_CODE_DAILY, false);
    }

    public static void scheduleTestInSeconds(Context context, int seconds) {
        int safeSec = Math.max(2, Math.min(60, seconds));
        long triggerAtMs = System.currentTimeMillis() + safeSec * 1000L;
        scheduleAt(context, triggerAtMs, REQUEST_CODE_TEST, true);
    }

    private static void scheduleAt(Context context, long triggerAtMs, int requestCode, boolean isTest) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        createAlarmChannel(context);

        Intent receiverIntent = new Intent(context, TimoraAlarmReceiver.class);
        receiverIntent.setAction(ACTION_ALARM_FIRE);
        receiverIntent.putExtra(EXTRA_IS_TEST, isTest);

        PendingIntent firePI = PendingIntent.getBroadcast(
            context,
            requestCode,
            receiverIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent showIntent = new Intent(context, MainActivity.class);
        showIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent showPI = PendingIntent.getActivity(
            context,
            requestCode + 50,
            showIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            // setAlarmClock bypasses Doze mode, fires at exact minute, and triggers alarm priority!
            AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAtMs, showPI);
            am.setAlarmClock(info, firePI);
        } catch (SecurityException se) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePI);
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, firePI);
                }
            } catch (Exception fallbackErr) {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, firePI);
            }
        } catch (Exception e) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePI);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, firePI);
            }
        }
    }

    public static void cancelDaily(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(KEY_ENABLED, false).apply();

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            Intent receiverIntent = new Intent(context, TimoraAlarmReceiver.class);
            receiverIntent.setAction(ACTION_ALARM_FIRE);
            PendingIntent firePI = PendingIntent.getBroadcast(
                context,
                REQUEST_CODE_DAILY,
                receiverIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            am.cancel(firePI);
        }
        dismissActiveNotification(context);
    }

    public static void dismissActiveNotification(Context context) {
        TimoraAlarmReceiver.cancelAutoSilence();
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.cancel(NOTIFICATION_ID);
        }
    }

    public static void rescheduleIfEnabled(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_ENABLED, false);
        if (!enabled) return;
        int hour = prefs.getInt(KEY_HOUR, 20);
        int minute = prefs.getInt(KEY_MINUTE, 30);
        scheduleDaily(context, hour, minute);
    }

    public static boolean canScheduleExact(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    public static boolean canUseFullScreenIntent(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return true;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm != null && nm.canUseFullScreenIntent();
    }
}
