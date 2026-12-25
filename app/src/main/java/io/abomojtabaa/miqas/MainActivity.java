package io.abomojtabaa.miqas;

import android.app.Activity;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.net.URLConnection;
import java.util.*;

public class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private WebView web;
    private ValueCallback<Uri[]> pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(247,247,252));
        applyAppearance();
        root.addView(web);
        setContentView(root);
        enterImmersive();
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setSupportMultipleWindows(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(ORIGIN)) {
                    String file = url.substring(ORIGIN.length());
                    if (file.matches("[A-Za-z0-9_-]+[.](html|js|css|svg|ttf)")) {
                        String mime = URLConnection.guessContentTypeFromName(file);
                        if (file.endsWith(".html")) mime = "text/html";
                        if (file.endsWith(".js")) mime = "application/javascript";
                        if (file.endsWith(".css")) mime = "text/css";
                        if (file.endsWith(".ttf")) mime = "font/ttf";
                        if (file.endsWith(".svg")) mime = "image/svg+xml";
                        try {
                            return new WebResourceResponse(mime, file.endsWith(".ttf") ? null : "UTF-8", getAssets().open(file));
                        } catch (IOException ignored) { }
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                       FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                String[] accept=params.getAcceptTypes();boolean video=false;if(accept!=null)for(String type:accept)if(type!=null&&type.contains("video/"))video=true;String mime=video?"video/*":"image/*";
                Intent intent = new Intent("android.provider.action.PICK_IMAGES").setType(mime);
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE)
                    intent.putExtra("android.provider.extra.PICK_IMAGES_MAX", 8);
                if (intent.resolveActivity(getPackageManager()) == null)
                    intent = new Intent(Intent.ACTION_GET_CONTENT).setType(mime)
                        .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try {
                    startActivityForResult(intent, 42);
                } catch (ActivityNotFoundException e) {
                    pending.onReceiveValue(null);
                    pending = null;
                    Toast.makeText(MainActivity.this, getSharedPreferences("appearance", 0).getBoolean("arabic", false) ? "تعذّر فتح منتقي الصور" : "Could not open image picker", Toast.LENGTH_LONG).show();
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Gallery(this), "Gallery");
        web.addJavascriptInterface(new PortraitCutout(), "PortraitCutout");
        web.addJavascriptInterface(new Object(){ @JavascriptInterface public void open(){runOnUiThread(()->startActivity(new Intent(MainActivity.this,PublishingToolsActivity.class)));} }, "PublishingTools");
        web.addJavascriptInterface(new Object(){ @JavascriptInterface public void open(){ runOnUiThread(() -> startActivity(new Intent(MainActivity.this, VideoStudioActivity.class))); } }, "VideoStudio");
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        web.loadUrl(ORIGIN+"index.html");
    }

    private void enterImmersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            android.view.WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            android.view.View decor = getWindow().getDecorView();
            decor.setSystemUiVisibility(decor.getSystemUiVisibility()
                | android.view.View.SYSTEM_UI_FLAG_FULLSCREEN
                | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }
    @Override protected void onResume() { super.onResume(); enterImmersive(); }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) enterImmersive();
    }

    void reloadPage() { if (web != null) web.loadUrl(ORIGIN+"index.html"); }
    void applyAppearance() {
        boolean dark = getSharedPreferences("appearance", 0).getBoolean("dark", false);
        int color = dark ? Color.rgb(23,21,34) : Color.rgb(247,247,252);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        int flags = getWindow().getDecorView().getSystemUiVisibility();
        int mask = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(dark ? flags & ~mask : flags | mask);
        if (web != null) web.setBackgroundColor(color);
        enterImmersive();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code,result,data);
        if (code != 42 || pending == null) return;
        Set<Uri> items = new LinkedHashSet<>();
        if (result == RESULT_OK && data != null) {
            if (data.getData() != null) items.add(data.getData());
            ClipData multi = data.getClipData();
            if (multi != null) {
                for (int i=0; i<multi.getItemCount() && items.size()<9; i++)
                    items.add(multi.getItemAt(i).getUri());
            }
            items.removeIf(uri -> uri == null || !"content".equals(uri.getScheme()));
        }
        pending.onReceiveValue(items.isEmpty() ? null : items.toArray(new Uri[0]));
        pending = null;
    }

    @Override public void onBackPressed() { handleBack(); }

    private void handleBack() {
        web.evaluateJavascript("typeof goBack==='function' && goBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override public void onDestroy() {
        if (pending != null) pending.onReceiveValue(null);
        web.destroy();
        super.onDestroy();
    }
}
