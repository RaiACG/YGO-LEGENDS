// Free Duels on the Godot screen: finding any card (card-finder.js) and duelling with decks the player built
// (custom-decks.js), through the messages the screen sends.
import fs from "node:fs";
import { beforeAll, expect, test, vi } from "vitest";
import { PAGE } from "../../android/web/src/duel-link/card-finder.js";
import { connectDuel } from "../../android/web/src/duel-link/connect-duel.js";

const LOAD_TIMEOUT = 60000;
const BLUE_EYES = 89631139;
const DECODE_TALKER = 1861629;
const LUSTER_SOLDIER = 5405694;
const readJson = async (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));

const heard = {};
let receive;
const ask = (message, answer) => {
  delete heard[answer];
  receive(message);
  return heard[answer];
};
const find = (wish) => ask({ t: "find", ...wish }, "found");
const names = async ({ cards }) => {
  const content = [
    ...(await readJson("content.json")).cards,
    ...(await readJson("all-cards.json")).cards,
  ];
  return cards.map(({ id }) => content.find((card) => card.id === id).name);
};

beforeAll(async () => {
  receive = await connectDuel(readJson, (message) => {
    heard[message.t] = message;
  });
}, LOAD_TIMEOUT);

test("every card of the game can be found", () => {
  const first = find({});
  expect(first.total).toBeGreaterThan(14000);
  expect(first.cards).toHaveLength(PAGE);
  const last = find({ from: first.total - 1 });
  expect(last.cards).toHaveLength(1);
});

test("a name is found without its punctuation, before cards that only mention it", async () => {
  const [best] = await names(find({ text: "blue eyes white dragon" }));
  expect(best).toBe("Blue-Eyes White Dragon");
});

test("filters narrow the search down", async () => {
  const links = find({ kind: "link", attribute: "DARK", text: "decode" });
  expect(links.cards).toContainEqual({ id: DECODE_TALKER, extra: true });
  const strongest = find({ kind: "normal", race: "Dragon", order: "atk" });
  expect(strongest.cards[0]).toEqual({ id: BLUE_EYES, extra: false });
});

test("an unfinished deck says what it needs and cannot duel", async () => {
  const saved = {
    id: "own-1",
    title: "Draft",
    main: Array(5).fill(BLUE_EYES),
    extra: [],
  };
  const [draft] = ask({ t: "decks", decks: [saved] }, "decks").decks;
  expect(draft).toMatchObject({ custom: true, missing: 37, ace: BLUE_EYES });
  receive({ t: "start", player: "own-1", cpu: "blue-eyes", seed: 1 });
  await vi.waitUntil(() => heard.error);
});

test("a built deck duels, with cards of any era", async () => {
  const spread = find({ kind: "effect", level: 4, order: "atk" }).cards;
  const saved = {
    id: "own-2",
    title: "Mine",
    main: [LUSTER_SOLDIER, ...spread.slice(0, 39).map(({ id }) => id)],
    extra: [DECODE_TALKER],
  };
  const [deck] = ask({ t: "decks", decks: [saved] }, "decks").decks;
  expect(deck.missing).toBe(0);
  expect(deck.size).toBe(41);
  receive({ t: "start", player: "own-2", cpu: "own-2", seed: 3 });
  await vi.waitUntil(() => heard.ask);
  expect(heard.ask.options.length).toBeGreaterThan(0);
});
