package app.cadetcompass;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;

/**
 * Updates the sideloaded APK from this project's GitHub releases.
 * The web side finds a newer release; this side downloads its APK, checks it is this app signed with the
 * same key and a higher version, and opens Android's installer. The cadet still taps Install: Android does
 * not let a normal app install anything silently.
 */
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {
    /** Only release files from this repository are downloaded. GitHub then redirects to its file host. */
    private static final String RELEASES = "https://github.com/ferrarogage/cadet-compass/releases/download/";
    private static final long MAX_BYTES = 200L * 1024 * 1024;

    @PluginMethod
    public void info(PluginCall call) {
        try {
            PackageInfo me = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            JSObject out = new JSObject();
            out.put("versionName", me.versionName);
            out.put("versionCode", code(me));
            out.put("canInstall", canInstall());
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Could not read the app version.", e);
        }
    }

    /** Opens the "Install unknown apps" switch for this app. Android shows it once; after that updates just ask to install. */
    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
        call.resolve();
    }

    @PluginMethod
    public void install(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.toLowerCase(Locale.ROOT).startsWith(RELEASES) || !url.toLowerCase(Locale.ROOT).endsWith(".apk")) {
            call.reject("That file is not a Cadet Compass release.");
            return;
        }
        if (!canInstall()) {
            call.reject("Allow Cadet Compass to install updates first.", "NEEDS_PERMISSION");
            return;
        }
        new Thread(() -> {
            File dir = new File(getContext().getCacheDir(), "updates");
            File apk = new File(dir, "cadet-compass-update.apk");
            try {
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("Could not make a place to save the update.");
                download(url, apk);
                check(apk);
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e) {
                //noinspection ResultOfMethodCallIgnored
                apk.delete();
                call.reject(e.getMessage() != null ? e.getMessage() : "The update could not be downloaded.");
            }
        }).start();
    }

    private boolean canInstall() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls();
    }

    private static long code(PackageInfo p) {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? p.getLongVersionCode() : p.versionCode;
    }

    /** Follows GitHub's redirects, https only, and stops at a size no real build reaches. */
    private void download(String start, File to) throws Exception {
        URL url = new URL(start);
        for (int hop = 0; hop < 5; hop++) {
            HttpURLConnection c = (HttpURLConnection) url.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            int status = c.getResponseCode();
            if (status >= 300 && status < 400) {
                URL next = new URL(url, c.getHeaderField("Location"));
                c.disconnect();
                if (!"https".equals(next.getProtocol())) throw new Exception("The download was sent somewhere unsafe.");
                url = next;
                continue;
            }
            if (status != 200) throw new Exception("GitHub answered " + status + ". Try again later.");
            long total = 0;
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(to)) {
                byte[] buf = new byte[64 * 1024];
                for (int n; (n = in.read(buf)) != -1; ) {
                    total += n;
                    if (total > MAX_BYTES) throw new Exception("The download is too large.");
                    out.write(buf, 0, n);
                }
            } finally {
                c.disconnect();
            }
            return;
        }
        throw new Exception("Too many redirects.");
    }

    /** The file must be this app, signed with the same key, and newer. Android checks the key again when installing. */
    private void check(File apk) throws Exception {
        PackageManager pm = getContext().getPackageManager();
        String name = getContext().getPackageName();
        PackageInfo got = pm.getPackageArchiveInfo(apk.getPath(), signingFlags());
        PackageInfo mine = pm.getPackageInfo(name, signingFlags());
        if (got == null || !name.equals(got.packageName)) throw new Exception("The download is not Cadet Compass.");
        if (code(got) <= code(mine)) throw new Exception("You already have this version or a newer one.");
        Set<String> theirs = signers(got), ours = signers(mine);
        if (theirs.isEmpty() || ours.isEmpty()) throw new Exception("Could not read the download's signature, so it was not installed.");
        if (!theirs.equals(ours)) throw new Exception("The download is not signed by Cadet Compass, so it was not installed.");
    }

    /**
     * Both flags on purpose. On Android 9 to 12, reading a downloaded file (not an installed app) with only
     * GET_SIGNING_CERTIFICATES often leaves signingInfo empty, which made every real update look unsigned.
     * GET_SIGNATURES still fills the older field on those versions.
     */
    @SuppressWarnings("deprecation")
    private static int signingFlags() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
            ? PackageManager.GET_SIGNING_CERTIFICATES | PackageManager.GET_SIGNATURES
            : PackageManager.GET_SIGNATURES;
    }

    /** The SHA-256 of each signing certificate, as hex. Uses the newer field when Android filled it, else the older one. */
    @SuppressWarnings("deprecation")
    private static Set<String> signers(PackageInfo p) throws Exception {
        Signature[] sigs = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && p.signingInfo != null) sigs = p.signingInfo.getApkContentsSigners();
        if (sigs == null || sigs.length == 0) sigs = p.signatures;
        Set<String> out = new TreeSet<>();
        if (sigs == null) return out;
        for (Signature s : sigs) {
            if (s == null) continue;
            byte[] d = MessageDigest.getInstance("SHA-256").digest(s.toByteArray());
            StringBuilder hex = new StringBuilder();
            for (byte b : d) hex.append(String.format(Locale.ROOT, "%02x", b));
            out.add(hex.toString());
        }
        return out;
    }
}
