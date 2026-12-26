package com.arigatolabs.timora;

import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Minimal native external-link opener (zero external Gradle deps).
 * Strictly allows `https:` and `mailto:` schemes so legal links open in the
 * system browser / mail app instead of trapping users inside the WebView.
 */
@CapacitorPlugin(name = "TimoraLinks")
public class TimoraLinksPlugin extends Plugin {
    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String rawUrl = call.getString("url", "");
        JSObject out = new JSObject();
        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            out.put("opened", false);
            call.resolve(out);
            return;
        }
        String trimmed = rawUrl.trim();
        Uri uri;
        try {
            uri = Uri.parse(trimmed);
        } catch (Exception e) {
            out.put("opened", false);
            call.resolve(out);
            return;
        }

        String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
        if (!"https".equals(scheme) && !"mailto".equals(scheme)) {
            out.put("opened", false);
            call.resolve(out);
            return;
        }

        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            out.put("opened", true);
        } catch (Exception e) {
            out.put("opened", false);
        }
        call.resolve(out);
    }
}
