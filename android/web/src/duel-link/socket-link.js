// Connects a DuelHost (duel-host.js) to the Godot duel screen, which listens on a WebSocket on this device.
// In the iOS app the page duel-link.html runs this in a web view behind the game; on a computer,
// tools/godot/duel_host.mjs runs it in Node.
//
// Received besides DuelHost's own messages: {t:"start", player, cpu, seed} with deck names from decks.js.
import { MobileDuel } from "../engine/duel.js";
import { DuelHost } from "./duel-host.js";
import { deckCards, DECKS } from "./decks.js";

export const DEFAULT_PORT = 47811;
const RETRY_MS = 300;

// readJson(name): one of the game's data files, parsed.
async function loadDuel(readJson) {
  const [content, added, data, scripts] = await Promise.all(
    ["content.json", "all-cards.json", "engine-data.json", "scripts.json"].map(
      readJson,
    ),
  );
  const cards = [
    ...content.cards,
    ...content.tokenCards,
    ...added.cards,
    ...added.tokens,
  ];
  const engine = await new MobileDuel(cards).init([data, scripts]);
  return {
    engine,
    byName: new Map(cards.map((card) => [card.name, card.id])),
  };
}

// Connects, retrying until the screen listens.
function open(url) {
  return new Promise((resolve) => {
    const attempt = () => {
      const socket = new WebSocket(url);
      socket.onopen = () => resolve(socket);
      socket.onerror = () => setTimeout(attempt, RETRY_MS);
    };
    attempt();
  });
}

export async function connectDuel(readJson, port = DEFAULT_PORT) {
  const [{ engine, byName }, socket] = await Promise.all([
    loadDuel(readJson),
    open(`ws://127.0.0.1:${port}`),
  ]);
  const send = (message) => socket.send(JSON.stringify(message));
  const host = new DuelHost(engine, send);
  // Card text for the screen's card panel, asked for by id.
  const describe = (code) => {
    const card = engine.cards.get(code);
    send({
      t: "card",
      code,
      name: card?.name || "",
      text: card?.desc || "",
      kind: [card?.race, card?.type].filter(Boolean).join(" · "),
      attribute: card?.attribute || "",
      level: card?.level || 0,
      atk: card?.atk ?? null,
      def: card?.defense ?? null,
    });
  };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    try {
      if (message.t === "start") {
        if (engine.h) engine.destroy();
        host.start(
          deckCards(message.player, byName),
          deckCards(message.cpu, byName),
          message.seed,
        );
      } else if (message.t === "card") describe(message.code);
      else host.receive(message);
    } catch (error) {
      send({ t: "error", text: String(error?.message || error) });
    }
  };
  send({
    t: "ready",
    decks: Object.entries(DECKS).map(([id, { title }]) => ({ id, title })),
  });
  return socket;
}
