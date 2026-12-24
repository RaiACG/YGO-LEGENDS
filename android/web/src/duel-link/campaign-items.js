// What the roguelike's screens (campaign-screens.js) are made of: cards, relics, packs, people and buttons as plain JSON
// for Godot. `send` on an item or button is [action, value], which Godot sends back when it is tapped.

const PICTURE_FILE = /\.(png|svg|jpe?g|webp|gif)$/i;

export const cardItem = (id, more = {}) => ({ kind: "card", id, ...more });

export function relicItem(content, key, more = {}) {
  const [name, , text] = content.artifacts[key] || [key, 0, ""];
  const art = String(content.artifactInfo[key]?.art ?? "");
  return {
    kind: "relic",
    id: key,
    name,
    text,
    picture: `relics/${PICTURE_FILE.test(art) ? art : `${art}.jpg`}`,
    ...more,
  };
}

export function packItem(content, id, more = {}) {
  const pack = content.packs.find((one) => one.id === id);
  return {
    kind: "pack",
    id,
    name: pack?.name || id,
    text: pack ? `${pack.size || 9} cards` : "",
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
