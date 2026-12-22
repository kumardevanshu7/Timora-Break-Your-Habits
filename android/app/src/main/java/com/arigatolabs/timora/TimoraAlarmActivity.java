package com.arigatolabs.timora;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import java.lang.ref.WeakReference;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Full-screen alarm takeover screen.
 * Audio & vibration are owned by the single FLAG_INSISTENT alarm notification so
 * sound never doubles up and stops instantaneously when Dismiss or Open Timora is tapped.
 */
public class TimoraAlarmActivity extends AppCompatActivity {
    private static WeakReference<TimoraAlarmActivity> activeRef;

    public static void finishIfActive() {
        TimoraAlarmActivity act = activeRef != null ? activeRef.get() : null;
        if (act != null && !act.isFinishing()) {
            act.runOnUiThread(act::finish);
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        activeRef = new WeakReference<>(this);

        // Wake & overlap directly on top of lockscreen / active screen
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON
        );

        setContentView(R.layout.activity_timora_alarm);

        TextView clockView = findViewById(R.id.alarmClockTime);
        SimpleDateFormat fmt = new SimpleDateFormat("hh:mm a", Locale.getDefault());
        clockView.setText(fmt.format(new Date()));

        boolean isTest = getIntent() != null && getIntent().getBooleanExtra(TimoraAlarmHelper.EXTRA_IS_TEST, false);
        TextView subtitle = findViewById(R.id.alarmSubtitle);
        if (isTest) {
            subtitle.setText("Your Timora Alarm overlay works! Every day at your chosen time this screen will remind you.");
        }

        Button openBtn = findViewById(R.id.btnOpenTimora);
        Button dismissBtn = findViewById(R.id.btnDismissAlarm);

        openBtn.setOnClickListener(v -> openMainApp());
        dismissBtn.setOnClickListener(v -> dismissAll());
    }

    private void openMainApp() {
        TimoraAlarmReceiver.cancelAutoSilence();
        TimoraAlarmHelper.dismissActiveNotification(this);

        Intent launch = new Intent(this, MainActivity.class);
        launch.setFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK |
            Intent.FLAG_ACTIVITY_CLEAR_TOP |
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        );

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardLocked()) {
                km.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() {
                    @Override
                    public void onDismissSucceeded() {
                        startActivity(launch);
                        finish();
                    }

                    @Override
                    public void onDismissCancelled() {
                        finish();
                    }

                    @Override
                    public void onDismissError() {
                        startActivity(launch);
                        finish();
                    }
                });
                return;
            }
        }

        startActivity(launch);
        finish();
    }

    private void dismissAll() {
        TimoraAlarmReceiver.cancelAutoSilence();
        TimoraAlarmHelper.dismissActiveNotification(this);
        finish();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        TextView clockView = findViewById(R.id.alarmClockTime);
        if (clockView != null) {
            SimpleDateFormat fmt = new SimpleDateFormat("hh:mm a", Locale.getDefault());
            clockView.setText(fmt.format(new Date()));
        }
    }

    @Override
    protected void onDestroy() {
        if (activeRef != null && activeRef.get() == this) {
            activeRef.clear();
        }
        super.onDestroy();
    }
}
