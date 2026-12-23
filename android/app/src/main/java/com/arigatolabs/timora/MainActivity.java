package com.arigatolabs.timora;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(OtaUpdatePlugin.class);
        registerPlugin(TimoraAlarmPlugin.class);
        registerPlugin(TimoraBiometricPlugin.class);
        registerPlugin(TimoraSharePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
