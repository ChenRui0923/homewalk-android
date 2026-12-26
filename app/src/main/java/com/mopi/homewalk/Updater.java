package com.mopi.homewalk;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * 查 GitHub Releases 的 latest，比版本号，下载后拉起系统安装器。
 * 启动时静默检查（6 小时一次），也可以在"漫游说明"里手动检查。
 * 只依赖 BuildConfig.GH_REPO，不持有任何令牌——所以要求仓库（或分发仓库）是公开的。
 */
final class Updater {

    private static final String API = "https://api.github.com/repos/" + BuildConfig.GH_REPO + "/releases/latest";
    private static final String PREF = "updater";
    private static final String LAST_CHECK = "last_check";
    private static final String SKIPPED = "skipped_version";
    private static final String PENDING_APK = "pending_apk";
    private static final long CHECK_INTERVAL_MS = 6L * 60L * 60L * 1000L;
    private static boolean checking;

    private Updater() {
    }

    /** 启动时的静默检查：失败不打扰，命中了才弹窗。 */
    static void check(Activity activity) {
        check(activity, false);
    }

    /** manual=true 时跳过 6 小时节流和"跳过这个版本"，并且一定给出结果提示。 */
    static void check(Activity activity, boolean manual) {
        if (!BuildConfig.GH_REPO.contains("/")) {
            return;
        }
        SharedPreferences prefs = prefs(activity);
        synchronized (Updater.class) {
            if (checking) {
                if (manual) {
                    toast(activity, "正在检查更新，请稍候");
                }
                return;
            }
            long now = System.currentTimeMillis();
            if (!manual && now - prefs.getLong(LAST_CHECK, 0L) < CHECK_INTERVAL_MS) {
                return;
            }
            prefs.edit().putLong(LAST_CHECK, now).apply();
            checking = true;
        }
        if (manual) {
            toast(activity, "正在检查更新…");
        }
        final String skipped = prefs.getString(SKIPPED, "");
        new Thread(() -> {
            String tag = "";
            String url = null;
            try {
                JSONObject release = new JSONObject(get(API));
                tag = release.optString("tag_name", "").trim();
                JSONArray assets = release.optJSONArray("assets");
                if (assets != null) {
                    for (int i = 0; i < assets.length(); i++) {
                        JSONObject asset = assets.getJSONObject(i);
                        if (asset.optString("name", "").endsWith(".apk")) {
                            url = asset.optString("browser_download_url", "");
                            break;
                        }
                    }
                }
            } catch (Exception apiError) {
                // GitHub API 匿名额度按出口 IP 算（每小时 60 次），共享网络里容易 403。
                // 退回 github.com/releases/latest 的 302 跳转拿 tag，不消耗 API 额度。
                try {
                    tag = latestTagViaRedirect();
                } catch (Exception ignored) {
                }
            }
            try {
                String version = tag.replaceFirst("^[vV]", "").trim();
                if (version.isEmpty()) {
                    throw new IllegalStateException("Missing release tag");
                }
                if (compare(version, BuildConfig.VERSION_NAME) <= 0) {
                    if (manual) {
                        ui(activity, () -> latest(activity));
                    }
                    return;
                }
                if (!manual && version.equals(skipped)) {
                    return;
                }
                if (url == null || url.isEmpty()) {
                    // 与工作流产出命名一致：homewalk-android-<tag>.apk
                    url = "https://github.com/" + BuildConfig.GH_REPO
                            + "/releases/download/" + tag + "/homewalk-android-" + tag + ".apk";
                }
                final String downloadUrl = url;
                ui(activity, () -> prompt(activity, version, downloadUrl, manual));
            } catch (Exception e) {
                // 自动检查：无网络、没有 Release，一律静默，不打扰打开页面的用户
                if (manual) {
                    ui(activity, () -> toast(activity, "检查更新失败，请检查网络后重试"));
                }
            } finally {
                synchronized (Updater.class) {
                    checking = false;
                }
            }
        }, "update-check").start();
    }

    private static void latest(Activity activity) {
        new AlertDialog.Builder(activity)
                .setTitle("已是最新版本")
                .setMessage("当前版本 " + BuildConfig.VERSION_NAME + "，已经是最新版。")
                .setPositiveButton("好", null)
                .show();
    }

    private static void prompt(Activity activity, String version, String url, boolean manual) {
        if (activity.isFinishing() || activity.isDestroyed()) {
            return;
        }
        AlertDialog.Builder builder = new AlertDialog.Builder(activity)
                .setTitle("有新版可用")
                .setMessage("当前 " + BuildConfig.VERSION_NAME + "，最新 " + version + "。")
                .setPositiveButton("下载并安装", (d, w) -> download(activity, url));
        if (manual) {
            builder.setNegativeButton("取消", null);
        } else {
            builder.setNeutralButton("跳过这个版本", (d, w) -> prefs(activity).edit().putString(SKIPPED, version).apply())
                    .setNegativeButton("稍后", null);
        }
        builder.show();
    }

