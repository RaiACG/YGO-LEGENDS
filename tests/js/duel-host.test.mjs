// The duel link (src/duel-link/duel-host.js): a duel played only through its messages, as the Godot screen plays it.
import fs from "node:fs";
import { beforeAll, describe, expect, test } from "vitest";
import { CardPicks } from "../../android/web/src/duel-link/card-picks.js";
import { DuelHost, PLAYER } from "../../android/web/src/duel-link/duel-host.js";
import { MobileDuel } from "../../android/web/src/engine/duel.js";
import { answerAll, random } from "./random-player.js";

const HAND = 2;
const FACE_UP = 5;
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
  answerAll(host, sent, next);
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

  test("lets the CPU begin after a lost coin toss", () => {
    const sent = [];
    const host = new DuelHost(engine, (message) => sent.push(message));
    host.start(...DECKS, 3, null, 1 - PLAYER);
    const steps = sent.filter((message) => message.t === "step");
    const turns = steps.flatMap(({ events }) =>
      events.filter(({ k }) => k === "turn"),
    );
    expect(turns[0]).toEqual({ k: "turn", p: 1 - PLAYER });
    answerAll(host, sent, random(3));
    expect(sent.at(-1).t).toBe("over");
    const attacker = sent
      .flatMap((message) => message.events || [])
      .filter(({ k }) => k === "turn" || k === "attack");
    expect(attacker[1].k).toBe("turn");
    engine.destroy();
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

  test("tells the player what is in their Extra Deck, and nothing of the CPU's", () => {
    for (const { t, state } of play(5)) {
      if (t !== "step") continue;
      const [own, foe] = [state.sides[PLAYER], state.sides[1 - PLAYER]];
      expect(own.extraCards).toHaveLength(own.extra);
      expect(own.extraCards.every(Boolean)).toBe(true);
      expect(foe).not.toHaveProperty("extraCards");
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

test("every offer to activate a card says why it comes and what the card does", () => {
  const offers = [6, 7, 8]
    .flatMap(play)
    .filter(({ t, kind, back }) => t === "ask" && kind === "chain" && !back);
  expect(offers.length).toBeGreaterThan(0);
  for (const { whyCaption, why, options } of offers) {
    expect(whyCaption).toMatch(/^YOUR? /);
    expect(why).toBeTruthy();
    for (const { name, text } of options) {
      expect(name).toBeTruthy();
      expect(text).toBeTruthy();
    }
  }
});

test("every activation tells what the card does", () => {
  const activations = [6, 7, 8]
    .flatMap(play)
    .flatMap(({ events = [] }) => events)
    .filter(({ k }) => k === "chain");
  expect(activations.length).toBeGreaterThan(0);
  for (const { effect } of activations) expect(effect).toBeTruthy();
});

describe("a move of the player", () => {
  // A duel that stands at the first question of the wanted kind which can still be taken back.
  function openMove(wanted) {
    for (let seed = 1; seed < 40; seed++) {
      const sent = [],
        kept = [],
        next = random(seed);
      const host = new DuelHost(engine, (message) => sent.push(message));
      const begin = host.begin.bind(host);
      host.begin = () => begin((answer) => kept.push(answer));
      host.start(...DECKS, seed);
      for (let i = 0; i < 200 && sent.at(-1).t === "ask"; i++) {
        const ask = sent.at(-1);
        if (ask.undo && wanted(ask)) return { host, sent, kept };
        const pick = Math.floor(next() * ask.options.length);
        host.receive({ t: "answer", id: ask.id, picks: [pick] });
        if (sent.at(-1) === ask)
          host.receive({ t: "answer", id: ask.id, picks: null });
        if (sent.at(-1) === ask) break;
      }
      engine.destroy();
    }
    throw Error("No such question.");
  }

  test.each([
    ["a zone", (ask) => ask.kind === "zone"],
    ["an effect without a choice", (ask) => ask.back],
    ["Tributes", (ask) => ask.title.includes("Tribute")],
  ])("can be taken back when it asks for %s", (_, wanted) => {
    const { host, sent, kept } = openMove(wanted);
    const command = sent.findLast((message) => message.kind === "command");
    const { state } = sent.findLast((message) => message.t === "step");
    const answers = kept.length;
    host.receive({ t: "undo", id: sent.at(-1).id });
    expect(sent.at(-1)).toEqual({ ...command, id: sent.at(-1).id });
    const after = sent.findLast((message) => message.t === "step");
    expect(after).toEqual({ t: "step", events: [], state });
    expect(kept).toHaveLength(answers);
    engine.destroy();
  });

  test("is shown and kept only once it is cast", () => {
    const { host, sent, kept } = openMove((ask) => ask.back);
    const command = sent.findLastIndex(({ kind }) => kind === "command");
    expect(sent.slice(command).some(({ t }) => t === "step")).toBe(false);
    const answers = kept.length;
    host.receive({ t: "answer", id: sent.at(-1).id, picks: [0] });
    const { events } = sent
      .slice(command)
      .find((message) => message.t === "step");
    expect(events.some(({ k }) => k === "chain")).toBe(true);
    expect(kept.length).toBeGreaterThan(answers);
    engine.destroy();
  });
});

test("cards chosen one at a time keep their place and get a number", () => {
  const place = (sequence) => ({ controller: 0, location: 4, sequence });
  const picks = new CardPicks();
  picks.read({ select_cards: [place(0), place(1)], unselect_cards: [] });
  picks.toggle(1);
  const prompt = { select_cards: [place(2)], unselect_cards: [place(1)] };
  expect(picks.goesOn(prompt)).toBe(true);
  picks.read(prompt);
  expect([0, 1, 2].map((index) => picks.marks(index, false))).toEqual([
    { off: true },
    { on: 1 },
    {},
  ]);
  expect(picks.goesOn({ select_cards: [], unselect_cards: [] })).toBe(false);
});
