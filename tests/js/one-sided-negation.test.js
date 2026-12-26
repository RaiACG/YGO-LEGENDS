// Spells No More and Traps No More (game/relics/passives.py) stop the opponent's cards and leave their owner's alone.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { I, L, M, MobileDuel, R } from "../../android/web/src/engine/duel.js";

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const LP = 8000;
const HAND = 5;
const SEED = 7;
const LAST_TURN = 5;
const POT_OF_GREED = 55144522; // draw 2 cards
const JAR_OF_GREED = 83968380; // draw 1 card
const PYTHON = `import sys,json
sys.path.insert(0,'game')
import game_path
game_path.install()
import passives
run=lambda key:dict(curses=[],challenge_level=0,character=0,gold=0,artifacts=[key])
print(json.dumps({key:[passives.multiplayer_script(run(key),side) for side in (0,1)] for key in ('spells_no_more','traps_no_more')}))`;
const scripts = JSON.parse(
  execFileSync(process.env.PYTHON || "python3", ["-B", "-c", PYTHON], {
    encoding: "utf8",
    maxBuffer: 1 << 26,
  }),
);
let duel;

beforeAll(async () => {
  const content = json("content.json");
  duel = await new MobileDuel([...content.cards, ...content.tokenCards]).init([
    json("engine-data.json"),
    json("scripts.json"),
  ]);
}, 60000);

const cardsDrawn = (player) =>
  40 - duel.core.duelQueryCount(duel.h, player, L.DECK);
const idle = (action, index = 0) => ({ type: R.SELECT_IDLECMD, action, index });

// What a player does to use one copy of the card: from the hand, or set first and activated in a later turn.
function answer(state) {
  const { pending } = duel;
  const { player } = pending;
  if (state.used[player] || ![0, 1].includes(player)) return pass(pending);
  if (pending.type === M.SELECT_IDLECMD) {
    if (pending.activates.length) {
      state.used[player] = true;
      return idle(I.SELECT_ACTIVATE);
    }
    if (pending.spell_sets.length && !state.set[player]) {
      state.set[player] = true;
      return idle(I.SELECT_SPELL_SET);
    }
  }
  if (pending.type === M.SELECT_CHAIN && pending.selects.length) {
    state.used[player] = true;
    return { type: R.SELECT_CHAIN, index: 0 };
  }
  return pass(pending);
}
const pass = ({ type }) =>
  type === M.SELECT_IDLECMD
    ? idle(I.TO_EP, null)
    : type === M.SELECT_CHAIN
      ? { type: R.SELECT_CHAIN, index: null }
      : duel.auto();

// Both players use one copy of `card`; returns how many cards its effect gave each of them.
function gains(card, lua) {
  const deck = Array(40).fill(card);
  const state = { used: [false, false], set: [false, false] };
  const gained = [0, 0];
  duel.start(deck, deck, LP, LP, HAND, SEED, [], [], lua);
  while (duel.turn <= LAST_TURN && !duel.finished) {
    const before = [cardsDrawn(0), cardsDrawn(1)];
    const turn = duel.turn;
    const waiting = [...state.used];
    duel.respond(answer(state));
    for (const player of [0, 1])
      if (state.used[player] && duel.turn === turn)
        gained[player] += cardsDrawn(player) - before[player];
    if (waiting.every(Boolean) && duel.turn > turn) break;
  }
  expect(duel.errors).toEqual([]);
  expect(state.used).toEqual([true, true]);
  return gained;
}

test.each([
  ["spells_no_more", POT_OF_GREED, 2],
  ["traps_no_more", JAR_OF_GREED, 1],
])("%s stops only the opponent's cards", (relic, card, drawn) => {
  expect(gains(card, "")).toEqual([drawn, drawn]);
  const [yours, theirs] = scripts[relic];
  expect(gains(card, yours)).toEqual([drawn, 0]);
  expect(gains(card, theirs)).toEqual([0, drawn]);
});
