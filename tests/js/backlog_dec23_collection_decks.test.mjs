// Dec 23 backlog (Discord Dec 23, TricMagic: "option to see saved decks in collection?"; dev: "Why not, also allow
// players to make new custom decks from there"): Collection › My decks lists the saved decks and a "+ New Deck" tile.
import { describe, expect, it } from "vitest";

const store = new Map();
globalThis.localStorage ??= {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
globalThis.document ??= {
  documentElement: { classList: { toggle() {}, add() {}, remove() {} }, style: {} },
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => ({ style: {}, classList: { add() {} } }),
};
globalThis.window ??= globalThis;
globalThis.addEventListener ??= () => {};
globalThis.Audio ??= class { play() { return Promise.resolve(); } pause() {} };

const { collectionDeckList, collectionDecksMarkup } = await import(
  "../../android/web/src/deck/collection-decks.js"
);

const content = {
  characters: { 1: { name: "Yugi Muto", sprite: "characters/1.png" } },
  cards: [
    { id: 46986414, name: "Dark Magician", data: { type: 0x11 } },
    { id: 83764718, name: "Monster Reborn", data: { type: 2 } },
  ],
};
const cpuDecks = { 1: [{ label: "Tier 1", main: [], extra: [] }] };
const saved = {
  "custom:2": { title: "Spellcasters", deck: { main: [83764718, 46986414], extra: [] } },
  "1:Tier 1": { title: "Yugi Muto", deck: { main: [46986414], extra: [] } },
  "9:Tier 1": { title: "Gone", deck: { main: [46986414], extra: [] } },
  "custom:3": { title: "Mod deck", scope: "mods:x", deck: { main: [], extra: [] } },
};

describe("Collection › My decks", () => {
  it("lists custom decks, then edited character decks the editor can open", () => {
    const list = collectionDeckList(content, cpuDecks, saved);
    expect(list.map((o) => o.key)).toEqual(["custom:2", "1:Tier 1"]);
    expect(list[0].label).toBe("Custom deck");
  });
  it("draws a New Deck tile and one tile per deck with its first monster", () => {
    const html = collectionDecksMarkup(content, collectionDeckList(content, cpuDecks, saved));
    expect(html).toContain('data-do="collection-deck" data-key=""');
    expect(html).toContain("assets/cards/46986414.jpg");
    expect(html).toContain("assets/characters/1.png");
    expect(html).toContain('data-do="collection-deck-delete" data-key="custom:2"');
  });
  it("says there are no decks yet when the list is empty", () => {
    expect(collectionDecksMarkup(content, [])).toContain("No saved decks yet");
  });
});
