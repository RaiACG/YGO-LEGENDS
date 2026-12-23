package com.shadowrun.game;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.net.Uri;
import android.util.AtomicFile;
import android.view.View;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

// The app's main screen (the launcher activity in AndroidManifest.xml, started by Android when the player opens the
// app): a full-screen WebView that runs the game. The game's web files are packed into the APK under assets/web and
// shown at https://appassets.androidplatform.net/ (see shouldInterceptRequest). The page talks to Android only
// through window.ShadowNative, which is the SaveStore class below (saving, exporting images and mods, vibration,
// frame rate, orientation, the update window).
/** Offline game container. Only bundled HTTPS-origin assets can access save storage. */
public final class MainActivity extends Activity {
    // The WebView that shows the game; set to null in onDestroy.
    private WebView web;
    private DualScreenCompanion dualScreen;
    // Request codes for startActivityForResult (any unique numbers); onActivityResult tells the answers apart. 4102
    // is used for both deck images and mod ZIPs (see pendingIsMod).
    private static final int SAVE_DECK_IMAGE = 4102;
    // The file bytes (a PNG or a mod ZIP) waiting for the system "save as" window to answer; only one export can wait
    // at a time.
    private byte[] pendingDeckImage;
    // What the save window was for: a deck image, or a mod ZIP from the Mod Manager (2026-12-01).
    private boolean pendingIsMod;
    // Request code of the file picker opened for a web page file input (see onShowFileChooser).
    private static final int PICK_FILE = 4103;
    // The player's own mods folder (user, 2026-12-10: "allow players to choose in which directory their mods are
    // installed"): the system folder picker (ACTION_OPEN_DOCUMENT_TREE) grants lasting read access to that folder; its
    // tree URI is kept in the "mods-folder" preferences and the game's mod-folder.js lists and reads it through the same
    // bridge calls as the app's own Mods folder. The answer goes to globalThis.__modsFolderPicked.
    private static final int PICK_MODS_FOLDER = 4104;
    // Replay files are written one after another on this thread (SaveStore.storeReplay); a replay's id is a SHA-256.
    private static final java.util.regex.Pattern replayName=java.util.regex.Pattern.compile("[a-f0-9]{64}");
    private static final java.util.concurrent.ExecutorService replayWriter=java.util.concurrent.Executors.newSingleThreadExecutor();
    // Preferences file "mods-folder"; its "tree" key holds the chosen mods folder's URI as text.
    private android.content.SharedPreferences modPrefs() { return getSharedPreferences("mods-folder",MODE_PRIVATE); }
    /** The chosen folder's tree URI while its read permission lasts, else null (the app's own folder is used). */
    private Uri modsTree() {
        final String saved=modPrefs().getString("tree",null);
        if(saved==null)return null;
        final Uri tree=Uri.parse(saved);
        for(android.content.UriPermission p:getContentResolver().getPersistedUriPermissions())
            if(p.getUri().equals(tree) && p.isReadPermission())return tree;
        return null;
    }
    /** A readable name for a chosen folder ("primary:Download/Mods" -> "Internal storage/Download/Mods"). */
    private static String treeName(Uri tree) {
        String id;
        try{id=android.provider.DocumentsContract.getTreeDocumentId(tree);}catch(IllegalArgumentException e){return tree.toString();}
        final int colon=id.indexOf(':');
        if(colon<0)return id;
        final String volume=id.substring(0,colon),rest=id.substring(colon+1);
        return ("primary".equals(volume)?"Internal storage":volume)+(rest.isEmpty()?"":"/"+rest);
    }
    // Gives the folder picker's answer to the page: a JSON text, or null when cancelled or failed. Runs on the UI
    // thread because evaluateJavascript needs it.
    private void modsFolderAnswer(String json) {
        runOnUiThread(() -> { if(web!=null)web.evaluateJavascript("globalThis.__modsFolderPicked&&globalThis.__modsFolderPicked("+json+")",null); });
    }
    // The WebView's waiting file chooser callback. It must always be answered (with null if nothing was chosen), or
    // the WebView ignores later file inputs.
    private ValueCallback<Uri[]> pendingFiles;
    // Shows a short pop-up message (Toast) for the result of saving, copying or picking.
    private void exportNotice(String text) { runOnUiThread(() -> android.widget.Toast.makeText(this,text,android.widget.Toast.LENGTH_LONG).show()); }
    // Answers from the system windows this activity opens: the mods folder picker, the file picker for web file
    // inputs, and the "save as" window for deck images and mod ZIPs.
    @Override protected void onActivityResult(int request,int result,android.content.Intent data) {
        super.onActivityResult(request,result,data);
        // Mods folder chosen: keep read access to it across app restarts (takePersistableUriPermission), release the
        // previously chosen folder, remember the new one and tell the page its readable name.
        if(request==PICK_MODS_FOLDER){
            if(result!=RESULT_OK || data==null || data.getData()==null){modsFolderAnswer("null");return;}
            final Uri tree=data.getData();
            try{
                getContentResolver().takePersistableUriPermission(tree,android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                final Uri old=modsTree();
                if(old!=null && !old.equals(tree))try{getContentResolver().releasePersistableUriPermission(old,android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(SecurityException ignored){}
                modPrefs().edit().putString("tree",tree.toString()).apply();
                modsFolderAnswer(new org.json.JSONObject().put("path",treeName(tree)).toString());
            }catch(SecurityException | org.json.JSONException e){modsFolderAnswer("null");}
            return;
        }
        // Hand the chosen file (or nothing) back to the page's file input.
        if(request==PICK_FILE){
            final ValueCallback<Uri[]> callback;
            synchronized(this){callback=pendingFiles;pendingFiles=null;}
            if(callback!=null)callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
            return;
        }
        // The "save as" window answered: write the waiting bytes to the chosen document. Done on a background thread
        // so the game does not freeze; "wt" opens it for writing and truncates it.
        if(request!=SAVE_DECK_IMAGE)return;
        final byte[] bytes;final boolean mod;
        synchronized(this){bytes=pendingDeckImage;pendingDeckImage=null;mod=pendingIsMod;pendingIsMod=false;}
        if(result!=RESULT_OK || data==null || data.getData()==null || bytes==null)return;
        final Uri uri=data.getData();
        new Thread(() -> {
            try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")) {
                if(out==null)throw new IOException("No output stream");
                out.write(bytes);out.flush();exportNotice(mod?"Mod saved.":"Image saved.");
            }catch(IOException | SecurityException e){exportNotice(mod?"Could not save the mod. Please try again.":"Could not save the image. Please try again.");}
        },"Deck-image-export").start();
    }
    @Override protected void onStart(){super.onStart();if(dualScreen!=null)dualScreen.start();}
    @Override protected void onStop(){if(dualScreen!=null)dualScreen.stop();super.onStop();}
    @Override protected void onDestroy(){if(dualScreen!=null){dualScreen.destroy();dualScreen=null;}synchronized(this){pendingDeckImage=null;}if(web!=null){web.removeJavascriptInterface("ShadowNative");web.stopLoading();web.destroy();web=null;}super.onDestroy();}

    // Made-up https host the game loads from. No network request is made for it: shouldInterceptRequest below answers
    // it from the APK's assets/web folder.
    private static final String HOST = "appassets.androidplatform.net";
    // Hosts a tapped link may open in an outside app: Discord invites and the Mod Maker (Mods window "Make a mod", 2026-12-09).
    private static final java.util.Set<String> OUTSIDE_LINKS = new java.util.HashSet<>(java.util.Arrays.asList("discord.gg", "mod-maker.ygo-rogue.pages.dev"));
    // True only for exactly https://appassets.androidplatform.net (no user name or password, default port): the one
    // address the WebView may show.
    private static boolean bundled(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getUserInfo()==null && (uri.getPort()==-1 || uri.getPort()==443);
    }
    /** Discord Dec 19 #34 (Jitna, Galaxy Note 10+ on Android 12; the same grey bars in GreatBabySas's Retroid photos):
        on Android 14 and older the game left grey or black bars where the status bar, the navigation bar and the camera
        cutout were. LAYOUT_STABLE alone keeps room for the hidden bars, and the default cutout mode keeps the game out of
        the cutout's strip. Android 15 draws edge to edge for this targetSdk anyway, which is why it looked right there.
        Now every version lays the game out over the whole screen, short-edge cutouts included; Settings › Display › Notch
        Space (env(safe-area-inset-*)) still keeps the buttons clear of the cutout. Applied again when the window gets
        focus back, because a dialog, the file picker or the share sheet can bring the bars back. */
    private void edgeToEdge() {
        final android.view.Window window=getWindow();
        if(android.os.Build.VERSION.SDK_INT>=30)window.setDecorFitsSystemWindows(false);
        final android.view.WindowManager.LayoutParams params=window.getAttributes();
        if(params.layoutInDisplayCutoutMode!=android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES){
            params.layoutInDisplayCutoutMode=android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(params);
        }
        window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean hasFocus) { super.onWindowFocusChanged(hasFocus); if(hasFocus)edgeToEdge(); }
    // Builds the WebView, locks it down and loads the game.
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        // If an update was just installed, delete the leftover downloaded APK from the cache (some phone makers block
        // the broadcast that normally does this).
        UpdateCleanupReceiver.clearInstalled(this);
        edgeToEdge();
        web = new WebView(this); setContentView(web);
        // A controller's D-pad focusing the view before any touch made Android draw its grey focus highlight over the
        // whole game (Discord, 2026-11-15). The game draws its own controller cursor.
        web.setDefaultFocusHighlightEnabled(false);
        // WebView settings. JavaScript and DOM storage (localStorage) are what the game needs; everything else that
        // could widen the attack surface is switched off: file and content access, opening extra windows,
        // geolocation, http content on the https page, third-party cookies and Chrome remote debugging. Safe Browsing
        // stays on.
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false); s.setSupportMultipleWindows(false);
        s.setGeolocationEnabled(false); s.setSafeBrowsingEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        WebView.setWebContentsDebuggingEnabled(false);
        // Let the game start music and sound without a tap first (it manages audio itself, see
        // suspendAudio/resumeAudio in onPause/onResume).
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        final SaveStore store=new SaveStore();
        web.addJavascriptInterface(store, "ShadowNative");
        // File inputs (save import, recovery files) need the app to open the picker; a bare WebChromeClient ignores them.
        // Any file type is offered because browsers save .json downloads with assorted MIME types; the game checks the contents.
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                synchronized(MainActivity.this){if(pendingFiles!=null)pendingFiles.onReceiveValue(null);pendingFiles=callback;}
                android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_GET_CONTENT).addCategory(android.content.Intent.CATEGORY_OPENABLE).setType("*/*");
                try{startActivityForResult(android.content.Intent.createChooser(intent,null),PICK_FILE);return true;}
                catch(android.content.ActivityNotFoundException e){synchronized(MainActivity.this){pendingFiles=null;}callback.onReceiveValue(null);exportNotice("No file picker is available on this device.");return true;}
            }
        });
        // Keeps the WebView on the bundled game: shouldOverrideUrlLoading decides what links may do and
        // shouldInterceptRequest serves the game's files from the APK.
        web.setWebViewClient(new WebViewClient() {
            // Called when the page navigates somewhere. Returning false lets the WebView load our own address; any
            // other link is refused (true), except that a tapped link to a host in OUTSIDE_LINKS opens in the phone's
            // browser or app.
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { if (r.isForMainFrame() && bundled(r.getUrl())) return false;
                if (r.isForMainFrame() && "https".equals(r.getUrl().getScheme()) && OUTSIDE_LINKS.contains(r.getUrl().getHost())) {
                    try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, r.getUrl())); } catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true; }
            // Serves each game file from the APK (assets/web/<path>; "/" means index.html) with a Content-Type picked
            // from the file extension. Requests to other https hosts return null so the WebView fetches them from the
            // network as usual (online rooms, mod downloads). Any other request to this app (a ".." or backslash in
            // the path, wrong scheme) gets a 404.
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                Uri uri=r.getUrl(); String path=uri.getPath();
                try {
                    if (!HOST.equals(uri.getHost()) && "https".equals(uri.getScheme())) return null;
                    // A ZIP of the mods folder (SaveStore.modsFolderFileUrl): streamed from the file, never held in memory.
                    if (bundled(uri) && path!=null && path.startsWith(MODS_FOLDER_PATH)) return store.modFileResponse(path.substring(MODS_FOLDER_PATH.length()));
                    if (!bundled(uri) || path==null || path.contains("..") || path.contains("\\")) throw new IOException("Blocked");
                    path=path.substring(1); if(path.isEmpty()) path="index.html";
                    String ext=path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
                    String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    // Android's extension table lacks these types or maps them differently, and the WebView rejects
                    // ES modules and WebAssembly sent with the wrong type.
                    if(ext.equals("js") || ext.equals("mjs")) mime="text/javascript";
                    if(ext.equals("wasm")) mime="application/wasm";
                    if(ext.equals("m4a")) mime="audio/mp4";
                    if(ext.equals("json")) mime="application/json";
                    if(mime==null) mime="application/octet-stream";
                    Map<String,String> headers=new HashMap<>();
                    // Safety headers on every file; HTML pages also forbid frames, plugins, <base> tags and form
                    // posts.
                    headers.put("X-Content-Type-Options","nosniff");headers.put("Referrer-Policy","no-referrer");
                    if(ext.equals("html"))headers.put("Content-Security-Policy","frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
                    return new WebResourceResponse(mime,"UTF-8",200,"OK",headers,getAssets().open("web/"+path));
                } catch(IOException e) { return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0])); }
            }
        });
        dualScreen = new DualScreenCompanion(this, web);
        // Start the game.
        web.loadUrl("https://"+HOST+"/index.html");
    }
    // Decodes base64 sent by the page into PNG bytes. Returns null when it is too long (over 16 million characters)
    // or the first 4 bytes are not the PNG signature (137, 'P', 'N', 'G').
    private static byte[] png(String base64) {
        if(base64==null || base64.length()>16000000)return null;
        final byte[] bytes;
        try{bytes=android.util.Base64.decode(base64,android.util.Base64.DEFAULT);}catch(IllegalArgumentException e){return null;}
        return bytes.length<8 || bytes[0]!=(byte)137 || bytes[1]!=80 || bytes[2]!=78 || bytes[3]!=71 ? null : bytes;
    }
    // Mod ZIPs exported from the Mod Manager (android/web/src/mods/mod-manager.js): up to about 96 MB, must start with "PK".
    private static byte[] zip(String base64) {
        if(base64==null || base64.length()>128000000)return null;
        final byte[] bytes;
        try{bytes=android.util.Base64.decode(base64,android.util.Base64.DEFAULT);}catch(IllegalArgumentException e){return null;}
        return bytes.length<22 || bytes[0]!=80 || bytes[1]!=75 ? null : bytes;
    }
    // Mods folder ZIPs reach the game as a stream at https://HOST/__mods-folder/<name> (Dec 12). Before, readModFile
    // handed over a whole ZIP as Base64 text: a large mod ran the app out of memory, which the game showed as "Java
    // exception was raised during method invocation" (tKwNw's Era card mods on Discord, Dec 11-12), so ZIPs over 64 MB
    // were refused. Streamed, a ZIP is read like one picked with "Install a mod...", up to the game's 2 GB limit.
    private static final String MODS_FOLDER_PATH="/__mods-folder/";
    private static final long MAX_MOD_BYTES=2L*1024*1024*1024;
    // The object the page sees as window.ShadowNative. Android runs each @JavascriptInterface method on a background
    // thread, never the UI thread, so anything that touches windows or views goes through runOnUiThread.
    public final class SaveStore {
        // The mods folder (user, 2026-12-07; the game's mod-folder.js): Android/data/com.shadowrun.game/files/Mods,
        // reachable from a PC over USB and from file managers that open Android/data. The game lists it at start and
        // installs each new ZIP once. Same README as the Windows and Linux apps' ModsFolder.cs.
        // Allowed mod file names: 1 to 120 characters without \ / : * ? " < > | or control characters, ending in .zip
        // or .ygomod (not case sensitive). Used for listing and for reading, so the page cannot ask for any other
        // file.
        private final java.util.regex.Pattern modName=java.util.regex.Pattern.compile("^[^\\\\/:*?\"<>|\\x00-\\x1f]{1,120}\\.(zip|ygomod)$",java.util.regex.Pattern.CASE_INSENSITIVE);
        // Text of the README.txt written into the mods folder.
        private static final String MODS_README="Yu-Gi-Oh! Rogue Duelist - mods folder\n\n"
            +"Put mod ZIP files (.zip) in this folder. The game installs new and changed ones the next time it starts, and\n"
            +"they show in the Mods window (the Mods icon under the Discord icon on the main menu).\n\n"
            +"- Mods with code (JavaScript, Python or Lua) are installed but stay off until you trust them in the Mods window.\n"
            +"- Removing a mod in the Mods window keeps it removed, even if its ZIP is still here. Put a newer ZIP here to\n"
            +"  install an update.\n"
            +"- Deleting a ZIP from this folder does not uninstall its mod: use Remove in the Mods window.\n"
            +"- ZIPs up to 2 GB are installed from here. A large one takes a minute or more: it is ready at the next start.\n"
            +"- While a mod is on, online rooms only match players with the same mods, and only global statistics are\n"
            +"  uploaded.\n\n"
            +"This folder is Android/data/com.shadowrun.game/files/Mods: connect the phone to a PC with USB to copy ZIPs\n"
            +"here, or use \"Install a mod...\" in the Mods window to pick a ZIP on the phone.\n\n"
            +"Make mods without code with the Mod Maker: https://mod-maker.ygo-rogue.pages.dev\n"
            +"How mods work: https://github.com/Thronior/ygo-rogue-duelist/tree/mod-maker/docs/modding\n";
        // The app's own mods folder: Mods inside the app's external files folder (internal storage if there is none).
        // Created on demand; its README.txt is rewritten whenever it differs from MODS_README.
        private File modsFolder() {
            File base=getExternalFilesDir(null);
            if(base==null)base=getFilesDir();
            final File dir=new File(base,"Mods");
            if(!dir.isDirectory() && !dir.mkdirs())return dir;
            final File readme=new File(dir,"README.txt");
            final byte[] text=MODS_README.getBytes(StandardCharsets.UTF_8);
            try{
                if(!readme.isFile() || readme.length()!=text.length || !Arrays.equals(java.nio.file.Files.readAllBytes(readme.toPath()),text))
                    try(FileOutputStream out=new FileOutputStream(readme)){out.write(text);}
            }catch(IOException ignored){}
            return dir;
        }
        /** The ZIPs of a chosen folder: {name, size, modified, id} (id: the document to read). */
        private List<String[]> treeFiles(Uri tree) {
            final List<String[]> out=new ArrayList<>();
            final Uri children=android.provider.DocumentsContract.buildChildDocumentsUriUsingTree(tree,android.provider.DocumentsContract.getTreeDocumentId(tree));
            final String[] columns={android.provider.DocumentsContract.Document.COLUMN_DOCUMENT_ID,android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                android.provider.DocumentsContract.Document.COLUMN_SIZE,android.provider.DocumentsContract.Document.COLUMN_LAST_MODIFIED,android.provider.DocumentsContract.Document.COLUMN_MIME_TYPE};
            try(android.database.Cursor c=getContentResolver().query(children,columns,null,null,null)){
                while(c!=null && c.moveToNext()){
                    final String name=c.getString(1);
                    if(name==null || android.provider.DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(4)) || !modName.matcher(name).matches())continue;
                    out.add(new String[]{name,String.valueOf(c.isNull(2)?0:c.getLong(2)),String.valueOf(c.isNull(3)?0:c.getLong(3)),c.getString(0)});
                }
            }
            Collections.sort(out,(a,b)->a[0].compareToIgnoreCase(b[0]));
            return out;
        }
        // Called by mod-folder.js and mod-loader.js: the mod ZIPs in the active folder as JSON {path, custom (true
        // for a chosen folder), files:[{name,size,modified}]}, at most 200. Uses the player's chosen folder if its
        // permission is still valid, else the app's own one. Returns the text "null" on failure.
        @JavascriptInterface public String modsFolderList() {
            final Uri tree=modsTree();
            if(tree!=null){
                try{
                    final org.json.JSONArray files=new org.json.JSONArray();
                    for(String[] f:treeFiles(tree)){
                        files.put(new org.json.JSONObject().put("name",f[0]).put("size",Long.parseLong(f[1])).put("modified",Long.parseLong(f[2])));
                        if(files.length()>=200)break;
                    }
                    return new org.json.JSONObject().put("path",treeName(tree)).put("custom",true).put("files",files).toString();
                }catch(org.json.JSONException | RuntimeException e){/* the folder is gone: the app's own one is listed */}
            }
            try{
                final File dir=modsFolder();
                final org.json.JSONArray files=new org.json.JSONArray();
                final File[] list=dir.listFiles();
                if(list!=null){
                    Arrays.sort(list,(a,b)->a.getName().compareToIgnoreCase(b.getName()));
                    for(File f:list){
                        if(!f.isFile() || !modName.matcher(f.getName()).matches())continue;
                        files.put(new org.json.JSONObject().put("name",f.getName()).put("size",f.length()).put("modified",f.lastModified()));
                        if(files.length()>=200)break;
                    }
                }
                return new org.json.JSONObject().put("path",dir.getAbsolutePath()).put("files",files).toString();
            }catch(org.json.JSONException | SecurityException e){return "null";}
        }
        // Called by mod-folder.js: the contents of one mod ZIP from the active folder as base64, or "" when the name
        // is not allowed, the file is missing, unreadable or larger than 64 MB.
        @JavascriptInterface public String readModFile(String name) {
            if(name==null || !modName.matcher(name).matches())return "";
            final Uri tree=modsTree();
            if(tree!=null){
                try{
                    for(String[] f:treeFiles(tree)){
                        if(!f[0].equals(name))continue;
                        if(Long.parseLong(f[1])>64L*1024*1024)return "";
                        final Uri doc=android.provider.DocumentsContract.buildDocumentUriUsingTree(tree,f[3]);
                        try(InputStream in=getContentResolver().openInputStream(doc);ByteArrayOutputStream out=new ByteArrayOutputStream()){
                            if(in==null)return "";
                            final byte[] buffer=new byte[65536];int n;long total=0;
                            while((n=in.read(buffer))>0){total+=n;if(total>64L*1024*1024)return "";out.write(buffer,0,n);}
                            return android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP);
                        }
                    }
                    return "";
                }catch(IOException | RuntimeException | OutOfMemoryError e){return "";}
            }
            // No chosen folder (or it is gone): read from the app's own mods folder.
            final File f=new File(modsFolder(),name);
            if(!f.isFile() || f.length()>64L*1024*1024)return "";
            try{return android.util.Base64.encodeToString(java.nio.file.Files.readAllBytes(f.toPath()),android.util.Base64.NO_WRAP);}
            catch(IOException | SecurityException | OutOfMemoryError e){return "";}
        }
        /** Where the game reads a mods folder ZIP as a stream (modFileResponse); "" for a name that is not a ZIP's. */
        @JavascriptInterface public String modsFolderFileUrl(String name) {
            return name!=null && modName.matcher(name).matches() ? "https://"+HOST+MODS_FOLDER_PATH+Uri.encode(name) : "";
        }
        /** The ZIP's bytes as they are read from the file (the chosen folder's document, or the app's own Mods folder). */
        WebResourceResponse modFileResponse(String name) {
            InputStream in=null;
            if(name!=null && modName.matcher(name).matches()){
                try{
                    final Uri tree=modsTree();
                    if(tree!=null){
                        for(String[] f:treeFiles(tree))
                            if(f[0].equals(name) && Long.parseLong(f[1])<=MAX_MOD_BYTES){in=getContentResolver().openInputStream(android.provider.DocumentsContract.buildDocumentUriUsingTree(tree,f[3]));break;}
                    }else{
                        final File f=new File(modsFolder(),name);
                        if(f.isFile() && f.length()<=MAX_MOD_BYTES)in=new FileInputStream(f);
                    }
                }catch(IOException | RuntimeException e){in=null;}
            }
            final Map<String,String> headers=new HashMap<>();
            headers.put("X-Content-Type-Options","nosniff");headers.put("Cache-Control","no-store");
            if(in==null)return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",headers,new ByteArrayInputStream(new byte[0]));
            return new WebResourceResponse("application/zip",null,200,"OK",headers,in);
        }
        /** "Change mods folder..." in the Mods window: the system folder picker; the answer comes through modsFolderAnswer. */
        @JavascriptInterface public boolean modsFolderChoose() {
            runOnUiThread(() -> {
                final android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT_TREE);
                intent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION|android.content.Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                try{startActivityForResult(intent,PICK_MODS_FOLDER);}
                catch(android.content.ActivityNotFoundException e){modsFolderAnswer("null");exportNotice("This device has no folder picker.");}
            });
            return true;
        }
        /** "Default mods folder": forgets the chosen folder; answers {path} of the app's own one. */
        @JavascriptInterface public String modsFolderReset() {
            final Uri tree=modsTree();
            if(tree!=null)try{getContentResolver().releasePersistableUriPermission(tree,android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(SecurityException ignored){}
            modPrefs().edit().remove("tree").apply();
            try{return new org.json.JSONObject().put("path",modsFolder().getAbsolutePath()).toString();}catch(org.json.JSONException e){return "null";}
        }
        /** Writes the PNG where ShareImageProvider serves it; only the latest image is kept. */
        private Uri shareableImage(String name,String base64) {
            final byte[] bytes=png(base64);
            if(bytes==null)return null;
            final String base=(name==null?"Image":name.replaceAll("[^a-zA-Z0-9 _.()-]","_"));
            final String filename=base.substring(0,Math.min(90,base.length()))+".png";
            final File folder=ShareImageProvider.directory(MainActivity.this);
            if(!folder.isDirectory() && !folder.mkdirs())return null;
            File[] old=folder.listFiles();
            if(old!=null)for(File f:old)f.delete();
            try(FileOutputStream out=new FileOutputStream(new File(folder,filename))){out.write(bytes);}catch(IOException e){return null;}
            return ShareImageProvider.uri(filename);
        }

        /** Puts the image on the clipboard, since the WebView cannot copy images itself. */
        @JavascriptInterface public boolean copyImage(String name,String base64) {
            final Uri uri=shareableImage(name,base64);
            if(uri==null)return false;
            runOnUiThread(() -> {
                try{
                    android.content.ClipData clip=android.content.ClipData.newUri(getContentResolver(),"Run card",uri);
                    ((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(clip);
                }catch(RuntimeException e){exportNotice("Could not copy the image. Please try again.");}
            });
            return true;
        }

        /** Older web builds call this: copy, then open the share sheet. */
        @JavascriptInterface public boolean shareImage(String name,String base64) {
            final Uri uri=shareableImage(name,base64);
            if(uri==null)return false;
            runOnUiThread(() -> {
                try{
                    android.content.ClipData clip=android.content.ClipData.newUri(getContentResolver(),"Run card",uri);
                    ((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(clip);
                    android.content.Intent send=new android.content.Intent(android.content.Intent.ACTION_SEND).setType("image/png").putExtra(android.content.Intent.EXTRA_STREAM,uri).addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    send.setClipData(clip);
                    startActivity(android.content.Intent.createChooser(send,"Share image"));
                }catch(RuntimeException e){exportNotice("Could not share the image. Please try again.");}
            });
            return true;
        }

        // Called by save-deck-image.js and cloud-save-ui.js: opens the system "save as" window
        // (ACTION_CREATE_DOCUMENT) for a PNG. The bytes wait in pendingDeckImage until onActivityResult writes them.
        // Returns false when the data is not a PNG or another export is waiting. The file name is cleaned to safe
        // characters and cut to 100.
        @JavascriptInterface public boolean saveDeckImage(String name,String base64) {
            final byte[] bytes=png(base64);
            if(bytes==null)return false;
            synchronized(MainActivity.this){if(pendingDeckImage!=null)return false;pendingDeckImage=bytes;pendingIsMod=false;}
            final String filename=(name==null?"Deck.png":name.replaceAll("[^a-zA-Z0-9 _.()-]","_")).substring(0,Math.min(100,name==null?8:name.length()));
            runOnUiThread(() -> {
                try{
                    android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(android.content.Intent.CATEGORY_OPENABLE);intent.setType("image/png");
                    intent.putExtra(android.content.Intent.EXTRA_TITLE,filename);startActivityForResult(intent,SAVE_DECK_IMAGE);
                }catch(android.content.ActivityNotFoundException | SecurityException e){synchronized(MainActivity.this){pendingDeckImage=null;}exportNotice("No app is available to save this image.");}
            });
            return true;
        }

        // Called by mod-manager.js to export a mod ZIP: the same flow as saveDeckImage (same waiting slot and request
        // code, with pendingIsMod set and the type application/zip).
        @JavascriptInterface public boolean saveModFile(String name,String base64) {
            final byte[] bytes=zip(base64);
            if(bytes==null)return false;
            synchronized(MainActivity.this){if(pendingDeckImage!=null)return false;pendingDeckImage=bytes;pendingIsMod=true;}
            final String clean=name==null?"Mod.zip":name.replaceAll("[^a-zA-Z0-9 _.()-]","_");
            final String filename=clean.substring(0,Math.min(100,clean.length()));
            runOnUiThread(() -> {
                try{
                    android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(android.content.Intent.CATEGORY_OPENABLE);intent.setType("application/zip");
                    intent.putExtra(android.content.Intent.EXTRA_TITLE,filename);startActivityForResult(intent,SAVE_DECK_IMAGE);
                }catch(android.content.ActivityNotFoundException | SecurityException e){synchronized(MainActivity.this){pendingDeckImage=null;pendingIsMod=false;}exportNotice("No app is available to save this mod.");}
            });
            return true;
        }

        // Text of the README.txt written into the Replays folder.
        private static final String REPLAYS_README="Yu-Gi-Oh! Rogue Duelist - replays folder\n\n"
            +"The game saves each duel here as a .json file and keeps the newest 100. Copy a file somewhere else to keep it\n"
            +"for longer. To stop saving duels, turn off Settings > Replays & Stats > Save Replays on This Device.\n\n"
            +"This folder is Android/data/com.shadowrun.game/files/Replays: connect the phone to a PC with USB to copy files\n"
            +"from it. Uninstalling the game deletes this folder.\n";
        // Called by replays.js (keepReplayFile) each time a duel is saved: its replay as Base64 gzip JSON, written as
        // <id>.json into the app's Replays folder like the Windows and Linux apps do. The work runs on replayWriter, in
        // order, so the game never waits for the disk. Returns false for an invalid name or data.
        @JavascriptInterface public boolean storeReplay(String id,String base64) {
            if(id==null || !replayName.matcher(id).matches() || base64==null || base64.length()>4000000)return false;
            replayWriter.execute(() -> {
                try{
                    File root=getExternalFilesDir(null);
                    if(root==null)root=getFilesDir();
                    ReplayFiles.store(new File(root,"Replays"),id,android.util.Base64.decode(base64,android.util.Base64.DEFAULT),REPLAYS_README);
                }catch(IOException | RuntimeException e){android.util.Log.w("Replays","Replay file not written",e);}
            });
            return true;
        }

        // Called by juice.js (buzz) when the vibration effect is on: one short buzz, limited to 1-200 ms. Needs the
        // VIBRATE permission declared in AndroidManifest.xml.
        @JavascriptInterface public void vibrate(int ms) {
            android.os.Vibrator vibrator=getSystemService(android.os.Vibrator.class);
            if(vibrator!=null)vibrator.vibrate(android.os.VibrationEffect.createOneShot(Math.max(1,Math.min(ms,200)),android.os.VibrationEffect.DEFAULT_AMPLITUDE));
        }

        /** Settings FPS Cap (30-120): asks for the fastest display mode at or below the cap, at the current resolution.
            A display that never runs faster than the cap keeps the system's own choice. frame-cap.js caps the rest. */
        @JavascriptInterface public void setFrameRateCap(int fps) {
            final int cap=Math.max(30,Math.min(120,fps));
            runOnUiThread(() -> {
                try{
                    android.view.Display display=getWindow().getDecorView().getDisplay();
                    if(display==null)return;
                    android.view.Display.Mode current=display.getMode(),best=null,lowest=null;
                    float fastest=0;
                    for(android.view.Display.Mode m:display.getSupportedModes()){
                        if(m.getPhysicalWidth()!=current.getPhysicalWidth()||m.getPhysicalHeight()!=current.getPhysicalHeight())continue;
                        fastest=Math.max(fastest,m.getRefreshRate());
                        if(lowest==null||m.getRefreshRate()<lowest.getRefreshRate())lowest=m;
                        if(m.getRefreshRate()<=cap+0.5f&&(best==null||m.getRefreshRate()>best.getRefreshRate()))best=m;
                    }
                    if(best==null)best=lowest;
                    android.view.WindowManager.LayoutParams params=getWindow().getAttributes();
                    final int mode=best==null||fastest<=cap+0.5f?0:best.getModeId();
                    if(params.preferredDisplayModeId==mode)return;
                    params.preferredDisplayModeId=mode;getWindow().setAttributes(params);
                }catch(RuntimeException ignored){}
            });
        }

        /** Settings Display "Screen Orientation" (TheGamer3000, itch.io; user 2026-11-22, app only): auto follows the phone
            as before (the manifest's fullUser); portrait and landscape still turn 180° when the phone's own rotation allows. */
        @JavascriptInterface public void setOrientation(String mode) {
            final int orientation="portrait".equals(mode)?android.content.pm.ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT
                :"landscape".equals(mode)?android.content.pm.ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE
                :android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_USER;
            runOnUiThread(() -> { if(getRequestedOrientation()!=orientation)setRequestedOrientation(orientation); });
        }

        /** Main menu close button (Discord, 2026-11-16): saves are already written, so the app just closes. */
        @JavascriptInterface public void quit() {
            runOnUiThread(MainActivity.this::finishAndRemoveTask);
        }

        // Called by mobile.js from the update button: opens the update window (UpdateActivity), which picks its text
        // language from the phone.
        @JavascriptInterface public void openUpdate() {
            runOnUiThread(() -> startActivity(new android.content.Intent(MainActivity.this, UpdateActivity.class)));
        }

        /** The game's language picks the update window's text and, for Chinese, GitHub mirrors first (Discord, 2026-11-21). */
        @JavascriptInterface public void openUpdateIn(String language) {
            String code = language != null && language.matches("[a-z]{2}") ? language : "en";
            runOnUiThread(() -> startActivity(new android.content.Intent(MainActivity.this, UpdateActivity.class).putExtra("language", code)));
        }

        // The whole save is one JSON text (limited to 16 million characters) in campaign.json inside the app's
        // private files folder. AtomicFile writes a new copy and swaps it in only when complete, so a crash during
        // saving cannot damage the old save.
        private final AtomicFile file = new AtomicFile(new File(getFilesDir(), "campaign.json"));
        // Called by mobile.js at start: the saved JSON text, or "{}" when there is no save yet.
        @JavascriptInterface public synchronized String load() {
            try { return new String(file.readFully(), StandardCharsets.UTF_8); } catch(IOException e) { return "{}"; }
        }
        // Called by mobile.js to save. Returns false when the text is missing, too long or cannot be written; the
        // page then shows its save-failed message.
        @JavascriptInterface public synchronized boolean store(String data) {
            if(data==null || data.length()>16000000) return false;
            FileOutputStream out=null;
            try { out=file.startWrite(); out.write(data.getBytes(StandardCharsets.UTF_8)); file.finishWrite(out); return true; }
            catch(IOException e) { if(out!=null)file.failWrite(out); return false; }
        }
    }
    // The phone's Back button or gesture is passed to the game (window.androidBack in mobile.js) instead of closing
    // the app; the game decides what Back does.
    @Override public void onBackPressed() { web.evaluateJavascript("window.androidBack && window.androidBack()",null); }
    // App goes to the background: stop the game's audio (suspendAudio in mobile.js) and pause the WebView.
    @Override protected void onPause() { web.evaluateJavascript("window.suspendAudio && window.suspendAudio()",null); web.onPause(); super.onPause(); }
    // Back in the foreground: resume the WebView and the game's audio (resumeAudio in mobile.js).
    @Override protected void onResume() { super.onResume(); if(web!=null){web.onResume();web.evaluateJavascript("window.resumeAudio && window.resumeAudio()",null);} }
}
