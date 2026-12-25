// What the roguelike takes from "Rogue Duelist All-in-One" (tKwNw, https://github.com/tKwNw/Rogue-Duelist-All-In-One):
// its duelists, decks and relics, which android/godot/scripts/duelist_library.gd downloads. Its packs and shop decks stay
// there: this game keeps its own.

// The mod's duelists a run meets: each show's main cast (user, 2026-12-25), like game/run/cast.py for the game's own. The
// others stay in the files, where the mod's rules look for them, but nobody meets or picks them.
export const CAST = [
  "rd-gx-01", // Jaden Yuki
  "rd-gx-02", // Zane Truesdale
  "rd-gx-03", // Aster Phoenix
  "rd-gx-04", // Jesse Anderson
  "rd-gx-05", // Chazz Princeton
  "rd-gx-06", // Alexis Rhodes
  "rd-gx-07", // Dr. Vellian Crowler
  "rd-gx-09", // Yubel
  "rd-gx-10", // Bastion Misawa
  "rd-gx-12", // Syrus Truesdale
  "rd-gx-13", // Tyranno Hassleberry
  "rd-gx-14", // Sartorius Kumar
  "rd-gx-55", // Supreme King Jaden
  "rd-5ds-01", // Yusei Fudo
  "rd-5ds-02", // Jack Atlas
  "rd-5ds-03", // Crow Hogan
  "rd-5ds-04", // Akiza Izinski
  "rd-5ds-05", // Leo
  "rd-5ds-06", // Luna
  "rd-5ds-08", // Dark Signer Kalin Kessler
  "rd-5ds-09", // Antinomy
  "rd-5ds-10", // Dark Signer Carly Carmine
  "rd-5ds-11", // Dark Signer Rex Goodwin
  "rd-5ds-16", // Aporia
  "rd-5ds-17", // Paradox
  "rd-5ds-40", // Sherry LeBlanc
  "rd-zexal-01", // Yuma and Astral
  "rd-zexal-04", // Reginald "Shark" Kastle
  "rd-zexal-07", // Kite Tenjo
  "rd-zexal-09", // Trey
  "rd-zexal-10", // Quattro
  "rd-zexal-11", // Quinton
  "rd-zexal-12", // Rio Kastle
  "rd-zexal-20", // Alito
  "rd-zexal-22", // Vector
  "rd-zexal-23", // Dumon
  "rd-zexal-24", // Mizar
  "rd-arcv-01", // Yuya Sakaki
  "rd-arcv-02", // Zuzu Boyle
  "rd-arcv-03", // Gong Strong
  "rd-arcv-04", // Sylvio Sawatari
  "rd-arcv-05", // Declan Akaba
  "rd-arcv-06", // Yuto
  "rd-arcv-07", // Sora Perse
  "rd-arcv-08", // Shay Obsidian
  "rd-arcv-09", // Lulu Obsidian
  "rd-arcv-10", // Yugo
  "rd-arcv-11", // Rin
  "rd-arcv-12", // Celina
  "rd-arcv-14", // Yuri
  "rd-vrains-01", // Playmaker and Ai
  "rd-vrains-02", // Soulburner
  "rd-vrains-03", // The Gore
  "rd-vrains-04", // Blue Angel
  "rd-vrains-05", // Varis
  "rd-vrains-06", // Ghost Gal
  "rd-vrains-08", // Akira Zaizen
  "rd-vrains-09", // Spectre
  "rd-vrains-65", // Bohman
];

// Relics whose picture shows a card that already stands for another relic: the card they show here.
const OWN_ART = {};

// Duelists of the cast who join after a run won with someone outside it: who has to win instead.
const STAND_INS = [
  ["rd-5ds-13", "Kalin Kessler", "rd-5ds-02", "Jack Atlas"],
  ["rd-5ds-14", "Carly Carmine", "rd-5ds-01", "Yusei Fudo"],
  ["rd-5ds-15", "Primo", "rd-5ds-02", "Jack Atlas"],
  ["rd-gx-15", "Jaden/Yubel", "rd-gx-01", "Jaden Yuki"],
];
// The files that say how duelists join.
const RECRUITING = /^achievements\.json$|\/progression\.py$/;
const withStandIns = (text) =>
  STAND_INS.reduce(
    (now, [key, name, other, otherName]) =>
      now
        .replaceAll(`rd_run_win_${key}`, `rd_run_win_${other}`)
        .replaceAll(`run with ${name}.`, `run with ${otherName}.`),
    text,
  );

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// texts: {path: text} of the mod. Returns the files as mods/mod-merge.js reads them.
export const modFiles = (texts) =>
  new Map(
    Object.entries(texts).map(([path, text]) => [
      path,
      encoder.encode(RECRUITING.test(path) ? withStandIns(text) : text),
    ]),
  );

// The card each of the mod's relics shows: the one its picture was made from ("rd-icon-<card id>.webp"), like the game's
// own relics (relic-cards.js), or another one where that card already stands for a relic. taken: {relic: card id}.
export function relicCards(mod, taken) {
  const { add } = JSON.parse(decoder.decode(mod.files.get("relics.json")));
  const used = new Set(Object.values(taken));
  const cards = {};
  for (const { key, art } of add) {
    const card = OWN_ART[key] ?? Number(/\d+/.exec(art || "")?.[0]);
    if (!card || used.has(card)) continue;
    used.add(card);
    cards[key] = card;
  }
  return cards;
}
