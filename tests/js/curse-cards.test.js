// A boss's curses stand among its relics in a duel, each with a picture of its own (user, 2026-12-26: Miller emptied ten
// cards into the Graveyard and nothing in the duel said why).
import fs from "node:fs";
import { expect, test } from "vitest";
import { curseItem } from "../../android/web/src/duel-link/campaign-items.js";
import { CURSE_CARDS } from "../../android/web/src/duel-link/curse-cards.js";
import { RELIC_CARDS } from "../../android/web/src/duel-link/relic-cards.js";

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const content = json("content.json");

test("every curse has a card that no other curse or relic shows", () => {
  const ids = new Set(
    [...content.cards, ...json("all-cards.json").cards].map(({ id }) => id),
  );
  const pictures = Object.values(CURSE_CARDS);
  const relics = new Set(Object.values(RELIC_CARDS));
  expect(Object.keys(CURSE_CARDS).sort()).toEqual(
    Object.keys(content.curses).sort(),
  );
  expect(new Set(pictures).size).toBe(pictures.length);
  expect(pictures.filter((id) => !ids.has(id) || relics.has(id))).toEqual([]);
});

test("a curse says what it does at the run's level", () => {
  const plain = curseItem(content, "miller", 0);
  expect(plain).toMatchObject({ id: "curse:miller", name: "Curse: Miller" });
  expect(plain.text).toContain("10 cards");
  expect(curseItem(content, "miller", 2).text).not.toBe(plain.text);
});
