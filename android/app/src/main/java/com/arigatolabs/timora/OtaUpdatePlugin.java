package com.arigatolabs.timora;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

@CapacitorPlugin(name = "OtaUpdate")
public class OtaUpdatePlugin extends Plugin {

    private OtaUpdateManager manager;

    @Override
    public void load() {
        super.load();
        manager = new OtaUpdateManager(getContext(), (type, payload) -> {
            JSObject event = new JSObject();
            event.put("type", type);
            try {
                if (payload != null) {
                    event.put("data", JSObject.fromJSONObject(payload));
                }
            } catch (Exception ignored) {}
            notifyListeners("otaEvent", event);
        });
    }

    @PluginMethod
    public void checkForUpdate(PluginCall call) {
        String githubRepo = call.getString("githubRepo", "");
        String liveSiteBaseUrl = call.getString("liveSiteBaseUrl", "");
        manager.checkForUpdate(githubRepo, liveSiteBaseUrl, new OtaUpdateManager.ResultCallback() {
            @Override
            public void onSuccess(JSONObject result) {
                try {
                    call.resolve(JSObject.fromJSONObject(result));
                } catch (Exception e) {
                    call.reject("Failed to serialize manifest: " + e.getMessage());
                }
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        JSObject infoObj = call.getObject("infoMap");
        String githubRepo = call.getString("githubRepo", "");
        String liveSiteBaseUrl = call.getString("liveSiteBaseUrl", "");
        JSONObject rawInfo = infoObj != null ? infoObj : new JSONObject();

        manager.downloadAndInstall(rawInfo, githubRepo, liveSiteBaseUrl, new OtaUpdateManager.ResultCallback() {
            @Override
            public void onSuccess(JSONObject result) {
                try {
                    call.resolve(JSObject.fromJSONObject(result));
                } catch (Exception e) {
                    call.resolve(new JSObject());
                }
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void consumeJustUpdated(PluginCall call) {
        JSONObject res = manager.consumeJustUpdated();
        if (res == null) {
            JSObject empty = new JSObject();
            empty.put("updated", false);
            call.resolve(empty);
            return;
        }
        try {
            JSObject out = JSObject.fromJSONObject(res);
            out.put("updated", true);
            call.resolve(out);
        } catch (Exception e) {
            JSObject empty = new JSObject();
            empty.put("updated", false);
            call.resolve(empty);
        }
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        boolean ok = manager.openInstallPermissionSettings();
        JSObject out = new JSObject();
        out.put("opened", ok);
        call.resolve(out);
    }

    @PluginMethod
    public void retryInstallPending(PluginCall call) {
        boolean started = manager.retryInstallPending();
        JSObject out = new JSObject();
        out.put("started", started);
        call.resolve(out);
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        manager.cancelDownload();
        JSObject out = new JSObject();
        out.put("cancelled", true);
        call.resolve(out);
    }

    @PluginMethod
    public void getAppVersion(PluginCall call) {
        JSObject out = new JSObject();
        out.put("versionCode", manager.getInstalledVersionCode());
        out.put("versionName", manager.getInstalledVersionName());
        call.resolve(out);
    }
}
