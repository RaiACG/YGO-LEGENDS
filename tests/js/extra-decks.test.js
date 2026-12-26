// Opponents get an Extra Deck of their era and the cards to use it (extra-decks.js), and the CPU works towards it
// (extra-deck-play.js).
import fs from "node:fs";
import { expect, test } from "vitest";
import { extraDeckPlay } from "../../android/web/src/ai/pilots/extra-deck-play.js";
import { withExtraDeck } from "../../android/web/src/duel-link/extra-decks.js";
import {
  OcgLocation as L,
  OcgMessageType as M,
  SelectIdleCMDAction as I,
} from "../../android/web/vendor/package/dist/index.js";

const read = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const list = [...read("content.json").cards, ...read("all-cards.json").cards];
const cards = new Map(list.map((card) => [card.id, card]));
const codeOf = (name) => list.find((card) => card.name === name).id;
const POLYMERIZATION = codeOf("Polymerization");
const DECK_SIZE = 40;
const FUSION = 0x40;
const EXTRA_TYPES = FUSION | 0x2000 | 0x800000 | 0x4000000;

const ids = (part) => (part.match(/^\d+/gm) || []).map(Number);
function enriched(name, era) {
  const text = fs.readFileSync(`assets/data/decks/${name}.ydk`, "utf8");
  const known = { cards, pools: { [era]: list } };
  const path = `data/decks/${name}.ydk`;
  const [main, extra] = withExtraDeck(path, text, era, known).split("#extra");
  return { main: ids(main), extra: ids(extra) };
}

test("the first years get Fusions and Polymerization, in a deck of the same size", () => {
  const { main, extra } = enriched("ishizu-ishtar-tier-1", "dm");
  expect(main).toHaveLength(DECK_SIZE);
  expect(main).toContain(POLYMERIZATION);
  expect(extra.length).toBeGreaterThan(1);
  for (const id of extra) {
    expect(cards.get(id).data.type & EXTRA_TYPES).toBe(FUSION);
    const line = cards.get(id).desc.split("\n")[0];
    const parts = [...line.matchAll(/"([^"]+)"/g)].map(([, name]) => name);
    const held = main.map((code) => cards.get(code).name);
    for (const part of parts) expect(held).toContain(part);
  }
});

test("no card is played more than three times, and themes stay", () => {
  const { main } = enriched("mai-valentine-tier-3", "dm");
  for (const id of main)
    expect(main.filter((other) => other === id).length).toBeLessThan(4);
  const names = main.map((id) => cards.get(id).name);
  expect(names.filter((name) => /Harpie/.test(name)).length).toBeGreaterThan(5);
});

test("a later era gets its own kind of monster", () => {
  const { extra } = enriched("ishizu-ishtar-tier-1", "xyz");
  const isXyz = (id) => cards.get(id).data.type & 0x800000;
  expect(extra.length > 0 && extra.every(isXyz)).toBe(true);
});

const UTOPIA = codeOf("Number 39: Utopia");
const WARRIOR = codeOf("Gene-Warped Warwolf");
const SMALL = codeOf("Kuriboh");

// The CPU's turn with these cards; the prompt offers to Normal Summon its whole hand.
function answer({ hand, field, extra }) {
  const places = { [L.HAND]: hand, [L.MZONE]: field, [L.EXTRA]: extra };
  const engine = {
    lp: [8000, 8000],
    cards,
    data: Object.fromEntries(list.map(({ id, data }) => [id, data])),
    name: (code) => cards.get(code).name,
    query: (player, place) =>
      player ? places[place].map((code) => ({ code, position: 1 })) : [],
  };
  const summons = hand.map((code) => ({ code }));
  const prompt = { type: M.SELECT_IDLECMD, player: 1, summons };
  const none = { monster_sets: [], activates: [], pos_changes: [] };
  return extraDeckPlay(engine, { ...prompt, ...none });
}

test("the CPU summons the monster that completes an Xyz Summon", () => {
  const hand = [SMALL, WARRIOR];
  const found = answer({ hand, field: [WARRIOR], extra: [UTOPIA] });
  expect(found).toMatchObject({ action: I.SELECT_SUMMON, index: 1 });
});

test("without a use for the Extra Deck the turn stays with the CPU", () => {
  expect(answer({ hand: [WARRIOR], field: [], extra: [UTOPIA] })).toBeNull();
  expect(answer({ hand: [WARRIOR], field: [WARRIOR], extra: [] })).toBeNull();
});