    private static void download(Activity activity, String url) {
        AlertDialog progress = new AlertDialog.Builder(activity)
                .setTitle("正在下载更新")
                .setMessage("完成后会弹出系统安装界面")
                .setCancelable(false)
                .create();
        progress.show();
        new Thread(() -> {
            File target = new File(activity.getCacheDir(), "update.apk");
            try {
                HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("User-Agent", "homewalk-updater");
                connection.setConnectTimeout(20_000);
                connection.setReadTimeout(60_000);
                final long total = connection.getContentLengthLong();
                try (InputStream in = new BufferedInputStream(connection.getInputStream());
                     FileOutputStream out = new FileOutputStream(target)) {
                    byte[] buffer = new byte[65536];
                    int n;
                    long read = 0;
                    int shown = -1;
                    while ((n = in.read(buffer)) > 0) {
                        out.write(buffer, 0, n);
                        read += n;
                        if (total > 0) {
                            int pct = (int) (read * 100 / total);
                            if (pct / 5 != shown) {
                                shown = pct / 5;
                                final int text = pct;
                                activity.runOnUiThread(() -> {
                                    try {
                                        progress.setMessage("已完成 " + text + "%");
                                    } catch (Exception ignored) {
                                    }
                                });
                            }
                        }
                    }
                }
                if (target.length() < 1024) {
                    throw new IllegalStateException("downloaded file too small");
                }
                activity.runOnUiThread(() -> {
                    dismiss(progress);
                    install(activity, target);
                });
            } catch (Exception e) {
                activity.runOnUiThread(() -> {
                    dismiss(progress);
                    toast(activity, "下载失败，请稍后重试");
                });
            }
        }, "update-download").start();
    }

    private static void install(Activity activity, File apk) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            // 记住安装包位置：用户去设置里允许"安装未知应用"回来之后，onResume 会自动接着装
            prefs(activity).edit().putString(PENDING_APK, apk.getAbsolutePath()).apply();
            toast(activity, "请先允许安装未知应用，返回后会自动继续");
            try {
                activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + activity.getPackageName())));
            } catch (ActivityNotFoundException ignored) {
                toast(activity, "请到系统设置里允许安装未知应用");
            }
            return;
        }
        Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".files", apk);
        Intent intent = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            activity.startActivity(intent);
            prefs(activity).edit().remove(PENDING_APK).apply();
        } catch (ActivityNotFoundException e) {
            toast(activity, "无法启动安装器");
        }
    }

    /** 从"允许安装未知应用"设置页返回后，继续安装刚才下载的包。 */
    static void resumeInstall(Activity activity) {
        String path = prefs(activity).getString(PENDING_APK, "");
        if (path.isEmpty()) {
            return;
        }
        File apk = new File(path);
        if (!apk.isFile()) {
            prefs(activity).edit().remove(PENDING_APK).apply();
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            return;
        }
        install(activity, apk);
    }

    private static void ui(Activity activity, Runnable action) {
        activity.runOnUiThread(() -> {
            if (!activity.isFinishing() && !activity.isDestroyed()) {
                action.run();
            }
        });
    }

    private static void toast(Activity activity, String text) {
        Toast.makeText(activity, text, Toast.LENGTH_SHORT).show();
    }

    private static void dismiss(AlertDialog dialog) {
        try {
            dialog.dismiss();
        } catch (Exception ignored) {
        }
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    private static String get(String url) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setRequestProperty("Accept", "application/vnd.github+json");
        connection.setRequestProperty("User-Agent", "homewalk-updater");
        connection.setConnectTimeout(15_000);
        connection.setReadTimeout(15_000);
        try (InputStream in = connection.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int n;
            while ((n = in.read(buffer)) > 0) {
                out.write(buffer, 0, n);
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    /** 访问 github.com/<repo>/releases/latest，不跟随跳转，从 Location 里取最新 tag。 */
    private static String latestTagViaRedirect() throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(
                "https://github.com/" + BuildConfig.GH_REPO + "/releases/latest").openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setRequestProperty("User-Agent", "homewalk-updater");
        connection.setConnectTimeout(15_000);
        connection.setReadTimeout(15_000);
        try {
            int code = connection.getResponseCode();
            String location = connection.getHeaderField("Location");
            int marker = location == null ? -1 : location.indexOf("/releases/tag/");
            if (code / 100 != 3 || marker < 0) {
                return "";
            }
            return location.substring(marker + "/releases/tag/".length()).trim();
        } finally {
            connection.disconnect();
        }
    }

    /** 按 . - 分段比较，非数字段忽略，用来比较 1.0.3 与 1.0.0-dev.12 这类版本。 */
    private static int compare(String left, String right) {
        String[] a = left.split("[.-]");
        String[] b = right.split("[.-]");
        int length = Math.max(a.length, b.length);
        for (int i = 0; i < length; i++) {
            int x = i < a.length ? number(a[i]) : 0;
            int y = i < b.length ? number(b[i]) : 0;
            if (x != y) {
                return x > y ? 1 : -1;
            }
        }
        return 0;
    }

    private static int number(String text) {
        try {
            return Integer.parseInt(text.replaceAll("[^0-9].*$", ""));
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}
