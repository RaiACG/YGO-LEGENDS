// Pendulum Scales and Link Arrows in the rules engine: the bundled core's wrapper (vendor/package/dist/index.js) once wrote
// them to the wrong place, so no Pendulum Summon was ever offered and no Link Monster pointed anywhere.
import fs from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { DuelHost } from "../../android/web/src/duel-link/duel-host.js";
import { MobileDuel } from "../../android/web/src/engine/duel.js";
import { nextCard } from "./random-player.js";

const STARGAZER = 94415058, // Scale 1, Level 5
  TIMEGAZER = 20409757, // Scale 8, Level 3
  WHIP_SNAKE = 79967395, // Level 4
  DECODE_TALKER = 1861629;
const DECODE_TALKER_ARROWS = 0x85;
const SPELL_ZONES = 8;
const COPIES = 14;
const MOST_QUESTIONS = 40;
const LOAD_TIMEOUT = 60000;

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const deck = {
  main: Array(COPIES).fill([STARGAZER, TIMEGAZER, WHIP_SNAKE]).flat(),
  extra: [DECODE_TALKER],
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

test("the engine knows both Pendulum Scales and the Link Arrows", () => {
  new DuelHost(engine, () => {}).start(deck, deck, 1);
  engine.probe = [];
  engine.core.loadScript(
    engine.h,
    "facts.lua",
    `for c in aux.Next(Duel.GetFieldGroup(0,LOCATION_DECK|LOCATION_EXTRA,0)) do
      if c:IsLinkMonster() then Debug.Message("arrows "..c:GetLinkMarker())
      elseif c:IsType(TYPE_PENDULUM) then Debug.Message(c:GetCode().." "..c:GetLeftScale().." "..c:GetRightScale()) end
    end`,
  );
  const facts = new Set(engine.probe);
  engine.probe = null;
  engine.destroy();
  expect(facts).toContain(`${STARGAZER} 1 1`);
  expect(facts).toContain(`${TIMEGAZER} 8 8`);
  expect(facts).toContain(`arrows ${DECODE_TALKER_ARROWS}`);
});

// Plays a duel that sets one scale of each kind, Pendulum Summons as many monsters as it is offered and, when `link` is
// set, Link Summons with them. Returns everything the host sent.
function pendulumDuel(link) {
  const sent = [];
  const host = new DuelHost(engine, (message) => sent.push(message));
  host.start(deck, deck, 3);
  // The lower scale first, in the left zone: with the higher one there, a right scale read as 0 went unnoticed.
  const scales = [STARGAZER, TIMEGAZER];
  let summoned = false;
  const answer = (ask) => {
    const { kind, options, min } = ask;
    if (ask.live) return nextCard(ask);
    if (kind !== "command")
      return options.length ? [...Array(Math.max(1, min)).keys()] : null;
    const find = (test) => options.findIndex(test);
    const summon = find((option) => option.action === "pendulum");
    if (summon >= 0) {
      expect(options[summon].at.l).toBe(SPELL_ZONES);
      summoned = true;
      return [summon];
    }
    const linked = find((option) => option.code === DECODE_TALKER);
    if (linked >= 0) return [linked];
    const scale = find(
      ({ action, code }) => action === "scale" && code === scales[0],
    );
    if (scale >= 0) scales.shift();
    return [scale >= 0 ? scale : find((o) => o.action === "end-turn")];
  };
  const isLinked = () =>
    events(sent).some((e) => e.k === "summon" && e.code === DECODE_TALKER);
  for (let i = 0; i < MOST_QUESTIONS; i++) {
    const ask = sent.at(-1);
    if (ask.t !== "ask") break;
    if (summoned && ask.kind === "command" && (!link || isLinked())) break;
    host.receive({ t: "answer", id: ask.id, picks: answer(ask) });
  }
  engine.destroy();
  return sent;
}

const events = (sent) =>
  sent.filter((m) => m.t === "step").flatMap((m) => m.events);

test("two scales Pendulum Summon the monsters between them", () => {
  const sent = pendulumDuel(false);
  const { monsters } = sent.findLast((m) => m.t === "step").state.sides[0];
  expect(sent.some((m) => m.t === "ask" && m.finish)).toBe(true);
  expect(monsters.filter(Boolean).length).toBeGreaterThan(1);
  // The scene of the summon comes once, right before the first monster.
  const told = events(sent);
  const opened = told.findIndex((e) => e.k === "pendulum");
  expect(told[opened]).toMatchObject({ p: 0, scales: [1, 8] });
  expect(told[opened + 1].k).toBe("move");
  expect(told.filter((e) => e.k === "pendulum")).toHaveLength(1);
});

test("a Link Summon tells its arrows and which cards were its materials", () => {
  const told = events(pendulumDuel(true));
  const summon = told.findIndex(
    (e) => e.k === "summon" && e.code === DECODE_TALKER,
  );
  expect(told[summon]?.arrows).toBe(DECODE_TALKER_ARROWS);
  expect(told[summon].level).toBe(3);
  const materials = told
    .slice(0, summon)
    .filter((e) => e.k === "move" && e.why === "material");
  expect(materials.length).toBeGreaterThan(1);
  // The monster moves to its zone right before its summon is told: its scene hides the move.
  expect(told[summon - 1]).toMatchObject({ k: "move", code: DECODE_TALKER });
});
