// The iOS app: the web build (tools/build_pwa.py) in a full-screen web view. .github/workflows/ios-ipa.yml compiles it.
import SwiftUI
import UniformTypeIdentifiers
import WebKit

// Address the game runs under. Saves belong to it: changing it loses them.
private let gameScheme = "app"
private let gameURL = URL(string: "\(gameScheme)://game/index.html")!

// Serves the bundled web build as app://game/... Card pictures shown on screen are the high-definition scans, downloaded
// once and kept; without internet a card shows the small picture in the app, if it has one.
final class GameFiles: NSObject, WKURLSchemeHandler {
    private static let cardFolder = "assets/cards/"
    private static let cardPictures = URL(string: "https://images.ygoprodeck.com/images/cards/")!
    private static let okStatus = 200
    private static let partialStatus = 206
    private static let missingStatus = 404
    // How long a card shown on screen may wait for its scan before the small picture is used.
    private static let downloadLimit: TimeInterval = 5
    // After a failed download, how long cards with a small picture use it without trying again.
    private static let retryPause: TimeInterval = 30

    private let root = Bundle.main.bundleURL.appendingPathComponent("web")
    private let saved = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
    // Tasks still waiting for a download: the web view forbids answering one it has stopped.
    private var waiting = Set<ObjectIdentifier>()
    // Cards whose own picture is right and the official scan is not (keep-pictures.json: changed text or art).
    private let keepOwn: Set<Int>
    private var retryAfter = Date.distantPast

    override init() {
        let list = Bundle.main.url(forResource: "keep-pictures", withExtension: "json")!
        keepOwn = Set(try! JSONDecoder().decode([Int].self, from: Data(contentsOf: list)))
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let path = String(task.request.url!.path.dropFirst())
        let file = root.appendingPathComponent(path.isEmpty ? "index.html" : path)
        let own = try? Data(contentsOf: file, options: .mappedIfSafe)
        if path.hasPrefix(Self.cardFolder), own == nil || wantsScan(task.request, file) {
            download(task, file, own: own)
        } else {
            reply(task, file, own)
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        waiting.remove(ObjectIdentifier(task))
    }

    // Only pictures being drawn: at startup the game reads every card's file with fetch(), which must stay local.
    private func wantsScan(_ request: URLRequest, _ file: URL) -> Bool {
        guard let card = Int(file.deletingPathExtension().lastPathComponent), !keepOwn.contains(card) else {
            return false
        }
        return request.value(forHTTPHeaderField: "Accept")?.contains("image/") == true
    }

    private func download(_ task: WKURLSchemeTask, _ file: URL, own: Data?) {
        let copy = saved.appendingPathComponent("card-" + file.lastPathComponent)
        if let data = try? Data(contentsOf: copy) { return reply(task, file, data) }
        if own != nil, retryAfter > Date() { return reply(task, file, own, standIn: true) }
        let id = ObjectIdentifier(task)
        waiting.insert(id)
        let source = Self.cardPictures.appendingPathComponent(file.lastPathComponent)
        let request = URLRequest(url: source, timeoutInterval: Self.downloadLimit)
        URLSession.shared.dataTask(with: request) { data, response, _ in
            let picture = (response as? HTTPURLResponse)?.statusCode == Self.okStatus ? data : nil
            try? picture?.write(to: copy, options: .atomic)
            DispatchQueue.main.async {
                if response == nil { self.retryAfter = Date().addingTimeInterval(Self.retryPause) }
                if self.waiting.remove(id) != nil { self.reply(task, file, picture ?? own, standIn: picture == nil) }
            }
        }.resume()
    }

    // standIn: a small picture used for now, which the page should ask for again.
    private func reply(_ task: WKURLSchemeTask, _ file: URL, _ data: Data?, standIn: Bool = false) {
        var status = data == nil ? Self.missingStatus : Self.okStatus
        var body = data ?? Data()
        var headers = [
            "Content-Type": Self.contentType(file),
            "Access-Control-Allow-Origin": "*",
            "Accept-Ranges": "bytes",
        ]
        if standIn { headers["Cache-Control"] = "no-store" }
        // Music and video players ask for parts of a file.
        if let data, let range = Self.range(task.request, size: data.count) {
            status = Self.partialStatus
            body = data.subdata(in: range)
            headers["Content-Range"] = "bytes \(range.lowerBound)-\(range.upperBound - 1)/\(data.count)"
        }
        headers["Content-Length"] = "\(body.count)"
        task.didReceive(
            HTTPURLResponse(
                url: task.request.url!, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(body)
        task.didFinish()
    }

    private static func contentType(_ file: URL) -> String {
        switch file.pathExtension {
        case "js", "mjs": return "text/javascript"
        case "wasm": return "application/wasm"
        default:
            return UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
    }

    // The bytes a "Range: bytes=first-last" header asks for; nil without one (or when it makes no sense).
    private static func range(_ request: URLRequest, size: Int) -> Range<Int>? {
        guard let header = request.value(forHTTPHeaderField: "Range"), header.hasPrefix("bytes=") else { return nil }
        let ends = header.dropFirst("bytes=".count).split(separator: "-", omittingEmptySubsequences: false)
        guard ends.count == 2, let first = Int(ends[0]), first < size else { return nil }
        let last = min(Int(ends[1]) ?? size - 1, size - 1)
        return first <= last ? first..<(last + 1) : nil
    }
}

// What a browser does around the page: questions, links to other sites, saved files and recovery.
final class GameBrowser: NSObject, WKUIDelegate, WKNavigationDelegate, WKDownloadDelegate {
    private var downloads: [ObjectIdentifier: URL] = [:]

    private func present(_ controller: UIViewController, over view: WKWebView?) {
        var top = view?.window?.rootViewController
        while let next = top?.presentedViewController { top = next }
        top?.present(controller, animated: true)
    }

    // alert() and confirm()
    func webView(
        _ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void
    ) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, over: webView)
    }

    func webView(
        _ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void
    ) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, over: webView)
    }

