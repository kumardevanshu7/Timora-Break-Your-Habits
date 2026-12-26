package com.arigatolabs.timora;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        SharedPreferences secPrefs = getSharedPreferences(
            TimoraBiometricPlugin.SECURITY_PREFS,
            Context.MODE_PRIVATE
        );
        if (secPrefs.getBoolean(TimoraBiometricPlugin.KEY_SCREEN_SECURE, false)) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
        registerPlugin(OtaUpdatePlugin.class);
        registerPlugin(TimoraAlarmPlugin.class);
        registerPlugin(TimoraBiometricPlugin.class);
        registerPlugin(TimoraSharePlugin.class);
        registerPlugin(TimoraLinksPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
