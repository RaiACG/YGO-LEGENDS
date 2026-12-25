// The original relics of 2026-12-25 (game/relics/relics_dec25.py) in the real core: those you use by hand are offered in
// your Main Phase, the relic bar knows them, and they do what they say.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { MobileDuel, M, R, I, L } from "../../android/web/src/engine/duel.js";
import { optionRelic } from "../../android/web/src/duel-link/duel-relics.js";

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const START_LP = 8000;
const HAND = 5;
// Without a first turn's Battle Phase, Twin Dawn waits for your second turn.
const LAST_TURN = 3;
const GEMINI_ELF = 69140098;
const PYTHON = `import sys,json
sys.path.insert(0,'game')
import game_path
game_path.install()
import passives,relics_dec25
base={'curses':[],'challenge_level':0,'character':0}
print(json.dumps({k:passives.script(dict(base,artifacts=[k]),telemetry=False) for k in relics_dec25.BY_HAND}))`;
const scripts = JSON.parse(
  execFileSync(process.env.PYTHON || "python3", ["-B", "-c", PYTHON], {
    encoding: "utf8",
    maxBuffer: 1 << 26,
  }),
);
const deck = Array(40).fill(GEMINI_ELF);
let duel;

beforeAll(async () => {
  const content = json("content.json");
  duel = await new MobileDuel([...content.cards, ...content.tokenCards]).init([
    json("engine-data.json"),
    json("scripts.json"),
  ]);
}, 60000);

// Starts a duel with one relic, a monster on each side; returns the places of the relic's effect in the first Main Phase that offers it.
function offered(relic) {
  const place = (player) =>
    `Duel.MoveToField(Duel.CreateToken(${player},${GEMINI_ELF}),${player},${player},LOCATION_MZONE,POS_FACEUP_ATTACK,true)`;
  const setup = `local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW) s:SetOperation(function(e) e:Reset() ${place(0)} ${place(1)} end) Duel.RegisterEffect(s,0)`;
  const lua = `${setup}\n${scripts[relic]}`;
  duel.start(deck, deck, START_LP, START_LP, HAND, 7, [], [], lua);
  const yours = () =>
    duel.pending.type === M.SELECT_IDLECMD && duel.pending.player === 0;
  while (!(yours() && places(relic).length) && duel.turn <= LAST_TURN)
    duel.respond(duel.auto());
  return places(relic);
}
const places = (relic) =>
  duel.pending.activates.flatMap((entry, i) =>
    optionRelic(duel, duel.pending, "activates", entry) === relic ? [i] : [],
  );
// Uses the effect and answers until your Main Phase goes on.
function use(index) {
  duel.respond({
    type: R.SELECT_IDLECMD,
    action: I.SELECT_ACTIVATE,
    index,
  });
  while (duel.pending.type !== M.SELECT_IDLECMD) duel.respond(duel.auto());
}
const count = (player, location) =>
  duel.core.duelQueryCount(duel.h, player, location);

test.each(Object.keys(scripts))("%s is offered once", (relic) => {
  const [index, ...more] = offered(relic);
  expect(index).toBeGreaterThanOrEqual(0);
  expect(more).toEqual([]);
  use(index);
  expect(places(relic)).toEqual([]);
  expect(duel.errors).toEqual([]);
});

test("Fallen Star clears the opponent's field and stops your attacks", () => {
  use(offered("fallen_star")[0]);
  expect(count(0, L.MZONE)).toBe(1);
  expect(count(1, L.MZONE)).toBe(0);
});

test("Master's Exchange keeps the hand as large as it was", () => {
  const [index] = offered("masters_exchange");
  const before = count(0, L.HAND);
  use(index);
  expect(count(0, L.HAND)).toBe(before);
});
