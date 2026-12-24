// The rules engine and CPU for the Godot duel screen when it runs on a computer: node tools/godot/duel_host.mjs
// (in the iOS app a web view does this). Start it before or after the screen; it waits until the screen listens.
import { readFile } from "node:fs/promises";
import { connect } from "node:net";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { connectDuel } from "../../android/web/src/duel-link/connect-duel.js";

// Where scripts/link.gd listens: JSON messages, one per line.
const PORT = 47811;
const RETRY_MS = 300;
const PUBLIC = new URL("../../android/web/public/", import.meta.url);
const PYODIDE = new URL("../../android/web/pyodide/", import.meta.url);
const readJson = async (name) =>
  JSON.parse(await readFile(new URL(name, PUBLIC), "utf8"));

// Pyodide's start-up reads its files with fetch, which Node only offers for the network.
globalThis.fetch = async (file) =>
  new Response(await readFile(String(file).split("?")[0]));

let socket = null;
const receive = await connectDuel(
  readJson,
  (message) => socket.write(`${JSON.stringify(message)}\n`),
  fileURLToPath(PYODIDE),
);

function open() {
  socket = connect(PORT, "127.0.0.1");
  // An error (the screen is not there yet) also closes the socket, which tries again.
  createInterface({ input: socket })
    .on("line", (line) => receive(JSON.parse(line)))
    .on("error", () => {});
  socket.on("error", () => {});
  socket.on("close", () => setTimeout(open, RETRY_MS));
}
open();
