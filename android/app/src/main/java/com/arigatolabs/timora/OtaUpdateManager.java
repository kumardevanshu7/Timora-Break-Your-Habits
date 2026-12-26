package com.arigatolabs.timora;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Native Android Over-The-Air (OTA) APK Update Engine for Timora.
 * - Multi-mirror manifest checks with cache-busting & HTML error rejection.
 * - Streaming APK downloads (16KB buffer, 80ms throttled progress events).
 * - Strict size (>=1MB), packageName, and versionCode archive verification.
 * - Android 8+ unknown-source install permission flow & FileProvider launch.
 * - One-time "Just Updated!" launch detection persisted in SharedPreferences.
 */
public class OtaUpdateManager {

    public interface EventListener {
        void onEvent(String type, JSONObject payload);
    }

    public interface ResultCallback {
        void onSuccess(JSONObject result);
        void onError(String message);
    }

    private static final String PREFS_NAME = "timora_ota_prefs";
    private static final String KEY_LAST_VERSION_CODE = "last_launched_version_code";
    private static final String APK_FILENAME = "Timora.apk";
    private static final int CONNECT_TIMEOUT_MS = 7000;
    private static final int READ_TIMEOUT_MS = 10000;
    private static final int DOWNLOAD_READ_TIMEOUT_MS = 25000;
    private static final long MIN_APK_BYTES = 1_000_000L;
    private static final long PROGRESS_THROTTLE_MS = 80L;
    private static final int BUFFER_SIZE = 16 * 1024;

    private final Context context;
    private final EventListener listener;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private volatile File pendingApkFile = null;
    private volatile boolean cancelRequested = false;

    private static final Set<String> ALLOWED_HOSTS = new HashSet<>(Arrays.asList(
            "github.com",
            "raw.githubusercontent.com",
            "cdn.jsdelivr.net",
            "api.github.com"
    ));

    public void cancelDownload() {
        cancelRequested = true;
    }

