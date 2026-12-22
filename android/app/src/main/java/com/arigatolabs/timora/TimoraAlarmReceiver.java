package com.arigatolabs.timora;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

public class TimoraAlarmReceiver extends BroadcastReceiver {
    private static final Handler AUTO_SILENCE_HANDLER = new Handler(Looper.getMainLooper());
    private static Runnable pendingAutoSilence;

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent != null ? intent.getAction() : "";

        if (TimoraAlarmHelper.ACTION_ALARM_DISMISS.equals(action)) {
            cancelAutoSilence();
            TimoraAlarmHelper.dismissActiveNotification(context);
            TimoraAlarmActivity.finishIfActive();
            return;
        }

        boolean isTest = intent != null && intent.getBooleanExtra(TimoraAlarmHelper.EXTRA_IS_TEST, false);

        // Clean CPU wake lock so scheduling + notification + full-screen launch never gets throttled
        PowerManager.WakeLock wakeLock = null;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(
                    PowerManager.PARTIAL_WAKE_LOCK,
                    "timora:daily_alarm_wl"
                );
                wakeLock.acquire(10_000L);
            }
        } catch (Exception ignored) {
            // Wake lock optional fallback
        }

        try {
            // Re-schedule tomorrow's exact alarm before firing UI
            if (!isTest) {
                TimoraAlarmHelper.rescheduleIfEnabled(context);
            }

            TimoraAlarmHelper.createAlarmChannel(context);

            // Full-screen alarm overlay Activity intent
            Intent alarmActivityIntent = new Intent(context, TimoraAlarmActivity.class);
            alarmActivityIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            );
            alarmActivityIntent.putExtra(TimoraAlarmHelper.EXTRA_IS_TEST, isTest);

            PendingIntent fullScreenPI = PendingIntent.getActivity(
                context,
                7201,
                alarmActivityIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // Open Timora directly action
            Intent openAppIntent = new Intent(context, MainActivity.class);
            openAppIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            );
            PendingIntent openAppPI = PendingIntent.getActivity(
                context,
                7202,
                openAppIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            // Dismiss action
            Intent dismissIntent = new Intent(context, TimoraAlarmReceiver.class);
            dismissIntent.setAction(TimoraAlarmHelper.ACTION_ALARM_DISMISS);
            PendingIntent dismissPI = PendingIntent.getBroadcast(
                context,
                7203,
                dismissIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Notification notification = new NotificationCompat.Builder(context, TimoraAlarmHelper.CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_timora)
                .setContentTitle(isTest ? "Timora Test Alarm" : "Time to protect your streak!")
                .setContentText("Tap to open Timora and check your live 24h timers.")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(false)
                .setOngoing(true)
                .setOnlyAlertOnce(false)
                .setFullScreenIntent(fullScreenPI, true)
                .setContentIntent(fullScreenPI)
                .addAction(0, "Open Timora", openAppPI)
                .addAction(0, "Dismiss", dismissPI)
                .setVibrate(new long[]{0, 450, 250, 450, 250, 450})
                .build();

            // Single clean looping alarm audio owner (prevents double-overlapping sound with Activity)
            notification.flags |= Notification.FLAG_INSISTENT;

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(TimoraAlarmHelper.NOTIFICATION_ID, notification);
            }

            // Safety auto-stop after 45s so the alarm never rings forever if user is away
            scheduleAutoSilence(context.getApplicationContext(), 45_000L);

            // Attempt direct overlay launch for unlocked/active screens where allowed
            try {
                context.startActivity(alarmActivityIntent);
            } catch (Exception ignored) {
                // Full-screen intent notification above handles locked/restricted screens
            }
        } finally {
            if (wakeLock != null && wakeLock.isHeld()) {
                try {
                    wakeLock.release();
                } catch (Exception ignored) {}
            }
        }
    }

    private static void scheduleAutoSilence(Context appContext, long delayMs) {
        cancelAutoSilence();
        pendingAutoSilence = () -> TimoraAlarmHelper.dismissActiveNotification(appContext);
        AUTO_SILENCE_HANDLER.postDelayed(pendingAutoSilence, delayMs);
    }

    public static void cancelAutoSilence() {
        if (pendingAutoSilence != null) {
            AUTO_SILENCE_HANDLER.removeCallbacks(pendingAutoSilence);
            pendingAutoSilence = null;
        }
    }
}
