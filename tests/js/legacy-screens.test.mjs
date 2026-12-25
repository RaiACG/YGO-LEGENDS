// The roguelike's pages about legacy cards (android/web/src/duel-link/legacy-screens.js).
import { expect, test } from "vitest";
import {
  keepScreen,
  legacyButton,
  legacyScreen,
} from "../../android/web/src/duel-link/legacy-screens.js";

const profile = (legacy) => ({
  legacy: {
    chosen: [],
    found: [],
    picks: 0,
    offer: [],
    points: 0,
    rarities: {},
    ...legacy,
  },
});

test("only a winner is offered the pages", () => {
  expect(legacyButton({})).toEqual([]);
  expect(legacyButton(profile({}))).toEqual([]);
  expect(legacyButton(profile({ picks: 1 }))[0].send[1]).toBe("legacy-keep");
  expect(legacyButton(profile({ chosen: [1] }))[0].send[1]).toBe("legacy");
});

test("a card can be chosen until three copies are there", () => {
  const won = {
    profile: profile({ picks: 1, offer: [1, 2], chosen: [1, 1, 1] }),
  };
  const [{ items }] = keepScreen(won).sections;
  expect(items.map(({ id, owned, send }) => [id, owned, !!send])).toEqual([
    [1, 3, false],
    [2, 0, true],
  ]);
});

test("a rarity costs what is not paid yet", () => {
  const rarities = { 1: { shown: "SR", paid: 2 } };
  const { sections } = legacyScreen({
    profile: profile({ chosen: [1], points: 2, rarities }),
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
