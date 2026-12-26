// Why two scales allow no Pendulum Summon (android/web/src/duel-link/pendulum-advice.js).
import { expect, test } from "vitest";
import { pendulumAdvice } from "../../android/web/src/duel-link/pendulum-advice.js";

const PENDULUM = 0x1000011;
const cards = new Map([
  [1, { desc: "[ Pendulum Effect ]\nDraw 1 card.\n-----------\nText" }],
  [
    2,
    {
      desc: "[ Pendulum Effect ]\nYou cannot Pendulum Summon monsters, except Dragon monsters. More.\n-----------\nText",
    },
  ],
  [3, { desc: 'Must first be Special Summoned by revealing "X".' }],
  [4, { desc: "A plain monster." }],
]);
const names = { 1: "Low", 2: "Revolution", 3: "Alternative", 4: "Plain" };
const scale = (code, value) => ({ code, leftScale: value, rightScale: value });
const monster = (code, level) => ({ code, level, type: 0x21 });

function advice({ right = 2, high = 12, hand = [], summons = [], used }) {
  const spells = [scale(1, 3), null, null, null, right && scale(right, high)];
  const engine = {
    cards,
    data: { 1: { type: PENDULUM }, 2: { type: PENDULUM } },
    name: (code) => names[code],
    snapshot: () => ({ players: [{ spells, hand }] }),
  };
  return pendulumAdvice(engine, { special_summons: summons }, used);
}

test("silent without two scales or when it can be done", () => {
  expect(advice({ right: 0 })).toBe("");
  expect(advice({ summons: [{ location: 8 }] })).toBe("");
});

test("names the scale's rule and a card with its own way to be Summoned", () => {
  const text = advice({ hand: [monster(3, 8), monster(4, 4)] });
  expect(text).toContain("Levels 4 to 11");
  expect(text).toContain(
    'Revolution: "You cannot Pendulum Summon monsters, except Dragon monsters."',
  );
  expect(text).toContain("Alternative can only be Summoned");
});

test("no fitting Level, no room between the scales, or done already", () => {
  expect(advice({ right: 1, hand: [monster(4, 2)] })).toContain("No monster");
  expect(advice({ right: 1, high: 4 })).toContain("no Level between");
  expect(advice({ used: true })).toContain("already");
});
