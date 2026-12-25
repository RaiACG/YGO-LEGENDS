// Free Duels on the Godot screen: finding any card (card-finder.js) and duelling with decks the player built
// (custom-decks.js), through the messages the screen sends.
import fs from "node:fs";
import { deflateRawSync } from "node:zlib";
import { beforeAll, expect, test, vi } from "vitest";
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
  return cards.map((id) => content.find((card) => card.id === id).name);
};

beforeAll(async () => {
  receive = await connectDuel(readJson, (message) => {
    heard[message.t] = message;
  });
}, LOAD_TIMEOUT);

test("every card of the game can be found", () => {
  const { cards } = find({});
  expect(cards.length).toBeGreaterThan(14000);
  expect(new Set(cards).size).toBe(cards.length);
});

test("a name is found without its punctuation, before cards that only mention it", async () => {
  const [best] = await names(find({ text: "blue eyes white dragon" }));
  expect(best).toBe("Blue-Eyes White Dragon");
});

test("filters narrow the search down", async () => {
  const links = find({ kind: "link", attribute: "DARK", text: "decode" });
  expect(links.cards).toContain(DECODE_TALKER);
  expect(links.extra).toContain(DECODE_TALKER);
  const strongest = find({ kind: "normal", race: "Dragon", order: "atk" });
  expect(strongest.cards[0]).toBe(BLUE_EYES);
  expect(strongest.extra).toEqual([]);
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

const base64 = (codes) =>
  Buffer.from(new Uint32Array(codes).buffer).toString("base64");
const readDeck = async (text) => {
  delete heard["deck-read"];
  receive({ t: "read-deck", text });
  await vi.waitUntil(() => heard["deck-read"]);
  return heard["deck-read"];
};

test("decks shared as text are read, whatever program made them", async () => {
  const main = [BLUE_EYES, BLUE_EYES, LUSTER_SOLDIER];
  const deck = { main: expect.arrayContaining(main), extra: [DECODE_TALKER] };
  const all = [...main, DECODE_TALKER];
  const omega = Buffer.concat([
    Buffer.from([all.length, 1]),
    Buffer.from(new Uint32Array([...all, LUSTER_SOLDIER]).buffer),
  ]);
  for (const text of [
    `ydke://${base64(main)}!${base64([DECODE_TALKER])}!${base64([BLUE_EYES])}!`,
    deflateRawSync(omega).toString("base64"),
    `#main\n${main.join("\n")}\n#extra\n${DECODE_TALKER}\n!side\n${BLUE_EYES}`,
    "2x Blue-Eyes White Dragon\nBlack Luster Soldier\n1 Decode Talker",
  ]) {
    const read = await readDeck(text);
    expect(read).toMatchObject({ ...deck, unknown: 0 });
    expect(read.main).toHaveLength(main.length);
  }
});

test("another artwork's number means the same card, and a text without a deck gives none", async () => {
  const [alternate, unknown] = [89631140, 5];
  const read = await readDeck(`ydke://${base64([alternate, unknown])}!!!`);
  expect(read).toMatchObject({ main: [BLUE_EYES], extra: [], unknown: 1 });
  for (const text of ["hello there", "ydke://", "https://example.com/deck"])
    expect(await readDeck(text)).toMatchObject({ main: [], extra: [] });
});

test("a built deck duels, with cards of any era", async () => {
  const spread = find({ kind: "effect", level: 4, order: "atk" }).cards;
  const saved = {
    id: "own-2",
    title: "Mine",
    main: [LUSTER_SOLDIER, ...spread.slice(0, 39)],
    extra: [DECODE_TALKER],
  };
  const [deck] = ask({ t: "decks", decks: [saved] }, "decks").decks;
  expect(deck.missing).toBe(0);
  expect(deck.size).toBe(41);
  receive({ t: "start", player: "own-2", cpu: "own-2", seed: 3 });
  await vi.waitUntil(() => heard.ask);
  expect(heard.ask.options.length).toBeGreaterThan(0);
});
