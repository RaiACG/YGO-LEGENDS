// The converted opponents (src/ai/pilots): every deck that has a plan can be loaded, and a plan plays the CPU's seat.
import fs from "node:fs";
import { describe, expect, test } from "vitest";
import { PLANNED_DECKS } from "../../android/web/src/ai/pilots/planned-decks.js";
import { loadPlan } from "../../android/web/src/ai/pilots/plans.js";
import { DuelHost } from "../../android/web/src/duel-link/duel-host.js";
import { MobileDuel } from "../../android/web/src/engine/duel.js";
import { answerAll, random } from "./random-player.js";

const PLAYED = [
  "plan-kaiba-blue-eyes",
  "plan-atem-dark-magician",
  "plan-joey-wheeler-red-eyes-and-hermos",
];
const SEED = 7;
const PLAN_SHARE = 0.5; // the part of the CPU's answers that must be its plan's own
const TIMEOUT = 60000;

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const content = json("content.json"),
  all = json("all-cards.json");
const cards = [
  ...content.cards,
  ...content.tokenCards,
  ...all.cards,
  ...all.tokens,
];

describe("opponents with a plan", () => {
  test("have legal decks of cards the game has", () => {
    const known = new Set(cards.map((card) => card.id));
    for (const { title, main, extra } of PLANNED_DECKS) {
      expect(main.length, title).toBeGreaterThanOrEqual(40);
      expect(main.length, title).toBeLessThanOrEqual(60);
      expect(extra.length, title).toBeLessThanOrEqual(15);
      for (const id of [...main, ...extra])
        expect(known.has(id), `${title}: ${id}`).toBe(true);
    }
  });

  test("have a plan that loads", { timeout: TIMEOUT }, async () => {
    for (const { plan } of PLANNED_DECKS)
      expect(await loadPlan(plan), plan).toBeTypeOf("function");
  });

  test.each(PLAYED)(
    "%s plays by its plan",
    { timeout: TIMEOUT },
    async (id) => {
      const deck = PLANNED_DECKS.find((one) => one.id === id),
        engine = await new MobileDuel(cards).init([
          json("engine-data.json"),
          json("scripts.json"),
        ]),
        sent = [],
        host = new DuelHost(engine, (message) => sent.push(message));
      let planned = 0,
        asked = 0;
      const consult = host.consult.bind(host);
      host.consult = (ask) => {
        const answer = consult(ask);
        if (engine.pending?.player === 1 && !engine.finished) {
          asked++;
          if (answer) planned++;
        }
        return answer;
      };
      host.start(deck, deck, SEED, await loadPlan(deck.plan));
      answerAll(host, sent, random(SEED));
      expect(sent.at(-1).t).toBe("over");
      expect(planned / asked).toBeGreaterThan(PLAN_SHARE);
    },
  );
});
