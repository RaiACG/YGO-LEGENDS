// Connects a DuelHost (duel-host.js) to the Godot duel screen. In the iOS app the page duel-link.html runs this in a web
// view behind the game (app-page.js); on a computer, tools/godot/duel_host.mjs runs it in Node.
//
// Received besides DuelHost's own messages:
//   {t:"hello", decks}             the screen (re)connected: answered with "ready" and, during a duel, where it stands
//   {t:"decks", decks}             the player's own decks changed: answered with "decks", the list of all decks
//   {t:"find", ...}                a search among all cards (card-finder.js): answered with "found"
//   {t:"read-deck", text}          a deck shared as text (deck-code.js): answered with "deck-read"
//   {t:"start", player, cpu, seed, first} a new duel, with deck ids from decks.js; first: who begins, 0 or 1
//   {t:"leave"}                    the player left the duel: forget it
//   {t:"card", code}               a card's text
//   {t:"run", action, ...}         the roguelike (campaign-host.js)
//   {t:"surrender"}                gives up the run's duel
import { loadPlan } from "../ai/pilots/plans.js";
import { MobileDuel } from "../engine/duel.js";
import { pythonCore } from "../python/python-core.js";
import { CampaignHost } from "./campaign-host.js";
import { CardFinder } from "./card-finder.js";
import { customDeck, DECK_LIMITS } from "./custom-decks.js";
import { DuelHost } from "./duel-host.js";
import { readDeckCode } from "./deck-code.js";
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
    content,
    artworks: added.artworks,
    finder: new CardFinder([...content.cards, ...added.cards]),
    decks: listDecks(
      content,
      new Map(cards.map((card) => [card.name, card.id])),
    ),
  };
}

// The campaign's Python, started when the roguelike is first opened. pyodide: the folder of the Pyodide files.
async function startPython(files, pyodide) {
  const python = pythonCore();
  await python.start({ indexURL: pyodide, fromBytes: true });
  python.files(files);
  return python;
}

// readJson(name) reads one of the game's data files, or one of the player's with its whole path; send(message) reaches the screen. Returns the function that takes
// the screen's messages.
export async function connectDuel(readJson, send, pyodide) {
  const {
    engine,
    decks: gameDecks,
    content,
    artworks,
    finder,
  } = await loadDuel(readJson);
  // What the screen needs to pick the duel up again after iOS closed the connection.
  let state = null;
  let last = null;
  const remember = (message) => {
    if (message.t === "step") state = message.state;
    last = message.t === "step" ? null : message;
    send(message);
    if (message.t === "over" && campaign.dueling)
      campaign.finish(message.winner);
  };
  const host = new DuelHost(engine, remember);
  const campaign = new CampaignHost({
    startPython: (files) => startPython(files, pyodide),
    readJson,
    content,
    host,
    send,
  });
  // The decks as the screen shows them, each with its strongest monsters (`cards`) and every picture a duel
  // with it needs (`all`).
  const attack = (id) => Number(engine.cards.get(id)?.atk) || 0;
  const show = (deck) => {
    const { main, extra } = deck;
    const all = [...new Set([...extra, ...main])].sort(
      (a, b) => attack(b) - attack(a),
    );
    return {
      ...deck,
      plan: undefined,
      size: main.length + extra.length,
      cards: all.slice(0, HIGHLIGHTS),
      all,
    };
  };
  const shownGameDecks = gameDecks.map(show);
  let ownDecks = [];
  const keepDecks = (saved = []) => {
    ownDecks = saved.map((deck) => customDeck(deck, engine.cards));
  };
  const shownDecks = () => [...ownDecks.map(show), ...shownGameDecks];
  const greet = () => {
    send({
      t: "ready",
      playing: !!state,
      version: replayVersion,
      decks: shownDecks(),
      filters: finder.filters,
      limits: DECK_LIMITS,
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
  const readDeck = async ({ text }) => {
    const { found, unknown } = await readDeckCode(text, engine.cards, artworks);
    const { main, extra } = customDeck(
      { main: found, extra: [] },
      engine.cards,
    );
    send({ t: "deck-read", main, extra, unknown });
  };
  let departures = 0;
  const leave = () => {
    departures++;
    if (campaign.dueling) campaign.pause();
    if (engine.h) engine.destroy();
    state = last = null;
    host.ask = null;
  };
  const report = (error) =>
    send({ t: "error", text: String(error?.message || error) });
  const start = async ({ player, cpu, seed, first }) => {
    leave();
    const find = (id) => {
      const deck = [...ownDecks, ...gameDecks].find((one) => one.id === id);
      if (!deck || deck.missing) throw Error(`Deck ${id} cannot duel.`);
      return deck;
    };
    const own = find(player),
      foe = find(cpu),
      starting = departures,
      plan = await loadPlan(foe.plan);
    if (starting === departures) host.start(own, foe, seed, plan, first);
  };
  return (message) => {
    try {
      if (message.t === "hello") {
        keepDecks(message.decks);
        greet();
      } else if (message.t === "decks") {
        keepDecks(message.decks);
        send({ t: "decks", decks: shownDecks() });
      } else if (message.t === "find")
        send({ t: "found", ...finder.find(message) });
      else if (message.t === "read-deck") readDeck(message).catch(report);
      else if (message.t === "start") start(message).catch(report);
      else if (message.t === "leave") leave();
      else if (message.t === "run") campaign.receive(message);
      else if (message.t === "surrender") campaign.surrender();
      else if (message.t === "card") describe(message.code);
      else {
        if (message.t === "answer") last = null;
        host.receive(message);
      }
    } catch (error) {
      report(error);
    }
  };
}
