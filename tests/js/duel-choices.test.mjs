// What the Godot screen is told about cards to choose from: what an effect does before it is used, and where each card
// lies, so that a copy in the hand is not taken for the one in the Deck.
import fs from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { DuelHost } from "../../android/web/src/duel-link/duel-host.js";
import { MobileDuel } from "../../android/web/src/engine/duel.js";

const RED_EYES_FUSION = 6172122, // materials from the hand, the Deck or the field
  RED_EYES = 74677422,
  SUMMONED_SKULL = 70781052,
  BLACK_SKULL_DRAGON = 11901678;
const DECK = 1,
  HAND = 2;
const COPIES = 14;
const SEED = 1;
const MOST_QUESTIONS = 40;
const LOAD_TIMEOUT = 60000;

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const deck = {
  main: Array(COPIES).fill([RED_EYES_FUSION, RED_EYES, SUMMONED_SKULL]).flat(),
  extra: [BLACK_SKULL_DRAGON],
};
let engine;
beforeAll(async () => {
  const { cards, tokenCards } = json("content.json"),
    added = json("all-cards.json");
  engine = await new MobileDuel([
    ...cards,
    ...tokenCards,
    ...added.cards,
    ...added.tokens,
  ]).init([json("engine-data.json"), json("scripts.json")]);
}, LOAD_TIMEOUT);

test("effects come with their text and materials with their place", () => {
  const sent = [];
  const host = new DuelHost(engine, (message) => sent.push(message));
  host.start(deck, deck, SEED);
  let places = [];
  for (let i = 0; i < MOST_QUESTIONS && places.length < 2; i++) {
    const { t, id, kind, options, min } = sent.at(-1);
    expect(t).toBe("ask");
    let picks = [...Array(Math.max(1, min)).keys()];
    if (kind === "command") {
      const fusion = options.findIndex(
        ({ action, code }) => action === "activate" && code === RED_EYES_FUSION,
      );
      if (fusion < 0) {
        // It is not in the hand yet.
        picks = [options.findIndex(({ action }) => action === "end-turn")];
      } else {
        expect(options[fusion]).toMatchObject({
          name: "Red-Eyes Fusion",
          text: expect.stringContaining("Fusion Summon 1 Fusion Monster"),
        });
        picks = [fusion];
      }
    } else if (kind === "cards") {
      places = [...new Set(options.map(({ at }) => at.l))].sort();
    }
    host.receive({ t: "answer", id, picks });
  }
  engine.destroy();
  expect(places).toEqual([DECK, HAND]);
});