    private boolean isAllowedHttpsUrl(String rawUrl, String liveSiteBaseUrl) {
        if (rawUrl == null || rawUrl.trim().isEmpty()) return false;
        try {
            URL u = new URL(rawUrl.trim());
            if (!"https".equalsIgnoreCase(u.getProtocol())) return false;
            String host = u.getHost().toLowerCase(Locale.ROOT);
            if (ALLOWED_HOSTS.contains(host)) return true;
            if (liveSiteBaseUrl != null && !liveSiteBaseUrl.trim().isEmpty()) {
                URL live = new URL(liveSiteBaseUrl.trim());
                if ("https".equalsIgnoreCase(live.getProtocol())
                        && host.equals(live.getHost().toLowerCase(Locale.ROOT))) {
                    return true;
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private String computeFileSha256(File file) {
        try (InputStream fis = new BufferedInputStream(new FileInputStream(file))) {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buf = new byte[BUFFER_SIZE];
            int n;
            while ((n = fis.read(buf)) != -1) {
                digest.update(buf, 0, n);
            }
            byte[] hash = digest.digest();
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format(Locale.ROOT, "%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            return null;
        }
    }

    private boolean hasMatchingSigningCertificate(PackageInfo archive) {
        try {
            PackageManager pm = context.getPackageManager();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo installed = pm.getPackageInfo(
                        context.getPackageName(),
                        PackageManager.GET_SIGNING_CERTIFICATES
                );
                if (installed.signingInfo == null || archive.signingInfo == null) return false;
                android.content.pm.Signature[] instSigs = installed.signingInfo.hasMultipleSigners()
                        ? installed.signingInfo.getApkContentsSigners()
                        : installed.signingInfo.getSigningCertificateHistory();
                android.content.pm.Signature[] archSigs = archive.signingInfo.hasMultipleSigners()
                        ? archive.signingInfo.getApkContentsSigners()
                        : archive.signingInfo.getSigningCertificateHistory();
                if (instSigs == null || archSigs == null || instSigs.length == 0 || archSigs.length == 0) return false;
                Set<String> instHashes = new HashSet<>();
                for (android.content.pm.Signature s : instSigs) {
                    instHashes.add(bytesToSha256(s.toByteArray()));
                }
                for (android.content.pm.Signature s : archSigs) {
                    if (instHashes.contains(bytesToSha256(s.toByteArray()))) {
                        return true;
                    }
                }
                return false;
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private String bytesToSha256(byte[] input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hash = digest.digest(input);
        StringBuilder hex = new StringBuilder(hash.length * 2);
        for (byte b : hash) {
            hex.append(String.format(Locale.ROOT, "%02x", b));
        }
        return hex.toString();
    }

    public OtaUpdateManager(Context context, EventListener listener) {
        this.context = context.getApplicationContext();
        this.listener = listener;
    }

    public long getInstalledVersionCode() {
        try {
            PackageInfo info = getSelfPackageInfo();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                return info.getLongVersionCode();
            } else {
                //noinspection deprecation
                return info.versionCode;
            }
        } catch (Exception e) {
            return 0L;
        }
    }

    public String getInstalledVersionName() {
        try {
            PackageInfo info = getSelfPackageInfo();
            return info.versionName != null ? info.versionName : "1.0.0";
        } catch (Exception e) {
            return "1.0.0";
        }
    }

    private PackageInfo getSelfPackageInfo() throws PackageManager.NameNotFoundException {
        PackageManager pm = context.getPackageManager();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return pm.getPackageInfo(context.getPackageName(), PackageManager.PackageInfoFlags.of(0));
        } else {
            //noinspection deprecation
            return pm.getPackageInfo(context.getPackageName(), 0);
        }
    }

    public JSONObject consumeJustUpdated() {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            long currentCode = getInstalledVersionCode();
            String currentName = getInstalledVersionName();

            if (!prefs.contains(KEY_LAST_VERSION_CODE)) {
                prefs.edit().putLong(KEY_LAST_VERSION_CODE, currentCode).apply();
                return null;
            }

            long lastCode = prefs.getLong(KEY_LAST_VERSION_CODE, currentCode);
            if (currentCode > lastCode) {
                prefs.edit().putLong(KEY_LAST_VERSION_CODE, currentCode).apply();
                JSONObject res = new JSONObject();
                res.put("previousVersionCode", lastCode);
                res.put("versionCode", currentCode);
                res.put("versionName", currentName);
                return res;
            } else if (currentCode < lastCode) {
                // Sync downward in case of manual reinstall/downgrade during testing
                prefs.edit().putLong(KEY_LAST_VERSION_CODE, currentCode).apply();
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    private static class MirrorEntry {
        final String name;
        final String url;
        final String acceptHeader;

        MirrorEntry(String name, String url, String acceptHeader) {
            this.name = name;
            this.url = url;
            this.acceptHeader = acceptHeader;
        }
    }

    private List<MirrorEntry> buildManifestMirrors(String githubRepo, String liveSiteBaseUrl) {
        String cb = String.valueOf(System.currentTimeMillis());
        String cleanBase = liveSiteBaseUrl != null ? liveSiteBaseUrl.trim().replaceAll("/+$", "") : "";
        String cleanRepo = githubRepo != null ? githubRepo.trim().replaceAll("^/+|/+$", "") : "";

        List<MirrorEntry> list = new ArrayList<>();
        if (!cleanBase.isEmpty()) {
            list.add(new MirrorEntry("Live Site", cleanBase + "/apk/version.json?cb=" + cb, "application/json"));
        }
        if (!cleanRepo.isEmpty()) {
            list.add(new MirrorEntry(
                    "GitHub Raw",
                    "https://raw.githubusercontent.com/" + cleanRepo + "/main/public/apk/version.json?cb=" + cb,
                    "application/json"
            ));
            list.add(new MirrorEntry(
                    "jsDelivr CDN",
                    "https://cdn.jsdelivr.net/gh/" + cleanRepo + "@main/public/apk/version.json?cb=" + cb,
                    "application/json"
            ));
            list.add(new MirrorEntry(
                    "GitHub API",
                    "https://api.github.com/repos/" + cleanRepo + "/contents/public/apk/version.json?ref=main&cb=" + cb,
                    "application/vnd.github.raw+json"
            ));
            list.add(new MirrorEntry(
                    "GitHub Raw (apk/)",
                    "https://raw.githubusercontent.com/" + cleanRepo + "/main/apk/version.json?cb=" + cb,
                    "application/json"
            ));
        }
        return list;
    }

    private List<MirrorEntry> buildApkMirrors(String manifestApkUrl, String githubRepo, String liveSiteBaseUrl) {
        String cb = String.valueOf(System.currentTimeMillis());
        String cleanBase = liveSiteBaseUrl != null ? liveSiteBaseUrl.trim().replaceAll("/+$", "") : "";
        String cleanRepo = githubRepo != null ? githubRepo.trim().replaceAll("^/+|/+$", "") : "";

        List<MirrorEntry> list = new ArrayList<>();
        if (!cleanBase.isEmpty() && isAllowedHttpsUrl(cleanBase + "/apk/" + APK_FILENAME, cleanBase)) {
            list.add(new MirrorEntry("Live Site", cleanBase + "/apk/" + APK_FILENAME + "?cb=" + cb, "*/*"));
        }
        if (manifestApkUrl != null && isAllowedHttpsUrl(manifestApkUrl, cleanBase)) {
            String sep = manifestApkUrl.contains("?") ? "&" : "?";
            list.add(new MirrorEntry("Manifest URL", manifestApkUrl.trim() + sep + "cb=" + cb, "*/*"));
        }
        if (!cleanRepo.isEmpty()) {
            list.add(new MirrorEntry(
                    "GitHub Raw",
                    "https://raw.githubusercontent.com/" + cleanRepo + "/main/public/apk/" + APK_FILENAME + "?cb=" + cb,
                    "*/*"
            ));
            list.add(new MirrorEntry(
                    "jsDelivr CDN",
                    "https://cdn.jsdelivr.net/gh/" + cleanRepo + "@main/public/apk/" + APK_FILENAME + "?cb=" + cb,
                    "*/*"
            ));
            list.add(new MirrorEntry(
                    "GitHub Raw (apk/)",
                    "https://raw.githubusercontent.com/" + cleanRepo + "/main/apk/" + APK_FILENAME + "?cb=" + cb,
                    "*/*"
            ));
        }
        return list;
    }

    public void checkForUpdate(String githubRepo, String liveSiteBaseUrl, ResultCallback callback) {
        cancelRequested = false;
        executor.execute(() -> {
            long installedCode = getInstalledVersionCode();
            String installedName = getInstalledVersionName();
            List<MirrorEntry> mirrors = buildManifestMirrors(githubRepo, liveSiteBaseUrl);

            JSONObject bestInfo = null;
            String lastError = "Updates are unavailable right now. Please try again later.";

            for (MirrorEntry mirror : mirrors) {
                if (cancelRequested) {
                    mainHandler.post(() -> callback.onError("Download cancelled."));
                    return;
                }
                HttpURLConnection conn = null;
                try {
                    URL url = new URL(mirror.url);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("GET");
                    conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
                    conn.setReadTimeout(READ_TIMEOUT_MS);
                    conn.setUseCaches(false);
                    conn.setInstanceFollowRedirects(true);
                    conn.setRequestProperty("Cache-Control", "no-cache, no-store, must-revalidate");
                    conn.setRequestProperty("Pragma", "no-cache");
                    conn.setRequestProperty("Accept", mirror.acceptHeader);
                    conn.setRequestProperty("User-Agent", "Timora-Android-OTA/" + installedName);

                    int code = conn.getResponseCode();
                    String contentType = conn.getContentType();
                    if (code < 200 || code >= 300) {
                        lastError = "Could not reach updates right now. Please try again in a moment.";
                        continue;
                    }
                    if (contentType != null && contentType.toLowerCase().contains("text/html")) {
                        lastError = "Could not load update details right now. Please try again later.";
                        continue;
                    }

                    String body = readStreamAsUtf8(conn.getInputStream());
                    String trimmed = body.trim();
                    if (trimmed.isEmpty() || trimmed.startsWith("<")) {
                        lastError = "Could not load update details right now. Please try again later.";
                        continue;
                    }

                    JSONObject json = new JSONObject(trimmed);
                    long remoteCode = json.optLong("versionCode", 0L);
                    if (remoteCode <= 0L) {
                        lastError = "Update details look incomplete right now. Please try again shortly.";
                        continue;
                    }

                    JSONObject normalized = normalizeManifest(json, installedCode, installedName, mirror.name);
                    if (remoteCode > installedCode) {
                        // Early stop immediately when an update is confirmed!
                        final JSONObject found = normalized;
                        mainHandler.post(() -> callback.onSuccess(found));
                        return;
                    }

                    if (bestInfo == null || remoteCode > bestInfo.optLong("versionCode", 0L)) {
                        bestInfo = normalized;
                    }
                } catch (Exception e) {
                    lastError = "Please check your internet connection and try again.";
                } finally {
                    if (conn != null) conn.disconnect();
                }
            }

            if (bestInfo != null) {
                final JSONObject result = bestInfo;
                mainHandler.post(() -> callback.onSuccess(result));
            } else {
                final String errMsg = lastError;
                mainHandler.post(() -> callback.onError(errMsg));
            }
        });
    }

    private JSONObject normalizeManifest(
            JSONObject manifest,
            long installedCode,
            String installedName,
            String mirrorName
    ) throws Exception {
        long remoteCode = manifest.optLong("versionCode", 0L);
        String remoteName = manifest.optString("versionName", "1.0.0");
        String rawApkUrl = manifest.optString("apkUrl", "");
        String apkUrl = isAllowedHttpsUrl(rawApkUrl, "") ? rawApkUrl : "";
        String sha256 = manifest.optString("sha256", "").trim().toLowerCase(Locale.ROOT);
        if (!sha256.matches("^[a-f0-9]{64}$")) sha256 = "";
        String notes = manifest.optString("notes", "");
        String updatedAt = manifest.optString("updatedAt", "");

        List<JSONObject> filtered = new ArrayList<>();
        JSONArray rawReleases = manifest.optJSONArray("releases");
        if (rawReleases != null) {
            for (int i = 0; i < rawReleases.length(); i++) {
                JSONObject r = rawReleases.optJSONObject(i);
                if (r == null) continue;
                long rc = r.optLong("versionCode", 0L);
                if (rc > installedCode && rc <= remoteCode) {
                    filtered.add(r);
                }
            }
        }

        Collections.sort(filtered, Comparator.comparingLong((JSONObject o) -> o.optLong("versionCode", 0L)).reversed());

        JSONArray releasesOut = new JSONArray();
        for (JSONObject r : filtered) {
            releasesOut.put(r);
        }

        // Fallback bullet list from notes if releases[] empty
        if (releasesOut.length() == 0 && remoteCode > installedCode && !notes.trim().isEmpty()) {
            JSONObject fallback = new JSONObject();
            fallback.put("versionCode", remoteCode);
            fallback.put("versionName", remoteName);
            fallback.put("updatedAt", updatedAt);
            JSONArray pts = new JSONArray();
            String[] parts = notes.split("[\\r\\n•;]+");
            for (String p : parts) {
                String s = p.trim();
                if (!s.isEmpty()) pts.put(s);
            }
            if (pts.length() == 0) pts.put(notes.trim());
            fallback.put("points", pts);
            releasesOut.put(fallback);
        }

        JSONObject out = new JSONObject();
        out.put("installedVersionCode", installedCode);
        out.put("installedVersionName", installedName);
        out.put("versionCode", remoteCode);
        out.put("versionName", remoteName);
        out.put("apkUrl", apkUrl);
        if (!sha256.isEmpty()) {
            out.put("sha256", sha256);
        }
        out.put("notes", notes);
        out.put("updatedAt", updatedAt);
        out.put("mirror", mirrorName);
        out.put("hasUpdate", remoteCode > installedCode);
        out.put("releases", releasesOut);
        return out;
    }

    public void downloadAndInstall(JSONObject infoMap, String githubRepo, String liveSiteBaseUrl, ResultCallback callback) {
        cancelRequested = false;
        executor.execute(() -> {
            long expectedCode = infoMap != null ? infoMap.optLong("versionCode", 0L) : 0L;
            String manifestApkUrl = infoMap != null ? infoMap.optString("apkUrl", "") : "";
            String expectedSha256 = infoMap != null ? infoMap.optString("sha256", "").trim().toLowerCase(Locale.ROOT) : "";
            List<MirrorEntry> mirrors = buildApkMirrors(manifestApkUrl, githubRepo, liveSiteBaseUrl);

            File otaDir = new File(context.getCacheDir(), "ota");
            clearDirectory(otaDir);
            if (!otaDir.exists() && !otaDir.mkdirs()) {
                emitError("Not enough space to prepare the update. Please free some storage and try again.");
                mainHandler.post(() -> callback.onError("Not enough space to prepare the update. Please free some storage and try again."));
                return;
            }

            File targetApk = new File(otaDir, "update.apk");
            String lastError = "Could not download the update right now. Please check your internet and try again.";

            for (MirrorEntry mirror : mirrors) {
                if (cancelRequested) {
                    mainHandler.post(() -> callback.onError("Download cancelled."));
                    return;
                }
                HttpURLConnection conn = null;
                try {
                    if (targetApk.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        targetApk.delete();
                    }

                    URL url = new URL(mirror.url);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("GET");
                    conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
                    conn.setReadTimeout(DOWNLOAD_READ_TIMEOUT_MS);
                    conn.setUseCaches(false);
                    conn.setInstanceFollowRedirects(true);
                    conn.setRequestProperty("Cache-Control", "no-cache");
                    conn.setRequestProperty("User-Agent", "Timora-Android-OTA/" + getInstalledVersionName());

                    int code = conn.getResponseCode();
                    String contentType = conn.getContentType();
                    if (code < 200 || code >= 300) {
                        lastError = "The update download is busy right now. Please try again shortly.";
                        continue;
                    }
                    if (contentType != null && contentType.toLowerCase().contains("text/html")) {
                        lastError = "Could not download the update right now. Please try again later.";
                        continue;
                    }

                    long totalBytes = conn.getContentLengthLong();
                    long downloaded = 0L;
                    long lastEmitMs = 0L;

                    try (InputStream in = new BufferedInputStream(conn.getInputStream());
                         FileOutputStream out = new FileOutputStream(targetApk)) {
                        byte[] buf = new byte[BUFFER_SIZE];
                        int n;
                        while ((n = in.read(buf)) != -1) {
                            if (cancelRequested) {
                                //noinspection ResultOfMethodCallIgnored
                                targetApk.delete();
                                mainHandler.post(() -> callback.onError("Download cancelled."));
                                return;
                            }
                            out.write(buf, 0, n);
                            downloaded += n;
                            long now = System.currentTimeMillis();
                            if (now - lastEmitMs >= PROGRESS_THROTTLE_MS) {
                                lastEmitMs = now;
                                emitProgress(mirror.name, downloaded, totalBytes);
                            }
                        }
                        out.flush();
                    }

                    emitProgress(mirror.name, downloaded, totalBytes > 0 ? totalBytes : downloaded);

                    // Verify size >= 1MB
                    if (targetApk.length() < MIN_APK_BYTES) {
                        lastError = "The download was incomplete. Please check your connection and try again.";
                        continue;
                    }

                    // Verify optional SHA-256 digest from manifest
                    if (!expectedSha256.isEmpty() && expectedSha256.matches("^[a-f0-9]{64}$")) {
                        String actualSha = computeFileSha256(targetApk);
                        if (actualSha == null || !actualSha.equalsIgnoreCase(expectedSha256)) {
                            lastError = "The update could not be verified safely. Please try again later.";
                            continue;
                        }
                    }

                    // Verify valid Android APK, matching packageName, matching signing cert, and non-stale versionCode
                    PackageInfo archive = getArchiveInfo(targetApk.getAbsolutePath());
                    if (archive == null) {
                        lastError = "The downloaded file looks damaged. Please try downloading again.";
                        continue;
                    }
                    if (!context.getPackageName().equals(archive.packageName)) {
                        lastError = "This update does not match Timora. Please try again later.";
                        continue;
                    }
                    if (!hasMatchingSigningCertificate(archive)) {
                        lastError = "This update could not be verified safely. Please try again later.";
                        continue;
                    }
                    long archiveCode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                            ? archive.getLongVersionCode()
                            : archive.versionCode;
                    if (expectedCode > 0 && archiveCode < expectedCode) {
                        lastError = "The latest update file is still syncing. Please try again in a minute.";
                        continue;
                    }

                    pendingApkFile = targetApk;
                    boolean started = launchInstallerIfPermitted(targetApk);
                    JSONObject ok = new JSONObject();
                    ok.put("started", started);
                    ok.put("mirror", mirror.name);
                    ok.put("archiveVersionCode", archiveCode);
                    mainHandler.post(() -> callback.onSuccess(ok));
                    return;
                } catch (Exception e) {
                    lastError = "Please check your internet connection and try again.";
                } finally {
                    if (conn != null) conn.disconnect();
                }
            }

            final String finalErr = lastError;
            emitError(finalErr);
            mainHandler.post(() -> callback.onError(finalErr));
        });
    }

    public boolean retryInstallPending() {
        File apk = pendingApkFile;
        if (apk == null || !apk.exists()) {
            File fallback = new File(new File(context.getCacheDir(), "ota"), "update.apk");
            if (fallback.exists() && fallback.length() >= MIN_APK_BYTES) {
                apk = fallback;
                pendingApkFile = fallback;
            } else {
                emitError("The downloaded update was cleared. Please download it again.");
                return false;
            }
        }
        return launchInstallerIfPermitted(apk);
    }

    public boolean openInstallPermissionSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                Intent intent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + context.getPackageName())
                );
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                return true;
            } catch (Exception e) {
                emitError("Could not open settings. Please allow app updates for Timora in your phone Settings.");
                return false;
            }
        }
        return true;
    }

    private boolean launchInstallerIfPermitted(File apkFile) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (!context.getPackageManager().canRequestPackageInstalls()) {
                emitEvent("needs_permission", new JSONObject());
                return false;
            }
        }

        try {
            Uri uri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    apkFile
            );
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            emitEvent("ready_to_install", new JSONObject());
            context.startActivity(intent);
            return true;
        } catch (Exception e) {
            emitError("Could not start the update right now. Please try again.");
            return false;
        }
    }

    private PackageInfo getArchiveInfo(String apkPath) {
        PackageManager pm = context.getPackageManager();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return pm.getPackageArchiveInfo(
                    apkPath,
                    PackageManager.PackageInfoFlags.of(PackageManager.GET_SIGNING_CERTIFICATES)
            );
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            //noinspection deprecation
            return pm.getPackageArchiveInfo(apkPath, PackageManager.GET_SIGNING_CERTIFICATES);
        } else {
            //noinspection deprecation
            return pm.getPackageArchiveInfo(apkPath, 0);
        }
    }

    private void emitProgress(String mirror, long downloaded, long total) {
        try {
            double progress = total > 0 ? Math.min(1.0, (double) downloaded / (double) total) : 0.0;
            int percent = (int) Math.round(progress * 100.0);
            double dlMb = Math.round((downloaded / (1024.0 * 1024.0)) * 100.0) / 100.0;
            double totMb = total > 0 ? Math.round((total / (1024.0 * 1024.0)) * 100.0) / 100.0 : 0.0;

            JSONObject p = new JSONObject();
            p.put("mirror", mirror);
            p.put("progress", progress);
            p.put("percent", percent);
            p.put("downloadedMb", dlMb);
            p.put("totalMb", totMb);
            emitEvent("progress", p);
        } catch (Exception ignored) {}
    }

    private void emitError(String message) {
        try {
            JSONObject p = new JSONObject();
            p.put("message", message != null ? message : "Something went wrong. Please try again.");
            emitEvent("error", p);
        } catch (Exception ignored) {}
    }

    private void emitEvent(String type, JSONObject payload) {
        mainHandler.post(() -> {
            if (listener != null) {
                listener.onEvent(type, payload);
            }
        });
    }

    private String readStreamAsUtf8(InputStream is) throws Exception {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line).append('\n');
            }
        }
        return sb.toString();
    }

    private void clearDirectory(File dir) {
        if (dir == null || !dir.exists()) return;
        File[] files = dir.listFiles();
        if (files == null) return;
        for (File f : files) {
            if (f.isDirectory()) {
                clearDirectory(f);
            }
            //noinspection ResultOfMethodCallIgnored
            f.delete();
        }
    }
}
