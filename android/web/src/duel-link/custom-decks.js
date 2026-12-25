// The decks a player built on the Godot screen, which keeps them (android/godot/scripts/deck_book.gd). A deck may be
// unfinished: `missing` then says how many cards it still needs before it can duel.
import { isExtraDeckCard } from "../engine/extra-deck.js";

export const DECK_LIMITS = { min: 40, max: 60, extra: 15, copies: 3 };
const SPELL = 2;
const TRAP = 4;

// Monsters by Level, then Spells, then Traps.
const group = ({ data: { type } }) => (type & TRAP ? 2 : type & SPELL ? 1 : 0);
const inOrder = (a, b) =>
  group(a) - group(b) || b.level - a.level || a.name.localeCompare(b.name);

// saved: {id, title, main, extra} from the screen; cards: Map of id to card. Cards the game does not know, and those
// above a limit, are left out.
export function customDeck({ id, title, main, extra }, cards) {
  const copies = new Map();
  const known = [...main, ...extra]
    .map((code) => cards.get(Number(code)))
    .filter((card) => {
      if (!card) return false;
      copies.set(card.id, (copies.get(card.id) || 0) + 1);
      return copies.get(card.id) <= DECK_LIMITS.copies;
    })
    .sort(inOrder);
  const pick = (inExtra, most) =>
    known
      .filter((card) => isExtraDeckCard(card) === inExtra)
      .slice(0, most)
      .map((card) => card.id);
  const deck = {
    main: pick(false, DECK_LIMITS.max),
    extra: pick(true, DECK_LIMITS.extra),
  };
  const attack = (code) => Number(cards.get(code).atk) || 0;
  const [ace = 0] = [...deck.main, ...deck.extra].sort(
    (a, b) => attack(b) - attack(a),
  );
  const missing = Math.max(0, DECK_LIMITS.min - deck.main.length);
  return {
    id,
    title,
    subtitle: missing ? `Needs ${missing} more` : "Your own deck",
    ace,
    missing,
    custom: true,
    ...deck,
  };
}
