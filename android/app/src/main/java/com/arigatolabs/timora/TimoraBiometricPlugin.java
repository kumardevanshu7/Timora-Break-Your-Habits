package com.arigatolabs.timora;

import android.content.Context;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.view.WindowManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Lightweight offline native BiometricPrompt bridge (API 28+, zero external Gradle deps).
 * Guards against stacked/looping prompts with a class-level `promptInFlight` atomic flag,
 * and manages `FLAG_SECURE` so Android Recents hides private habits when App Lock is enabled.
 */
@CapacitorPlugin(name = "TimoraBiometric")
public class TimoraBiometricPlugin extends Plugin {
    public static final String SECURITY_PREFS = "timora_security_prefs";
    public static final String KEY_SCREEN_SECURE = "screen_secure";

    private final AtomicBoolean promptInFlight = new AtomicBoolean(false);
    private CancellationSignal activeSignal = null;

    @PluginMethod
    public void setScreenSecure(PluginCall call) {
        boolean secure = Boolean.TRUE.equals(call.getBoolean("secure", false));
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(SECURITY_PREFS, Context.MODE_PRIVATE);
            prefs.edit().putBoolean(KEY_SCREEN_SECURE, secure).apply();
            if (getActivity() != null) {
                getActivity().runOnUiThread(() -> {
                    if (secure) {
                        getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    } else {
                        getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    }
                });
            }
            JSObject out = new JSObject();
            out.put("secure", secure);
            call.resolve(out);
        } catch (Exception e) {
            JSObject out = new JSObject();
            out.put("secure", false);
            call.resolve(out);
        }
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject out = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
            out.put("available", false);
            out.put("reason", "Requires Android 9 or newer for biometric unlock");
            call.resolve(out);
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                BiometricManager bm = getContext().getSystemService(BiometricManager.class);
                if (bm == null) {
                    out.put("available", false);
                    out.put("reason", "Biometric service unavailable");
                    call.resolve(out);
                    return;
                }
                int res = bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK);
                boolean ok = (res == BiometricManager.BIOMETRIC_SUCCESS);
                out.put("available", ok);
                if (!ok) {
                    if (res == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) {
                        out.put("reason", "No fingerprint or face enrolled in Android Settings");
                    } else if (res == BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE) {
                        out.put("reason", "No biometric sensor found on this device");
                    } else {
                        out.put("reason", "Biometric sensor currently unavailable");
                    }
                }
                call.resolve(out);
            } else {
                out.put("available", true);
                call.resolve(out);
            }
        } catch (Exception e) {
            out.put("available", false);
            out.put("reason", "Biometric check failed");
            call.resolve(out);
        }
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P || getActivity() == null) {
            JSObject out = new JSObject();
            out.put("success", false);
            out.put("error", "Biometric unlock requires Android 9+");
            call.resolve(out);
            return;
        }

        // Prevent concurrent/stacked BiometricPrompt sheets that caused glitch loops
        if (!promptInFlight.compareAndSet(false, true)) {
            JSObject busy = new JSObject();
            busy.put("success", false);
            busy.put("error", "BUSY");
            call.resolve(busy);
            return;
        }

        String title = call.getString("title", "Unlock Timora");
        String subtitle = call.getString("subtitle", "Verify your identity");

        getActivity().runOnUiThread(() -> {
            final AtomicBoolean settled = new AtomicBoolean(false);
            try {
                CancellationSignal signal = new CancellationSignal();
                activeSignal = signal;
                BiometricPrompt prompt = new BiometricPrompt.Builder(getActivity())
                    .setTitle(title)
                    .setSubtitle(subtitle)
                    .setNegativeButton(
                        "Use PIN",
                        ContextCompat.getMainExecutor(getActivity()),
                        (dialog, which) -> {
                            if (settled.compareAndSet(false, true)) {
                                activeSignal = null;
                                promptInFlight.set(false);
                                JSObject res = new JSObject();
                                res.put("success", false);
                                res.put("error", "Use your 4-digit PIN");
                                call.resolve(res);
                            }
                        }
                    )
                    .build();

                prompt.authenticate(
                    signal,
                    ContextCompat.getMainExecutor(getActivity()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            super.onAuthenticationSucceeded(result);
                            if (settled.compareAndSet(false, true)) {
                                activeSignal = null;
                                promptInFlight.set(false);
                                JSObject res = new JSObject();
                                res.put("success", true);
                                call.resolve(res);
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, CharSequence errString) {
                            super.onAuthenticationError(errorCode, errString);
                            if (settled.compareAndSet(false, true)) {
                                activeSignal = null;
                                promptInFlight.set(false);
                                JSObject res = new JSObject();
                                res.put("success", false);
                                res.put("error", errString != null ? errString.toString() : "Cancelled");
                                call.resolve(res);
                            }
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            super.onAuthenticationFailed();
                            // Let user retry inside system biometric dialog
                        }
                    }
                );
            } catch (Exception e) {
                if (settled.compareAndSet(false, true)) {
                    activeSignal = null;
                    promptInFlight.set(false);
                    JSObject res = new JSObject();
                    res.put("success", false);
                    res.put("error", "Biometric prompt unavailable");
                    call.resolve(res);
                }
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        try {
            if (activeSignal != null) activeSignal.cancel();
        } catch (Exception ignored) {}
        activeSignal = null;
        promptInFlight.set(false);
        super.handleOnDestroy();
    }
}
