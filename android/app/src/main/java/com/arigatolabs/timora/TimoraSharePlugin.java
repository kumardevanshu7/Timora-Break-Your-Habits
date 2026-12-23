package com.arigatolabs.timora;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Native Android Story Card Saver & Sharer (zero extra Gradle deps):
 * - savePngToGallery: writes directly to Pictures/Timora via MediaStore so Gallery & Instagram see it instantly
 * - sharePng: shares PNG via FileProvider + ACTION_SEND chooser so Instagram/WhatsApp get real image preview
 * - openGalleryImage: opens the saved image URI in the user's Gallery/Photos viewer
 */
@CapacitorPlugin(name = "TimoraShare")
public class TimoraSharePlugin extends Plugin {

    private byte[] decodeBase64Png(String raw) {
        if (raw == null || raw.isEmpty()) return new byte[0];
        String clean = raw;
        int comma = clean.indexOf(',');
        if (comma >= 0) {
            clean = clean.substring(comma + 1);
        }
        return Base64.decode(clean, Base64.DEFAULT);
    }

    private String sanitizeFileName(String name) {
        String safe = (name == null || name.trim().isEmpty())
            ? ("timora-story-" + System.currentTimeMillis() + ".png")
            : name.trim().replaceAll("[^a-zA-Z0-9._-]", "_");
        if (!safe.toLowerCase().endsWith(".png")) {
            safe = safe + ".png";
        }
        return safe;
    }

    @PluginMethod
    public void savePngToGallery(PluginCall call) {
        String base64 = call.getString("base64", "");
        String fileName = sanitizeFileName(call.getString("fileName", ""));

        byte[] bytes;
        try {
            bytes = decodeBase64Png(base64);
        } catch (Exception e) {
            call.resolve(new JSObject().put("saved", false).put("error", "Invalid image data"));
            return;
        }
        if (bytes.length < 100) {
            call.resolve(new JSObject().put("saved", false).put("error", "Image data was empty"));
            return;
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, fileName);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Timora");
                values.put(MediaStore.Images.Media.IS_PENDING, 1);

                Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.resolve(new JSObject().put("saved", false).put("error", "Could not create gallery entry"));
                    return;
                }
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) throw new Exception("No output stream");
                    out.write(bytes);
                    out.flush();
                }
                ContentValues done = new ContentValues();
                done.put(MediaStore.Images.Media.IS_PENDING, 0);
                resolver.update(uri, done, null, null);

                JSObject res = new JSObject();
                res.put("saved", true);
                res.put("uri", uri.toString());
                res.put("location", "Pictures/Timora/" + fileName);
                call.resolve(res);
                return;
            }

            // Android 9 and older fallback
            File picturesDir = new File(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
                "Timora"
            );
            if (!picturesDir.exists() && !picturesDir.mkdirs()) {
                throw new Exception("Could not create Pictures/Timora folder");
            }
            File outFile = new File(picturesDir, fileName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }
            MediaScannerConnection.scanFile(
                getContext(),
                new String[]{outFile.getAbsolutePath()},
                new String[]{"image/png"},
                null
            );
            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                outFile
            );
            JSObject res = new JSObject();
            res.put("saved", true);
            res.put("uri", uri.toString());
            res.put("location", "Pictures/Timora/" + fileName);
            call.resolve(res);
        } catch (Exception e) {
            call.resolve(
                new JSObject()
                    .put("saved", false)
                    .put("error", e.getMessage() != null ? e.getMessage() : "Could not save to gallery")
            );
        }
    }

    @PluginMethod
    public void sharePng(PluginCall call) {
        String base64 = call.getString("base64", "");
        String fileName = sanitizeFileName(call.getString("fileName", ""));
        String text = call.getString("text", "My Timora milestone");

        byte[] bytes;
        try {
            bytes = decodeBase64Png(base64);
        } catch (Exception e) {
            call.resolve(new JSObject().put("shared", false).put("error", "Invalid image data"));
            return;
        }
        if (bytes.length < 100) {
            call.resolve(new JSObject().put("shared", false).put("error", "Image data was empty"));
            return;
        }

        try {
            File dir = new File(getContext().getCacheDir(), "shared");
            if (!dir.exists() && !dir.mkdirs()) {
                throw new Exception("Could not create share folder");
            }
            // Clear older temp story PNGs cleanly
            File[] old = dir.listFiles();
            if (old != null) {
                for (File f : old) {
                    if (f.isFile() && System.currentTimeMillis() - f.lastModified() > 3600_000L) {
                        //noinspection ResultOfMethodCallIgnored
                        f.delete();
                    }
                }
            }
            File pngFile = new File(dir, fileName);
            try (FileOutputStream fos = new FileOutputStream(pngFile)) {
                fos.write(bytes);
                fos.flush();
            }

            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                pngFile
            );

            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType("image/png");
            sendIntent.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && !text.isEmpty()) {
                sendIntent.putExtra(Intent.EXTRA_TEXT, text);
            }
            sendIntent.setClipData(ClipData.newRawUri("Timora Story", uri));
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(sendIntent, "Share Milestone Story");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getContext().startActivity(chooser);

            call.resolve(new JSObject().put("shared", true).put("uri", uri.toString()));
        } catch (Exception e) {
            call.resolve(
                new JSObject()
                    .put("shared", false)
                    .put("error", e.getMessage() != null ? e.getMessage() : "Could not open share sheet")
            );
        }
    }

    @PluginMethod
    public void openGalleryImage(PluginCall call) {
        String uriStr = call.getString("uri", "");
        if (uriStr == null || uriStr.isEmpty()) {
            call.resolve(new JSObject().put("opened", false));
            return;
        }
        try {
            Intent view = new Intent(Intent.ACTION_VIEW);
            view.setDataAndType(Uri.parse(uriStr), "image/png");
            view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            view.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(view);
            call.resolve(new JSObject().put("opened", true));
        } catch (Exception e) {
            call.resolve(new JSObject().put("opened", false));
        }
    }
}