    // Links that open a new tab go to Safari (or the app they belong to).
    func webView(
        _ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
        for action: WKNavigationAction, windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if let url = action.request.url, url.scheme == "https" { UIApplication.shared.open(url) }
        return nil
    }

    func webView(
        _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        decisionHandler(action.shouldPerformDownload ? .download : .allow)
    }

    // Save backups and deck pictures: written to a temporary file, then offered in the share sheet.
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(
        _ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
        completionHandler: @escaping (URL?) -> Void
    ) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent(suggestedFilename)
        downloads[ObjectIdentifier(download)] = file
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        if let view = download.webView {
            // Wide screens show the sheet as a bubble, which needs a place to point at.
            share.popoverPresentationController?.sourceView = view
            share.popoverPresentationController?.sourceRect = CGRect(
                x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
            share.popoverPresentationController?.permittedArrowDirections = []
        }
        present(share, over: download.webView)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads.removeValue(forKey: ObjectIdentifier(download))
    }

    // iOS may end the page's process to free memory while the app is in the background; saves are already stored.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: gameURL))
    }
}

struct GameView: UIViewRepresentable {
    // Everything ships in the app: no "Download the app" button (pwa.css) and no question about preloading
    // (startup-choice.js).
    private static let appMarks = """
        document.documentElement.dataset.desktopApp = "true";
        document.documentElement.dataset.offlineReady = "true";
        """

    func makeCoordinator() -> GameBrowser { GameBrowser() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(GameFiles(), forURLScheme: gameScheme)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.addUserScript(
            WKUserScript(source: Self.appMarks, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if PROBE
            Probe.install(config)
        #endif
        let view = WKWebView(frame: .zero, configuration: config)
        view.uiDelegate = context.coordinator
        view.navigationDelegate = context.coordinator
        view.isOpaque = false
        view.backgroundColor = .black
        // The page fills the whole screen and keeps clear of the camera and corners itself (--safe-* in the styles).
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.isScrollEnabled = false
        if #available(iOS 16.4, *) { view.isInspectable = true }
        view.load(URLRequest(url: gameURL))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}
}

@main struct LegendsApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color.black.ignoresSafeArea())
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)
        }
    }
}
