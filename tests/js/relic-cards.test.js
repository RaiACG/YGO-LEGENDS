// The card pictures of the relics that come with the downloaded duelists (duelist-library.js).
import { expect, test } from "vitest";
import { relicCards } from "../../android/web/src/duel-link/duelist-library.js";

const GOBLIN = 70368879;
const cardsOf = (add, taken = {}) =>
  relicCards(
    {
      files: new Map([
        ["relics.json", new TextEncoder().encode(JSON.stringify({ add }))],
      ]),
    },
    taken,
  );

test("a relic shows the card its picture was made from", () => {
  const add = [{ key: "bell", art: `rd-icon-${GOBLIN}.webp` }];
  expect(cardsOf(add)).toEqual({ bell: GOBLIN });
  expect(cardsOf(add, { other: GOBLIN })).toEqual({});
});

test("the number of a picture is not taken for a card", () => {
  const add = [{ key: "rd_all_07", art: "rd_all_07.webp" }];
  expect(cardsOf(add).rd_all_07).toBeGreaterThan(1000);
  expect(cardsOf([{ key: "new", art: "rd_all_08.webp" }])).toEqual({});
});
