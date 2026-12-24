// The rules engine and CPU for the Godot duel screen when it runs on a computer: node tools/godot/duel_host.mjs [port]
// (in the iOS app a web view does this). Start it before or after the screen; it waits until the screen listens.
import { readFile } from "node:fs/promises";
import {
  connectDuel,
  DEFAULT_PORT,
} from "../../android/web/src/duel-link/socket-link.js";

const PUBLIC = new URL("../../android/web/public/", import.meta.url);
const readJson = async (name) =>
  JSON.parse(await readFile(new URL(name, PUBLIC), "utf8"));

const socket = await connectDuel(
  readJson,
  Number(process.argv[2]) || DEFAULT_PORT,
);
socket.onclose = () => process.exit(0);
