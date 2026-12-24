// Simulator test build only (-D PROBE, ios-ipa.yml): prints what the page measures and any script error as "PROBE ..." lines.
import WebKit

final class Probe: NSObject, WKScriptMessageHandler {
    // A card outside the pool: its picture must arrive through GameFiles' download.
    private static let script = """
        const send = (kind, value) => webkit.messageHandlers.probe.postMessage(kind + " " + JSON.stringify(value));
        addEventListener("error", (e) => send(e.message ? "error" : "missing file", e.message || String(e.target?.src || e.target?.href)), true);
        addEventListener("unhandledrejection", (e) => send("rejection", String(e.reason?.stack || e.reason)));
        const measure = () => {
          const box = document.createElement("div");
          box.style.cssText = "position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
          document.body.append(box);
          const safe = getComputedStyle(box).padding;
          box.remove();
          send("size", { page: [innerWidth, innerHeight], screen: [screen.width, screen.height], dpr: devicePixelRatio, safe,
            overflow: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight],
            secure: isSecureContext, title: !!document.querySelector(".menu-row, .menu-card"),
            loading: document.querySelector("#loading-status")?.textContent });
          if (!drawnToken && document.querySelector(".menu-row, .menu-card")) checkTokenPicture();
        };
        // Lamp Token has no scan anywhere: the game must draw it (all-cards.js drawMissingPictures).
        let drawnToken = null;
        const checkTokenPicture = () => {
          drawnToken = new Image();
          drawnToken.onload = () => send("token picture", drawnToken.src.slice(0, 20));
          drawnToken.hidden = true;
          document.body.append(drawnToken);
          drawnToken.src = "assets/cards/35834120.jpg";
        };
        setInterval(measure, 10000);
        addEventListener("resize", () => setTimeout(measure, 500));
        addEventListener("load", () => {
          const picture = new Image();
          picture.onload = () => send("card picture", [picture.naturalWidth, picture.naturalHeight]);
          picture.src = "assets/cards/26534688.jpg";
          // One of the game's own cards (Dark Magician): on screen it must be the high-definition scan.
          const scan = new Image();
          scan.onload = () => send("scan of a pool card", scan.naturalWidth);
          scan.src = "assets/cards/46986414.jpg";
          const music = new Audio();
          music.oncanplay = () => send("audio", music.duration);
          music.src = "sound/draw.wav";
        });
        """

    static func install(_ config: WKWebViewConfiguration) {
        config.userContentController.add(Probe(), name: "probe")
        config.userContentController.addUserScript(
            WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        print("PROBE", message.body)
        fflush(stdout)
    }
}
