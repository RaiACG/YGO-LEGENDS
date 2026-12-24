// The duel link (src/duel-link/duel-host.js): a duel played only through its messages, as the Godot screen plays it.
import fs from "node:fs";
import { beforeAll, describe, expect, test } from "vitest";
import { DuelHost, PLAYER } from "../../android/web/src/duel-link/duel-host.js";
import { MobileDuel } from "../../android/web/src/engine/duel.js";

const HAND = 2;
const FACE_UP = 5;
const MAX_ANSWERS = 1500;
const PATIENCE = 20; // refused answers in a row before the test always declines
const LOAD_TIMEOUT = 60000;

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const deck = (name) => {
  const [main, rest = ""] = fs
    .readFileSync(`assets/data/decks/${name}.ydk`, "utf8")
    .split("#extra");
  const ids = (part) => (part.match(/^\d+/gm) || []).map(Number);
  return { main: ids(main), extra: ids(rest.split("!side")[0]) };
};
const DECKS = [deck("amazoness-paladin-tier2"), deck("animal-march-tier-1")];
// A small repeatable random number generator.
const random = (seed) => () => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return seed / 2 ** 32;
};

let engine;
beforeAll(async () => {
  const { cards, tokenCards } = json("content.json");
  engine = await new MobileDuel([...cards, ...tokenCards]).init([
    json("engine-data.json"),
    json("scripts.json"),
  ]);
}, LOAD_TIMEOUT);

// Plays one duel with random legal answers; returns every message sent.
function play(seed) {
  const sent = [],
    next = random(seed);
  const host = new DuelHost(engine, (message) => sent.push(message));
  host.start(...DECKS, seed);
  let refused = 0;
  for (let i = 0; i < MAX_ANSWERS && sent.at(-1).t === "ask"; i++) {
    const ask = sent.at(-1),
      order = ask.options
        .map((_, at) => ({ at, key: next() }))
        .sort((a, b) => a.key - b.key)
        .map(({ at }) => at);
    const count = ask.min + Math.floor(next() * (ask.max - ask.min + 1));
    const decline = ask.cancel && (next() < 0.5 || refused > PATIENCE);
    host.receive({
      t: "answer",
      id: ask.id,
      picks: decline ? null : order.slice(0, count),
    });
    refused = sent.at(-1) === ask ? refused + 1 : 0;
  }
  engine.destroy();
  return sent;
}

describe("duel host", () => {
  test.each([1, 2, 3, 4])("plays duel %i to its end", (seed) => {
    const sent = play(seed);
    expect(sent.at(-1).t).toBe("over");
    expect(sent.some((m) => m.events?.some((e) => e.k === "damage"))).toBe(
      true,
    );
  });

  test("never shows the CPU's draws or face-down cards", () => {
    for (const { t, state, events } of play(5)) {
      if (t !== "step") continue;
      const { monsters, spells } = state.sides[1 - PLAYER];
      for (const card of [...monsters, ...spells])
        if (card && !(card.pos & FACE_UP)) expect(card.code).toBe(0);
      for (const event of events)
        if (event.k === "draw" && event.p !== PLAYER)
          expect(event.codes.every((code) => code === 0)).toBe(true);
    }
  });

  test("ignores an answer to an old question and repeats a refused one", () => {
    const sent = [];
    const host = new DuelHost(engine, (message) => sent.push(message));
    host.start(...DECKS, 9);
    const ask = sent.at(-1);
    expect(ask.options.every((o) => !o.at || o.at.l === HAND)).toBe(true);
    const count = sent.length;
    host.receive({ t: "answer", id: ask.id - 1, picks: [0] });
    expect(sent).toHaveLength(count);
    host.receive({ t: "answer", id: ask.id, picks: [ask.options.length] });
    expect(sent.at(-1)).toBe(ask);
    engine.destroy();
  });
});
