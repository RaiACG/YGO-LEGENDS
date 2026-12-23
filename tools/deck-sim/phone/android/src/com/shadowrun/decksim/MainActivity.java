package com.shadowrun.decksim;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** YGO Deck Sim: a dev-only app, separate from the game, that shows the deck balance simulator's page
    (tools/deck-sim/ui.html) and plays CPU-vs-CPU duels with the game's engine inside this WebView.
    Assets are served from the APK under one HTTPS origin; nothing is fetched from the network. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK_FILE = 4103, SAVE_FILE = 4104;
    private WebView web;
    private ValueCallback<Uri[]> pendingFiles;
    private byte[] pendingSave;

    private void notice(String text) { runOnUiThread(() -> android.widget.Toast.makeText(this, text, android.widget.Toast.LENGTH_LONG).show()); }
    private static boolean bundled(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false); s.setSupportMultipleWindows(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "DeckSimNative");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                synchronized (MainActivity.this) { if (pendingFiles != null) pendingFiles.onReceiveValue(null); pendingFiles = callback; }
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(Intent.createChooser(intent, null), PICK_FILE); }
                catch (android.content.ActivityNotFoundException e) { synchronized (MainActivity.this) { pendingFiles = null; } callback.onReceiveValue(null); notice("No file picker is available on this device."); }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return !(r.isForMainFrame() && bundled(r.getUrl())); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                Uri uri = r.getUrl(); String path = uri.getPath();
                try {
                    if (!bundled(uri) || path == null || path.contains("..") || path.contains("\\")) throw new IOException("Blocked");
                    path = path.substring(1); if (path.isEmpty()) path = "index.html";
                    String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
                    String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    if (ext.equals("js") || ext.equals("mjs")) mime = "text/javascript";
                    if (ext.equals("json")) mime = "application/json";
                    if (ext.equals("ttf")) mime = "font/ttf";
                    if (mime == null) mime = "application/octet-stream";
                    Map<String, String> headers = new HashMap<>();
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Access-Control-Allow-Origin", "https://" + HOST);
                    return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, getAssets().open("site/" + path));
                } catch (IOException e) { return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0])); }
            }
        });
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_FILE) {
            final ValueCallback<Uri[]> callback;
            synchronized (this) { callback = pendingFiles; pendingFiles = null; }
            if (callback != null) callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            return;
        }
        if (request != SAVE_FILE) return;
        final byte[] bytes;
        synchronized (this) { bytes = pendingSave; pendingSave = null; }
        if (result != RESULT_OK || data == null || data.getData() == null || bytes == null) return;
        final Uri uri = data.getData();
        new Thread(() -> {
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException("No output stream");
                out.write(bytes); out.flush(); notice("Saved.");
            } catch (IOException | SecurityException e) { notice("Could not save the file. Please try again."); }
        }, "Deck-sim-save").start();
    }

    private static String safeName(String name, String fallback) {
        String base = name == null || name.isEmpty() ? fallback : name.replaceAll("[^a-zA-Z0-9 _.()-]", "_");
        return base.substring(0, Math.min(120, base.length()));
    }
    private static byte[] decode(String base64) {
        if (base64 == null || base64.length() > 40000000) return null;
        try { return android.util.Base64.decode(base64, android.util.Base64.DEFAULT); } catch (IllegalArgumentException e) { return null; }
    }

    public final class Bridge {
        /** Keeps the screen on while a run plays, so the phone does not sleep and pause it. */
        @JavascriptInterface public void keepAwake(boolean on) {
            runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        }
        private boolean save(String name, byte[] bytes, String mime) {
            if (bytes == null) return false;
            synchronized (MainActivity.this) { if (pendingSave != null) return false; pendingSave = bytes; }
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name);
                    startActivityForResult(intent, SAVE_FILE);
                } catch (android.content.ActivityNotFoundException | SecurityException e) { synchronized (MainActivity.this) { pendingSave = null; } notice("No app is available to save this file."); }
            });
            return true;
        }
        private boolean share(String name, byte[] bytes, String mime) {
            if (bytes == null) return false;
            final File folder = ShareProvider.directory(MainActivity.this);
            if (!folder.isDirectory() && !folder.mkdirs()) return false;
            File[] old = folder.listFiles();
            if (old != null) for (File f : old) f.delete();
            try (FileOutputStream out = new FileOutputStream(new File(folder, name))) { out.write(bytes); } catch (IOException e) { return false; }
            final Uri uri = ShareProvider.uri(name);
            runOnUiThread(() -> {
                try {
                    Intent send = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    send.setClipData(android.content.ClipData.newUri(getContentResolver(), name, uri));
                    startActivity(Intent.createChooser(send, "Share"));
                } catch (RuntimeException e) { notice("Could not share the file. Please try again."); }
            });
            return true;
        }
        @JavascriptInterface public boolean saveImage(String name, String base64) { return save(safeName(name, "deck-sim.png"), decode(base64), "image/png"); }
        @JavascriptInterface public boolean shareImage(String name, String base64) { return share(safeName(name, "deck-sim.png"), decode(base64), "image/png"); }
        @JavascriptInterface public boolean shareText(String name, String text) {
            return share(safeName(name, "deck-sim.txt"), text == null ? null : text.getBytes(StandardCharsets.UTF_8), name != null && name.endsWith(".csv") ? "text/csv" : "text/plain");
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.deckSimBack ? window.deckSimBack() : 'exit'", value -> { if ("\"exit\"".equals(value)) finish(); });
    }
    @Override protected void onDestroy() { if (web != null) { web.removeJavascriptInterface("DeckSimNative"); web.destroy(); web = null; } super.onDestroy(); }
}
