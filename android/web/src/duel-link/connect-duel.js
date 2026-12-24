// Connects a DuelHost (duel-host.js) to the Godot duel screen. In the iOS app the page duel-link.html runs this in a web
// view behind the game (app-page.js); on a computer, tools/godot/duel_host.mjs runs it in Node.
//
// Received besides DuelHost's own messages:
//   {t:"hello"}                    the screen (re)connected: answered with "ready" and, during a duel, where it stands
//   {t:"start", player, cpu, seed} a new duel, with deck names from decks.js
//   {t:"card", code}               a card's text
import { MobileDuel } from "../engine/duel.js";
import { DuelHost } from "./duel-host.js";
import { deckCards, DECKS } from "./decks.js";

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

// readJson(name) reads one of the game's data files; send(message) reaches the screen. Returns the function that takes
// the screen's messages.
export async function connectDuel(readJson, send) {
  const { engine, byName } = await loadDuel(readJson);
  // What the screen needs to pick the duel up again after iOS closed the connection.
  let state = null;
  let last = null;
  const remember = (message) => {
    if (message.t === "step") state = message.state;
    last = message.t === "step" ? null : message;
    send(message);
  };
  const host = new DuelHost(engine, remember);
  const greet = () => {
    send({
      t: "ready",
      playing: !!state,
      decks: Object.entries(DECKS).map(([id, { title }]) => ({ id, title })),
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
  const start = ({ player, cpu, seed }) => {
    if (engine.h) engine.destroy();
    state = last = null;
    host.start(deckCards(player, byName), deckCards(cpu, byName), seed);
  };
  return (message) => {
    try {
      if (message.t === "hello") greet();
      else if (message.t === "start") start(message);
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
