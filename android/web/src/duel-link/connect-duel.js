// Connects a DuelHost (duel-host.js) to the Godot duel screen. In the iOS app the page duel-link.html runs this in a web
// view behind the game (app-page.js); on a computer, tools/godot/duel_host.mjs runs it in Node.
//
// Received besides DuelHost's own messages:
//   {t:"hello"}                    the screen (re)connected: answered with "ready" and, during a duel, where it stands
//   {t:"start", player, cpu, seed} a new duel, with deck ids from decks.js
//   {t:"leave"}                    the player left the duel: forget it
//   {t:"card", code}               a card's text
import { MobileDuel } from "../engine/duel.js";
import { DuelHost } from "./duel-host.js";
import { listDecks } from "./decks.js";
import { replayVersion } from "../generated/replay-version.js";

// How many of a deck's cards the screen shows when choosing one.
const HIGHLIGHTS = 8;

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
    decks: listDecks(
      content,
      new Map(cards.map((card) => [card.name, card.id])),
    ),
  };
}

// readJson(name) reads one of the game's data files; send(message) reaches the screen. Returns the function that takes
// the screen's messages.
export async function connectDuel(readJson, send) {
  const { engine, decks } = await loadDuel(readJson);
  // What the screen needs to pick the duel up again after iOS closed the connection.
  let state = null;
  let last = null;
  const remember = (message) => {
    if (message.t === "step") state = message.state;
    last = message.t === "step" ? null : message;
    send(message);
  };
  const host = new DuelHost(engine, remember);
  // The decks as the screen shows them, each with its strongest monsters (`cards`) and every picture a duel
  // with it needs (`all`).
  const attack = (id) => Number(engine.cards.get(id)?.atk) || 0;
  const shown = decks.map(({ id, title, subtitle, ace, main, extra }) => {
    const all = [...new Set([...extra, ...main])].sort(
      (a, b) => attack(b) - attack(a),
    );
    return {
      id,
      title,
      subtitle,
      ace,
      size: main.length + extra.length,
      cards: all.slice(0, HIGHLIGHTS),
      all,
    };
  });
  const greet = () => {
    send({
      t: "ready",
      playing: !!state,
      version: replayVersion,
      decks: shown,
    });
    if (state) send({ t: "step", events: [], state });
    if (last) send(last);
  };
  // Card text for the screen's card panel, asked for by id.
  const describe = (code) => {
    const card = engine.cards.get(code);
    const monster = card?.type.includes("Monster");
    send({
      t: "card",
      code,
      name: card?.name || "",
      text: card?.desc || "",
      kind: [card?.race, card?.type].filter(Boolean).join(" · "),
      attribute: card?.attribute || "",
      level: card?.level || 0,
      atk: monster ? card.atk : null,
      def: monster ? card.defense : null,
    });
  };
  const leave = () => {
    if (engine.h) engine.destroy();
    state = last = null;
    host.ask = null;
  };
  const start = ({ player, cpu, seed }) => {
    leave();
    const find = (id) => decks.find((deck) => deck.id === id);
    host.start(find(player), find(cpu), seed);
  };
  return (message) => {
    try {
      if (message.t === "hello") greet();
      else if (message.t === "start") start(message);
      else if (message.t === "leave") leave();
      else if (message.t === "card") describe(message.code);
      else {
        if (message.t === "answer") last = null;
        host.receive(message);
      }
    } catch (error) {
      send({ t: "error", text: String(error?.message || error) });
    }
  };
}
