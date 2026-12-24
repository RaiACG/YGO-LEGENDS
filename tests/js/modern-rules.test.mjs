// Duels with Synchro, Xyz, Pendulum and Link cards: when they get Master Rule 5 (src/engine/modern-rules.js), and what the
// board shows for them (src/duel/modern-field.js).
import { describe, expect, it } from "vitest";
import {
  extraZones,
  hasExtraZones,
  linkStats,
  liveLevel,
  modernMarks,
} from "../../android/web/src/duel/modern-field.js";
import {
  MASTER_RULE_5,
  TYPE_LINK,
  TYPE_PENDULUM,
  TYPE_XYZ,
  rulesFor,
} from "../../android/web/src/engine/modern-rules.js";

const FACE_UP = 1,
  FACE_DOWN = 8;
const cards = new Map(
  [
    { id: 1, data: { type: 1 } },
    { id: 2, data: { type: 1 | TYPE_LINK } }, // from a mod
    { id: 3, onDemand: true, data: { type: 1 | TYPE_XYZ } },
  ].map((card) => [card.id, card]),
);
const deck = (...extra) => ({ main: [1], extra });

describe("duel rules", () => {
  it("are Master Rule 5 when either deck has an added modern card", () => {
    expect(rulesFor(null, [deck(), deck(3)], cards)).toBe(MASTER_RULE_5);
  });
  it("stay as they were for other decks, mods' cards included", () => {
    expect(rulesFor(null, [deck(), deck(2)], cards)).toBe(null);
  });
  it("are the ones asked for when a mode names them", () => {
    expect(rulesFor(2, [deck(3)], cards)).toBe(2);
  });
});

describe("the board", () => {
  const board = (own, theirs) => [
    { monsters: Object.assign(Array(7).fill(null), own) },
    { monsters: Object.assign(Array(7).fill(null), theirs) },
  ];
  it("has Extra Monster Zones only under the newer rules", () => {
    expect(hasExtraZones(board())).toBe(true);
    expect(hasExtraZones([{ monsters: Array(5) }, {}])).toBe(false);
  });
  it("shows a shared zone from the side that is using it", () => {
    const theirs = { code: 9 },
      shown = extraZones(board({}, { 6: theirs })).filter((z) => !z.spare);
    expect(shown.map((z) => [z.column, z.player, z.sequence, z.card])).toEqual([
      [4, 1, 6, theirs],
      [6, 0, 6, null],
    ]);
  });
  it("marks Link Arrows, Xyz Materials and Pendulum Scales", () => {
    const link = { level: 2, data: { type: 1 | TYPE_LINK, link_marker: 0x22 } },
      xyz = { data: { type: 1 | TYPE_XYZ } },
      pendulum = { data: { type: 1 | TYPE_PENDULUM } };
    const arrows = modernMarks({ position: FACE_UP }, link, true);
    expect(arrows.match(/--arrow:\d+deg/g)).toEqual([
      "--arrow:90deg",
      "--arrow:180deg",
    ]);
    expect(liveLevel({ level: 0, link: { rating: 2 } }, link)).toBe(2);
    expect(liveLevel({ level: 0, rank: 4 }, { ...xyz, level: 4 })).toBe(4);
    expect(linkStats(link, 1500)).toBe("1500 / LINK-2");
    expect(
      modernMarks({ position: FACE_UP, overlayCards: [1, 2] }, xyz, true),
    ).toContain("2 Xyz Materials");
    const scale = { position: FACE_UP, sequence: 0, leftScale: 7 };
    expect(modernMarks(scale, pendulum, false)).toContain("Pendulum Scale 7");
    expect(modernMarks({ ...scale, sequence: 2 }, pendulum, false)).toBe("");
    expect(modernMarks({ ...scale, position: FACE_DOWN }, link, true)).toBe("");
  });
});
