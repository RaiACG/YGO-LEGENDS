// The rules engine inside the iOS duel app: duel-link.html loads this in a web view that sits behind the Godot screen.
// tools/godot/ios/DuelEngine.mm carries the messages, one JSON text each: out through the "duel" message handler, in
// through duelMessage().
import { connectDuel } from "./connect-duel.js";

const native = webkit.messageHandlers.duel;
// The player's own files, asked for with their whole path, come from /documents (DuelEngine.mm).
const OWN_FILES = "documents";
const readJson = async (name) =>
  (await fetch(name.startsWith("/") ? OWN_FILES + name : name)).json();
const PYODIDE = new URL("pyodide/", location.href).href;

connectDuel(
  readJson,
  (message) => native.postMessage(JSON.stringify(message)),
  PYODIDE,
).then(
  (receive) => {
    globalThis.duelMessage = (text) => receive(JSON.parse(text));
    // The native side now connects to the screen, whose first message is "hello".
    native.postMessage("loaded");
  },
  (error) => native.postMessage(`failed ${error?.stack || error}`),
);
