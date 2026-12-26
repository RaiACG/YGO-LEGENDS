// The late decks of the downloaded duelists do not all wipe the field with Torrential Tribute (rival-decks.js).
import { expect, test } from "vitest";
import { variedDecks } from "../../android/web/src/duel-link/rival-decks.js";

const TORRENTIAL = 53582587;
const [SMALL, TRIPLE, BIG, TRAP] = [1, 2, 3, 4];
const card = (id, type, level) => [id, { id, data: { type, level } }];
const cards = new Map([
  card(SMALL, 1, 4),
  card(TRIPLE, 1, 3),
  card(BIG, 1, 8),
  card(TRAP, 4, 0),
]);
const main = [SMALL, TRIPLE, TRIPLE, TRIPLE, BIG, TRAP];
const deck = (more) =>
  ["#main", ...main, ...more, "#extra", TORRENTIAL].join("\n");
const varied = (path, more = [TORRENTIAL, TORRENTIAL]) =>
  variedDecks({ [path]: deck(more) }, cards)[path];

test("a late deck swaps Torrential Tribute for a small monster of its own", () => {
  // Only one monster has room for another copy, so one of the two traps stays.
  expect(varied("decks/rd-zexal-01-t3.ydk")).toBe(deck([SMALL, TORRENTIAL]));
});

test("some duelists keep one", () => {
  expect(varied("decks/rd-zexal-04-t3-8.ydk")).toBe(deck([SMALL, TORRENTIAL]));
  const single = [TORRENTIAL];
  expect(varied("decks/rd-zexal-04-t3.ydk", single)).toBe(deck(single));
});

test("earlier decks stay as they are", () => {
  const more = [TORRENTIAL, TORRENTIAL];
  expect(varied("decks/rd-zexal-01-t1.ydk")).toBe(deck(more));
});
