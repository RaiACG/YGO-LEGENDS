// The Godot screens show a card's artwork for each relic: every relic has one, no two the same.
import fs from "node:fs";
import { expect, test } from "vitest";
import { RELIC_CARDS } from "../../android/web/src/duel-link/relic-cards.js";

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));

test("every relic shows a card of its own", () => {
  const { artifacts, cards } = json("content.json");
  const known = new Set(
    [...cards, ...json("all-cards.json").cards].map((card) => card.id),
  );
  const shown = Object.keys(artifacts).map((key) => RELIC_CARDS[key]);
  for (const [index, key] of Object.keys(artifacts).entries())
    expect(known.has(shown[index]), key).toBe(true);
  expect(new Set(shown).size).toBe(shown.length);
});
