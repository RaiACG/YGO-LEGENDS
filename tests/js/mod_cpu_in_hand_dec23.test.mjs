// The "in_hand" CPU-hint condition (Dragon Age mod, Overlondon, Dec 23): Lady of the Forest keeps her Werewolves in the
// hand while Invasion of the Werewolves is there, since Invasion needs an empty field. mod-cpu.js checks it,
// cpu-hints.js reads only the CPU's own hand.
import { describe, expect, it } from "vitest";
import { normalizeHint } from "../../android/web/src/mods/mod-cpu.js";
import { cpuHints } from "../../android/web/src/ai/cpu-hints.js";

const INVASION = 900100305,
  WOLF = 900100303;
const L = { HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16 };

describe("in_hand condition: the file check", () => {
  it("takes a card ID and nothing else", () => {
    const problems = [];
    const h = normalizeHint(
      {
        keep: true,
        when: [{ k: "in_hand", card: INVASION, not: true, side: "you" }],
      },
      "t",
      problems,
    );
    expect(problems).toEqual([]);
    expect(h.when).toEqual([{ k: "in_hand", card: INVASION, not: true }]);
  });
  it("needs its card", () => {
    const problems = [];
    normalizeHint({ activate: "when", when: [{ k: "in_hand" }] }, "t", problems);
    expect(problems.some((p) => /in_hand needs "card"/.test(p))).toBe(true);
  });
});

describe("in_hand condition: the CPU's decisions", () => {
  // A minimal smart_policy view: our hand, nothing on the field.
  const ctx = (handCodes, theirHand = []) => {
    const hand = handCodes.map((code) => ({ code, location: L.HAND }));
    const data = {
      [WOLF]: {
        cpu: {
          keep: true,
          when: [{ k: "in_hand", card: INVASION, not: true }],
          score: 100,
        },
      },
      [INVASION]: {},
    };
    return {
      e: { data, lp: [8000, 8000], turn: 3, player: 0 },
      p: 0,
      L,
      face: () => true,
      own: [],
      enemy: [],
      hand,
      back: [],
      theirBack: [],
      q: (side, loc) =>
        side === 1 && loc === L.HAND
          ? theirHand.map((code) => ({ code, location: L.HAND }))
          : [],
      atk: () => 0,
      prompt: null,
    };
  };
  const api = {
    summonScore: () => 50,
    setAllowed: () => true,
    preferSet: () => false,
  };
  it("holds the monster while Invasion is in our hand", () => {
    const c = ctx([WOLF, INVASION]);
    const wrapped = cpuHints(c).wrap(api);
    expect(wrapped.summonScore(c.hand[0])).toBe(-1);
    expect(wrapped.setAllowed(c.hand[0])).toBe(false);
  });
  it("lets it go once Invasion is not in our hand", () => {
    const c = ctx([WOLF]);
    const wrapped = cpuHints(c).wrap(api);
    expect(wrapped.summonScore(c.hand[0])).toBeGreaterThan(0);
    expect(wrapped.setAllowed(c.hand[0])).toBe(true);
  });
  it("never reads the opponent's hand", () => {
    const c = ctx([WOLF], [INVASION]);
    expect(cpuHints(c).wrap(api).summonScore(c.hand[0])).toBeGreaterThan(0);
  });
});

// "their_chain" (same mod): Qunari Mercenary negates an effect that targets it, which with "always" also negated our own
// Equip Spells. The condition holds only while the last Chain link is the opponent's.
describe("their_chain condition", () => {
  const QUNARI = 900100206;
  it("takes no fields", () => {
    const problems = [];
    const h = normalizeHint({ activate: "when", when: [{ k: "their_chain" }] }, "t", problems);
    expect(problems).toEqual([]);
    expect(h.when).toEqual([{ k: "their_chain" }]);
  });
  const ctx = (chain) => ({
    e: {
      data: { [QUNARI]: { cpu: { activate: "when", when: [{ k: "their_chain" }], score: 100 } } },
      lp: [8000, 8000],
      turn: 3,
      player: 0,
      activeChain: chain,
    },
    p: 0,
    L,
    face: () => true,
    own: [],
    enemy: [],
    hand: [],
    back: [],
    theirBack: [],
    q: () => [],
    atk: () => 0,
    prompt: null,
  });
  const card = { code: QUNARI, location: L.MZONE, controller: 0 };
  it("answers the opponent's effect", () => {
    expect(cpuHints(ctx([{ player: 1 }])).activation(card, true)).toBe(100);
  });
  it("lets our own Equip Spell resolve", () => {
    expect(cpuHints(ctx([{ player: 1 }, { player: 0 }])).activation(card, true)).toBe(-1);
    expect(cpuHints(ctx([])).activation(card, true)).toBe(-1);
  });
});
