// Searches every card of the game for the Godot deck builder (android/godot/scripts/deck_builder.gd).
import { CARD_FRAMES, CARD_SUBTYPES } from "../deck/deck-filters.js";
import { isExtraDeckCard } from "../engine/extra-deck.js";

export const PAGE = 60; // cards sent at once
const SHORTEST_TEXT = 3; // letters from which the cards' texts are searched too
const MONSTER = 1;
const ATTRIBUTES = [
  "DARK",
  "LIGHT",
  "EARTH",
  "WATER",
  "FIRE",
  "WIND",
  "DIVINE",
];
const LEVELS = Array.from({ length: 13 }, (_, at) => at + 1);

const byName = (a, b) => a.name.localeCompare(b.name);
const isMonster = (card) => !!(card.data.type & MONSTER);
// The highest first; Spells and Traps, which have no such number, last.
const byNumber = (key) => (a, b) =>
  isMonster(b) - isMonster(a) ||
  Number(b[key]) - Number(a[key]) ||
  byName(a, b);
// The first is used unless another is asked for.
const ORDERS = [
  ["atk", "ATK", byNumber("atk")],
  ["defense", "DEF", byNumber("defense")],
  ["level", "Level", byNumber("level")],
  ["name", "A to Z", byName],
];

// Names are compared without accents, case and punctuation: "blue eyes" finds "Blue-Eyes".
const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export class CardFinder {
  constructor(cards) {
    this.rows = cards.map((card) => ({
      card,
      name: ` ${plain(card.name)}`,
      text: plain(card.desc || ""),
    }));
    const races = cards.filter(isMonster).map((card) => card.race);
    // The filters as the screen offers them: [value, label].
    this.filters = {
      kind: [...CARD_FRAMES, ...CARD_SUBTYPES].map(([id, label]) => [
        id,
        label,
      ]),
      attribute: ATTRIBUTES.map((name) => [name, name]),
      race: [...new Set(races)]
        .filter((race) => race && race !== "0")
        .sort()
        .map((race) => [race, race]),
      level: LEVELS.map((level) => [level, `Level ${level}`]),
      order: ORDERS.map(([id, label]) => [id, label]),
    };
  }

  // 0 for a name that has a word starting with what was typed, 1 for one that contains it, 2 for the card's text.
  rank(row, typed) {
    if (!typed || row.name.includes(` ${typed}`)) return 0;
    if (row.name.includes(typed)) return 1;
    return typed.length >= SHORTEST_TEXT && row.text.includes(typed) ? 2 : -1;
  }

  // wish: {text, kind, attribute, race, level, order, from}, all optional. Returns {total, from, cards: [{id, extra}]}.
  find({ text = "", kind, attribute, race, level, order, from = 0 }) {
    const typed = plain(text);
    const isKind = [...CARD_FRAMES, ...CARD_SUBTYPES].find(
      ([id]) => id === kind,
    )?.[2];
    const compare = (ORDERS.find(([id]) => id === order) || ORDERS[0])[2];
    const found = this.rows
      .filter(
        ({ card }) =>
          (!isKind || isKind(card.data.type)) &&
          (!attribute || card.attribute === attribute) &&
          (!race || (isMonster(card) && card.race === race)) &&
          (!level || (isMonster(card) && card.level === level)),
      )
      .map((row) => ({ card: row.card, rank: this.rank(row, typed) }))
      .filter(({ rank }) => rank >= 0)
      .sort((a, b) => a.rank - b.rank || compare(a.card, b.card));
    return {
      total: found.length,
      from,
      cards: found.slice(from, from + PAGE).map(({ card }) => ({
        id: card.id,
        extra: isExtraDeckCard(card),
      })),
    };
  }
}
