// When "auto" asks the player to activate a card (android/web/src/duel-link/chain-windows.js).
import { beforeEach, expect, test } from "vitest";
import { L, M } from "../../android/web/src/engine/duel.js";
import { ChainWindows } from "../../android/web/src/duel-link/chain-windows.js";

const YOU = 0;
const FOE = 1;
const TRAP = 44095762; // Mirror Force
const OTHER = 53582587; // Torrential Tribute
const END_PHASE = 512;
const MAIN_PHASE = 4;
const DAMAGE_STEP = 0x2000;
const TRIGGERS = 127;
let engine, windows;

const window = (codes = [TRAP], more = {}) => ({
  spe_count: codes.length,
  hint_timing: 0,
  selects: codes.map((code) => ({ code })),
  ...more,
});
const attack = (player, target) =>
  windows.watch({
    type: M.ATTACK,
    card: { controller: player },
    target: target && { location: L.MZONE },
  });
const phase = (phase, player) => {
  engine.player = player;
  windows.watch({ type: M.NEW_PHASE, phase });
};

beforeEach(() => {
  engine = { player: FOE, chainDepth: 0, activeChain: [] };
  windows = new ChainWindows(engine);
});

test("a Summon of the opponent asks once, and again for another card only", () => {
  windows.watch({ type: M.SUMMONING, controller: FOE });
  expect(windows.asks(window())).toBe(true);
  expect(windows.asks(window())).toBe(false);
  expect(windows.asks(window([TRAP, OTHER]))).toBe(true);
  windows.watch({ type: M.SUMMONING, controller: FOE });
  expect(windows.asks(window())).toBe(true);
});

test("phases go by without a question, but for the opponent's End Phase", () => {
  phase(MAIN_PHASE, FOE);
  expect(windows.asks(window())).toBe(false);
  phase(END_PHASE, FOE);
  expect(windows.asks(window())).toBe(true);
  phase(END_PHASE, YOU);
  expect(windows.asks(window())).toBe(false);
});

test("an attack of the opponent asks; the player's own only in the Damage Step of a battle", () => {
  attack(FOE);
  expect(windows.asks(window())).toBe(true);
  attack(YOU, true);
  expect(windows.asks(window())).toBe(false);
  expect(windows.asks(window([OTHER], { hint_timing: DAMAGE_STEP }))).toBe(
    true,
  );
  attack(YOU);
  expect(windows.asks(window([OTHER], { hint_timing: DAMAGE_STEP }))).toBe(
    false,
  );
});

test("a card that was not made for the moment does not ask", () => {
  attack(FOE);
  expect(windows.asks(window([TRAP], { spe_count: 0 }))).toBe(false);
});

test("a chain asks when its last link is the opponent's, and triggers always do", () => {
  engine.chainDepth = 1;
  engine.activeChain = [{ player: FOE }];
  expect(windows.asks(window())).toBe(true);
  engine.activeChain.push({ player: YOU });
  expect(windows.asks(window())).toBe(false);
  expect(windows.asks(window([TRAP], { spe_count: TRIGGERS }))).toBe(true);
});
