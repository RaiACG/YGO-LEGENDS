// The roguelike's records page and the marks of rival and Challenge Level (android/web/src/duel-link).
import { expect, test } from "vitest";
import { recordsScreen } from "../../android/web/src/duel-link/records-screen.js";
import {
  dearerShop,
  isRival,
} from "../../android/web/src/duel-link/run-marks.js";

const state = {
  content: {
    characters: [
      { name: "Yami Yugi", sprite: "dm01.png" },
      { name: "Kaiba", sprite: "dm02.png" },
    ],
    artifacts: { sword: ["Demonic Sword", 100, ""] },
  },
  profile: { runs: 3, wins: 1, character_levels: { 0: 2, 1: -1 } },
  history: [{ deck: [5, 5, 6], loop: 1 }, { deck: [5] }],
  trophies: {
    bosses: [
      { id: 0, beaten: true },
      { id: 1, beaten: false },
    ],
    relics: [{ id: "sword", needs: 5 }],
    count: 1,
  },
};

test("numbers, trophies, levels and the most played cards", () => {
  const { sections } = recordsScreen(state);
  const [runs, wall, relics, open, levels, cards] = sections;
  expect(runs.lines).toContainEqual(["Furthest loop", "2"]);
  expect(wall.title).toContain("1 of 2");
  expect(relics.items[0].locked).toBe(true);
  expect(open.items[0].name).toBe("Kaiba");
  expect(levels.items).toHaveLength(1);
  expect(cards.items).toMatchObject([{ id: 5, owned: 2 }]);
});

test("the rival waits in one duel only", () => {
  const run = { round: 2, rival: { round: 2, opponent: 7 } };
  expect(isRival(run, 7)).toBe(true);
  expect(isRival(run, 8)).toBe(false);
  expect(isRival({ ...run, round: 5 }, 7)).toBe(false);
});

test("the shop costs a quarter more from Level 9", () => {
  expect(dearerShop({ challenge_level: 9 }, 150)).toBe(187);
  expect(dearerShop({ challenge_level: 8 }, 150)).toBe(150);
});
