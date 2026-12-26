package com.mopi.homewalk;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

public final class MainActivity extends Activity {
    private FrameLayout frame;
    private WebView web;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        frame = new FrameLayout(this);
        frame.setBackgroundColor(getColor(R.color.backdrop));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
        }
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        open();
        Updater.check(this);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void open() {
        try {
            web = new WebView(this);
        } catch (RuntimeException ex) {
            failure();
            return;
        }
        web.setBackgroundColor(getColor(R.color.backdrop));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new SiteHandler(getAssets())).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                return !SiteHandler.local(r.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                if (!SiteHandler.local(r.getUrl()) || !"GET".equals(r.getMethod())) return SiteHandler.deny();
                WebResourceResponse res = loader.shouldInterceptRequest(r.getUrl());
                return res != null ? res : SiteHandler.deny();
            }
            @Override public void onReceivedHttpError(WebView w, WebResourceRequest r, WebResourceResponse res) {
                if (r.isForMainFrame()) failure();
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest r, android.webkit.WebResourceError e) {
                if (r.isForMainFrame()) failure();
            }
            @Override public void onPageFinished(WebView w, String url) {
                injectUpdateEntry(w);
            }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail detail) {
                if (web == w) { closeWeb(); failure(); }
                return true;
            }
        });
        web.addJavascriptInterface(new UpdateBridge(), "HomewalkApp");
        frame.addView(web, new FrameLayout.LayoutParams(-1,-1));
        web.loadUrl(SiteHandler.HOME);
    }

    /** 网页里的「检查更新」按钮通过这个桥调回原生。 */
    private final class UpdateBridge {
        @JavascriptInterface
        public void checkUpdate() {
            runOnUiThread(() -> {
                if (!isFinishing() && !isDestroyed()) Updater.check(MainActivity.this, true);
            });
        }
    }

    /** 在网页自带的「漫游说明」弹窗末尾追加一栏：当前版本 + 检查更新按钮。 */
    private void injectUpdateEntry(WebView target) {
        String version = JSONObject.quote(BuildConfig.VERSION_NAME);
        String js = "(function(){"
            + "var d=document.getElementById('help');"
            + "if(!d||document.getElementById('hwUpdate'))return;"
            + "if(!document.getElementById('hwStyle')){"
            + "var st=document.createElement('style');st.id='hwStyle';"
            + "st.textContent='#help{overflow-y:auto;overscroll-behavior:contain}';"
            + "document.head.appendChild(st);}"
            + "var s=document.createElement('div');s.id='hwUpdate';"
            + "s.innerHTML='<h3>应用更新</h3><p>当前版本 '+"
            + version
            + "+'。启动时自动检查，也可以手动检查。</p>"
            + "<div class=\"formFoot\"><button id=\"hwCheckUpdate\">检查更新</button></div>';"
            + "d.appendChild(s);"
            + "var b=document.getElementById('hwCheckUpdate');"
            + "b.addEventListener('click',function(){"
            + "if(window.HomewalkApp&&window.HomewalkApp.checkUpdate)window.HomewalkApp.checkUpdate();});"
            + "})()";
        target.evaluateJavascript(js, null);
    }
    private void failure() {
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this).setMessage(R.string.failed)
            .setPositiveButton(R.string.retry, (dialog, which) -> {closeWeb(); open();})
            .setNegativeButton(android.R.string.cancel, (dialog, which) -> finish())
            .setOnCancelListener(dialog -> finish()).show();
    }
    @Override public void onBackPressed() { goBack(); }
    private void goBack() {
        WebView current = web;
        if (current == null) {finish();return;}
        current.evaluateJavascript("(function(){var d=document.querySelector('dialog[open]');"
            + "if(d){d.close();return true}return false})()", result -> {
                if (web != current || "true".equals(result)) return;
                if (current.canGoBack()) current.goBack(); else finish();
            });
    }
    @Override protected void onResume() {super.onResume(); if (web != null) web.onResume(); Updater.resumeInstall(this);}
    @Override protected void onPause() {if (web != null) web.onPause(); super.onPause();}
    private void closeWeb() {
        if (web != null) {frame.removeView(web); web.destroy(); web = null;}
    }
    @Override protected void onDestroy() {closeWeb(); super.onDestroy();}
}
