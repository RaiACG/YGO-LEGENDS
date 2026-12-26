// What the roguelike's screens (campaign-screens.js) are made of: cards, relics, packs, people and buttons as plain JSON
// for Godot. `send` on an item or button is [action, value], which Godot sends back when it is tapped.

import { RELIC_CARDS } from "./relic-cards.js";

// Every booster of a run holds as many (campaign_expansion.open_pack), whatever the real one held.
export const PACK_CARDS = 9;

export const cardItem = (id, more = {}) => ({ kind: "card", id, ...more });

export function relicItem(content, key, more = {}) {
  const [name, , text] = content.artifacts[key] || [key, 0, ""];
  return {
    kind: "relic",
    id: key,
    name,
    text,
    art: RELIC_CARDS[key] ?? content.relicCards?.[key],
    ...more,
  };
}

export function packItem(content, id, more = {}) {
  const pack = content.packs.find((one) => one.id === id);
  return {
    kind: "pack",
    id,
    name: pack?.name || id,
    text: pack
      ? `${PACK_CARDS} cards: staples and cards that fit your Deck`
      : "",
    picture: `packs/${id}.jpg`,
    ...more,
  };
}

export function personItem(content, id, more = {}) {
  const person = content.characters[id];
  return {
    kind: "person",
    id,
    name: person.name,
    picture: person.sprite,
    ...more,
  };
}

export const wordItem = (name, more = {}) => ({ kind: "word", name, ...more });

export const button = (label, send, more = {}) => ({ label, send, ...more });
