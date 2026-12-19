package com.shadowrun.game;

import android.app.Activity;
import android.app.Presentation;
import android.content.Context;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Optional read-only second screen (Settings › Gameplay › Dual screens); the existing Activity keeps the sole engine
 * and save store. Contributed by SoulSuma for the AYN Thor (GitHub issue #12); since Dec 15 2026 it works on any
 * Android device with a second screen. A device with a built-in second panel (a dual-screen handheld) turns it on by
 * itself; on HDMI, cast, overlay or virtual displays the switch appears but starts off. The player's choice is kept.
 * With no second screen nothing runs here but a display listener, and the game hides the switch.
 */
public final class DualScreenCompanion implements DisplayManager.DisplayListener {
    private static final String HOST = "appassets.androidplatform.net";
    // The AYN Thor names its built-in lower panel "Screen-2"; a model that hides the display type still counts as built in.
    private static final String THOR_PANEL = "Screen-2";
    static final int NOT_USABLE = 0, BUILT_IN = 1, EXTERNAL = 2;
    private static final Pattern TYPE = Pattern.compile("\\btype (INTERNAL|EXTERNAL|WIFI|OVERLAY|VIRTUAL)\\b");
    private final Activity activity;
    private final WebView game;
    private final DisplayManager displays;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final android.content.SharedPreferences prefs;
    private volatile Panel panel;
    private boolean started;
    private volatile boolean ready;
    private volatile boolean enabled;
    // Read by the game from the bridge thread: any second screen now, and whether one of them is built in.
    private volatile boolean hasSecond, hasBuiltIn;

    DualScreenCompanion(Activity activity, WebView game) {
        this.activity = activity;
        this.game = game;
        displays = (DisplayManager) activity.getSystemService(Context.DISPLAY_SERVICE);
        prefs = activity.getSharedPreferences("dual-screen-companion", Context.MODE_PRIVATE);
        game.addJavascriptInterface(new GameBridge(), "RogueDualNative");
    }

    void start() {
        if (started || displays == null) return;
        started = true;
        displays.registerDisplayListener(this, ui);
        refresh();
    }
    void stop() {
        if (started) displays.unregisterDisplayListener(this);
        started = false;
        closePanel();
    }
    void destroy() {
        stop();
        game.removeJavascriptInterface("RogueDualNative");
    }

    @Override public void onDisplayAdded(int id) { refresh(); }
    @Override public void onDisplayRemoved(int id) { refresh(); }
    @Override public void onDisplayChanged(int id) { refresh(); }

    /** BUILT_IN for a second panel inside the device; EXTERNAL for HDMI, cast, overlay and virtual displays. */
    static int kind(int type, String name, boolean isPrivate) {
        if (isPrivate) return NOT_USABLE;
        if (type == 1) return BUILT_IN;
        // Unknown, or reported as external: only the Thor's known panel name counts as built in.
        if (type <= 2 && THOR_PANEL.equalsIgnoreCase(name)) return BUILT_IN;
        return EXTERNAL;
    }
    private static int kind(Display d) {
        return kind(displayType(d), d.getName(), (d.getFlags() & Display.FLAG_PRIVATE) != 0);
    }
    /** Display.getType() (1 internal, 2 external, 3 wifi, 4 overlay, 5 virtual) is not public; 0 when unknown. */
    static int displayType(Display d) {
        try {
            Object value = Display.class.getMethod("getType").invoke(d);
            if (value instanceof Integer) return (Integer) value;
        } catch (ReflectiveOperationException | RuntimeException ignored) { }
        // Fallback: Display.toString() prints its DisplayInfo, "... type INTERNAL ...".
        return typeFromText(String.valueOf(d));
    }
    static int typeFromText(String text) {
        Matcher m = TYPE.matcher(text == null ? "" : text);
        if (!m.find()) return 0;
        switch (m.group(1)) {
            case "INTERNAL": return 1;
            case "EXTERNAL": return 2;
            case "WIFI": return 3;
            case "OVERLAY": return 4;
            default: return 5;
        }
    }

    /** Screens other than the game's, while the game itself is on the default display. */
    private List<Display> secondScreens() {
        List<Display> found = new ArrayList<>();
        if (displays == null) return found;
        Display primary;
        try {
            primary = android.os.Build.VERSION.SDK_INT >= 30
                ? activity.getDisplay() : activity.getWindowManager().getDefaultDisplay();
        } catch (RuntimeException e) { return found; }
        if (primary == null || primary.getDisplayId() != Display.DEFAULT_DISPLAY) return found;
        for (Display d : displays.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) {
            if (d.getDisplayId() == primary.getDisplayId() || !d.isValid() || kind(d) == NOT_USABLE) continue;
            found.add(d);
        }
        return found;
    }
    /** A built-in panel first, else the first other screen; never one that is switched off. */
    private static Display pick(List<Display> found) {
        Display other = null;
        for (Display d : found) {
            if (d.getState() == Display.STATE_OFF) continue;
            if (kind(d) == BUILT_IN) return d;
            if (other == null) other = d;
        }
        return other;
    }

    private void refresh() {
        List<Display> found = started ? secondScreens() : Collections.<Display>emptyList();
        boolean builtIn = false;
        for (Display d : found) if (kind(d) == BUILT_IN) builtIn = true;
        boolean changed = hasSecond != !found.isEmpty() || hasBuiltIn != builtIn;
        hasSecond = !found.isEmpty();
        hasBuiltIn = builtIn;
        // Off until the player turns it on (user, Dec 19): a dual-screen device gets a one-time question on the main menu
        // (mobile.js askDualScreens), monitors and casts only the Settings switch. Set: the player's last choice.
        enabled = prefs.getBoolean("enabled", false);
        if (changed) game.evaluateJavascript("window.RogueDualScreen&&window.RogueDualScreen.displaysChanged()", null);
        Display d = enabled ? pick(found) : null;
        if (panel != null && d != null && panel.isShowing() &&
            panel.getDisplay().getDisplayId() == d.getDisplayId()) return;
        closePanel();
        if (d == null) return;
        try {
            Panel p = new Panel(activity, d);
            panel = p;
            p.setOnDismissListener(dialog -> {
                if (panel == p) { panel = null; ready = false; notifyActive(false); }
                p.release();
            });
            p.show();
        } catch (RuntimeException e) {
            android.util.Log.w("RogueDualScreen", "Second display unavailable; using normal layout", e);
            closePanel();
        }
    }
    private void notifyActive(boolean active) {
        game.evaluateJavascript("window.RogueDualScreen&&window.RogueDualScreen.setActive("+active+")", null);
    }
    private void closePanel() {
        ready = false;
        Panel old = panel;
        panel = null;
        if (old != null) {
            old.dismiss(); old.release();
            notifyActive(false);
        }
    }
    private void push(String json) {
        if (ready && panel != null && panel.browser != null)
            panel.browser.evaluateJavascript("window.RogueDualPanel&&window.RogueDualPanel.render("+
                JSONObject.quote(json)+")", null);
    }

    public final class GameBridge {
        /** True while the device has a screen besides the game's: the game shows the Dual screens switch. */
        @JavascriptInterface public boolean supported() { return hasSecond; }
        @JavascriptInterface public boolean builtIn() { return hasBuiltIn; }
        @JavascriptInterface public boolean enabled() { return enabled; }
        @JavascriptInterface public boolean available() { return ready; }
        @JavascriptInterface public void setEnabled(boolean value) {
            ui.post(() -> {
                prefs.edit().putBoolean("enabled", value).apply();
                refresh();
            });
        }
        @JavascriptInterface public void publish(String json) {
            if (json == null || json.length() > 350000) return;
            final Panel current = panel;
            ui.post(() -> { if (ready && current == panel) push(json); });
        }
    }

    private final class Panel extends Presentation {
        private WebView browser;
        Panel(Context context, Display display) { super(context, display, android.R.style.Theme_Material_NoActionBar); }
        @Override protected void onCreate(Bundle state) {
            super.onCreate(state);
            if (getWindow() != null) {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN |
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }
            browser = new WebView(getContext());
            setContentView(browser);
            browser.setDefaultFocusHighlightEnabled(false);
            WebSettings s = browser.getSettings();
            s.setJavaScriptEnabled(true); s.setDomStorageEnabled(false);
            s.setAllowFileAccess(false); s.setAllowContentAccess(false);
            s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
            s.setJavaScriptCanOpenWindowsAutomatically(false); s.setSupportMultipleWindows(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            s.setGeolocationEnabled(false);
            browser.addJavascriptInterface(new PanelBridge(), "RogueDualPanelNative");
            browser.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) { return true; }
                @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                    Uri uri = request.getUrl();
                    String path = uri.getPath();
                    if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost()) ||
                        uri.getUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443) ||
                        path == null || path.contains("..") || path.contains("\\")) return missing();
                    String f = path.substring(1);
                    boolean uiFile = f.equals("dual-screen-panel.html") || f.equals("dual-screen-panel.js") ||
                        f.equals("dual-screen-panel.css");
                    boolean art = (f.startsWith("assets/") || f.startsWith("textures/")) &&
                        f.toLowerCase(Locale.ROOT).matches(".*\\.(png|jpe?g|webp|gif)$");
                    if (!uiFile && !art) return missing();
                    String ext = f.substring(f.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
                    String mime = ext.equals("js") ? "text/javascript" : ext.equals("css") ? "text/css" :
                        ext.equals("html") ? "text/html" : MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    Map<String,String> headers = new HashMap<>();
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Referrer-Policy", "no-referrer");
                    headers.put("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
                    try {
                        return new WebResourceResponse(mime == null ? "application/octet-stream" : mime,
                            uiFile ? "UTF-8" : null, 200, "OK", headers, activity.getAssets().open("web/"+f));
                    } catch (IOException e) { return missing(); }
                }
            });
            browser.loadUrl("https://"+HOST+"/dual-screen-panel.html");
        }
        private WebResourceResponse missing() {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
        void release() {
            WebView w = browser;
            browser = null;
            if (w != null) { w.removeJavascriptInterface("RogueDualPanelNative"); w.stopLoading(); w.destroy(); }
        }
        public final class PanelBridge {
            @JavascriptInterface public void loaded() {
                ui.post(() -> { if (panel == Panel.this && browser != null) { ready = true; notifyActive(true); } });
            }
            @JavascriptInterface public void setMode(String mode) {
                if (!"card".equals(mode) && !"other".equals(mode)) return;
                ui.post(() -> { if (ready && panel == Panel.this)
                    game.evaluateJavascript("window.RogueDualScreen&&window.RogueDualScreen.setMode("+JSONObject.quote(mode)+")", null); });
            }
            @JavascriptInterface public void exportSnapshot() {
                ui.post(() -> { if (ready && panel == Panel.this)
                    game.evaluateJavascript("window.RogueDualScreen&&window.RogueDualScreen.openExport()", null); });
            }
        }
    }
}
