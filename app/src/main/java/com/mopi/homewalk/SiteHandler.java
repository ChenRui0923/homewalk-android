package com.mopi.homewalk;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.zip.GZIPInputStream;

/** Serves only the two packaged pages. No file or network fallback. */
final class SiteHandler implements WebViewAssetLoader.PathHandler {
    static final String DOMAIN = WebViewAssetLoader.DEFAULT_DOMAIN;
    static final String HOME = "https://" + DOMAIN + "/";
    private final AssetManager assets;
    SiteHandler(AssetManager assets) { this.assets = assets; }

    static boolean local(Uri uri) {
        if (!"https".equals(uri.getScheme()) || !DOMAIN.equals(uri.getEncodedAuthority())) return false;
        String path = uri.getEncodedPath();
        return "/".equals(path) || "/index.html".equals(path)
                || "/compare.html".equals(path) || "/logout".equals(path);
    }
    static WebResourceResponse deny() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    @Override public WebResourceResponse handle(String path) {
        if ("logout".equals(path)) {
            return new WebResourceResponse("text/html", "utf-8", new ByteArrayInputStream(
                    "<script>location.replace('/')</script>".getBytes(StandardCharsets.UTF_8)));
        }
        if (path.isEmpty()) path = "index.html";
        if (!path.equals("index.html") && !path.equals("compare.html")) return deny();
        InputStream stream = null;
        try {
            stream = assets.open("site/" + path + ".gz", AssetManager.ACCESS_STREAMING);
            return new WebResourceResponse("text/html", "utf-8",
                    new GZIPInputStream(stream, 32768));
        } catch (IOException ex) {
            if (stream != null) try { stream.close(); } catch (IOException ignored) {}
            // AGP may gunzip assets during merge and re-compress them in the APK.
            // AssetManager then serves the original HTML bytes without the .gz suffix.
            try {
                return new WebResourceResponse("text/html", "utf-8",
                        assets.open("site/" + path, AssetManager.ACCESS_STREAMING));
            } catch (IOException missing) {
                return deny();
            }
        }
    }
}
