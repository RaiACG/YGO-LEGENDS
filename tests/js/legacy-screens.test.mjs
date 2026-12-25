// The roguelike's pages about legacy cards (android/web/src/duel-link/legacy-screens.js).
import { expect, test } from "vitest";
import {
  keepScreen,
  legacyButton,
  legacyScreen,
  toggled,
} from "../../android/web/src/duel-link/legacy-screens.js";

const profile = (legacy) => ({
  legacy: { cards: [], offer: [], points: 0, rarities: {}, ...legacy },
});

test("only a winner is offered the pages", () => {
  expect(legacyButton({})).toEqual([]);
  expect(legacyButton(profile({}))).toEqual([]);
  expect(legacyButton(profile({ offer: [1] }))[0].send[1]).toBe("legacy-keep");
  expect(legacyButton(profile({ cards: [1] }))[0].send[1]).toBe("legacy");
});

test("three cards are picked, no fourth", () => {
  const picked = [1, 2, 3].reduce(toggled, []);
  const won = { profile: profile({ offer: [1, 2, 3, 4], cards: [4] }) };
  const [kept, rest] = keepScreen(won, picked).sections;
  expect(kept.items.map(({ id }) => id)).toEqual([1, 2, 3]);
  expect(rest.items).toEqual([{ kind: "card", id: 4, held: true }]);
  expect(toggled(picked, 2)).toEqual([1, 3]);
});

test("a rarity costs what is not paid yet", () => {
  const rarities = { 1: { shown: "SR", paid: 2 } };
  const { sections } = legacyScreen({
    profile: profile({ cards: [1], points: 2, rarities }),
  });
  const offers = sections[0].items[0].extras.map((one) => [
    one.rarity,
    one.label,
    one.disabled,
  ]);
  expect(offers).toEqual([
    ["R", "RARE", false],
    ["UR", "ULTRA RARE  ·  2 points", false],
    ["FF", "FULL FRAME  ·  4 points", true],
  ]);
});
