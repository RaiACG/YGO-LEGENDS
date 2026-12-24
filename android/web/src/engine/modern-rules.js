// Which duel rules a duel uses. Synchro, Xyz, Pendulum and Link cards from outside the campaign pool (all-cards.js) need
// Master Rule 5, with Pendulum Zones and Extra Monster Zones; every other duel keeps the campaign's rules. Mods that add
// such cards to the campaign also keep them, so their duels and replays do not change. Used by engine.js.
import { isPoolCard } from "../cards/all-cards.js";

export const MASTER_RULE_5 = 5;
export const TYPE_SYNCHRO = 0x2000;
export const TYPE_XYZ = 0x800000;
export const TYPE_PENDULUM = 0x1000000;
export const TYPE_LINK = 0x4000000;
const MODERN_TYPES = TYPE_SYNCHRO | TYPE_XYZ | TYPE_PENDULUM | TYPE_LINK;

// Does this card need the newer rules?
export const isModernCard = (card) =>
  !!card && !isPoolCard(card) && !!(card.data?.type & MODERN_TYPES);

// The rules to start a duel with: the ones asked for, else Master Rule 5 if a deck ({main, extra}) has a modern card.
export function rulesFor(rules, decks, cardsById) {
  if (rules !== null && rules !== undefined) return rules;
  return decks.some((deck) =>
    [...deck.main, ...(deck.extra || [])].some((code) =>
      isModernCard(cardsById.get(code)),
    ),
  )
    ? MASTER_RULE_5
    : null;
}
