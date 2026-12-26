// The roguelike's journey through every era of the card game, for the Godot screen: two mods laid over the campaign's
// files (mods/mod-merge.js).
//   erasMod()      this game's own part: the real boosters of the later eras (assets/data/era-packs.json), every card of
//                  the game, the player's own duelist (own-duelist.js), and the run's route from GX to today (a run timeline, game/run/run_timeline.py)
//   duelistsMod()  "Rogue Duelist All-in-One" by tKwNw, downloaded once to the phone (duelist-library.js): its duelists,
//                  decks and relics. Its packs are left out: every duelist opens ours of the same era.
import {
  modCards,
  patchCampaign,
  patchContent,
  patchEngineData,
  patchScripts,
} from "../mods/mod-merge.js";
import { CAST, modFiles, relicCards } from "./duelist-library.js";
import { withExtraDeck } from "./extra-decks.js";
import { OWN_KEY, ownCharacter } from "./own-duelist.js";
import { RELIC_CARDS } from "./relic-cards.js";
import { variedDecks } from "./rival-decks.js";

const MOD_ID = "all-eras";
const TIMELINE = "journey";
// The route before the first years left it (user, 2026-12-26: "there is legit no interaction"), for the runs begun on it.
const OLD_TIMELINE = "all-eras";
const BASE_ERA = "dm";
const LAST_ERA = "modern";
// Whom the last duel of a run may be against: the hero of every show after the first.
const HEROES = [
  "rd-gx-01",
  "rd-5ds-01",
  "rd-zexal-01",
  "rd-arcv-01",
  "rd-vrains-01",
];
// The route: three duels an era, the last one a boss, one of `bosses`. `keys` starts the key of an era's duelists, `tiers` names the
// strength of their decks (1-3, 0 the opening duel), which rises on the way.
const ERAS = [
  {
    id: BASE_ERA,
    name: "Duel Monsters",
    keys: "",
    tiers: [0, 1, 1],
    bosses: [1, 6, 7, 11],
  },
  {
    id: "gx",
    name: "GX",
    keys: "rd-gx-",
    tiers: [1, 1, 2],
    bosses: ["rd-gx-02", "rd-gx-09", "rd-gx-14", "rd-gx-55"],
  },
  {
    id: "synchro",
    name: "5D's",
    keys: "rd-5ds-",
    tiers: [1, 2, 2],
    bosses: ["rd-5ds-02", "rd-5ds-11", "rd-5ds-16", "rd-5ds-17"],
  },
  {
    id: "xyz",
    name: "ZEXAL",
    keys: "rd-zexal-",
    tiers: [2, 2, 2],
    bosses: ["rd-zexal-04", "rd-zexal-07", "rd-zexal-22"],
  },
  {
    id: "pendulum",
    name: "ARC-V",
    keys: "rd-arcv-",
    tiers: [2, 2, 3],
    bosses: ["rd-arcv-05", "rd-arcv-06", "rd-arcv-14"],
  },
  {
    id: "link",
    name: "VRAINS",
    keys: "rd-vrains-",
    tiers: [2, 3, 3],
    bosses: ["rd-vrains-02", "rd-vrains-05", "rd-vrains-65"],
  },
  {
    id: "modern",
    name: "Champions",
    keys: "",
    tiers: [3, 3, 3],
    bosses: HEROES,
  },
];
// Who waits at the end: each show's heroes and their rivals.
const CHAMPIONS = [
  "rd-gx-01", // Jaden Yuki
  "rd-gx-02", // Zane Truesdale
  "rd-gx-55", // Supreme King Jaden
  "rd-5ds-01", // Yusei Fudo
  "rd-5ds-02", // Jack Atlas
  "rd-5ds-16", // Aporia
  "rd-zexal-01", // Yuma and Astral
  "rd-zexal-07", // Kite Tenjo
  "rd-zexal-04", // Reginald "Shark" Kastle
  "rd-arcv-01", // Yuya Sakaki
  "rd-arcv-05", // Declan Akaba
  "rd-vrains-01", // Playmaker and Ai
  "rd-vrains-02", // Soulburner
  "rd-vrains-05", // Varis
  "rd-vrains-65", // Bohman
];
// The packs a duelist starts with: two of the one that fits their decks best, one of the next best, one of the first
// years, whose cards every deck can use.
const FIRST_YEARS_PACK = "EN-MFC";
const OWN_DECK = /^data\/decks\/.*\.ydk$/;
const DECK = /^decks\/(.*)\.ydk$/;

const encoder = new TextEncoder();
const file = (value) => encoder.encode(JSON.stringify(value));

const mod = (id, name, files) => ({
  id,
  name,
  manifest: { id, name },
  files,
  trusted: true,
  enabled: true,
  options: {},
});

const eraOf = (key) => ERAS.find((era) => era.keys && key.startsWith(era.keys));

// The run's routes. duelists: the keys of all downloaded duelists, of whom only those in CAST appear.
function timelines(duelists) {
  // Whom each era brings; the first years kept the game's own choice.
  const cast = (era) => {
    if (era.id === BASE_ERA) return { remove: duelists };
    if (era.id === LAST_ERA) return { opponents: CHAMPIONS };
    return { opponents: CAST.filter((key) => key.startsWith(era.keys)) };
  };
  const stops = (eras) =>
    eras.flatMap((era) =>
      era.tiers.map((tier, at) => ({
        type: "duel",
        name: era.name,
        code: era.id,
        tier,
        boss: at === era.tiers.length - 1,
        fill: false, // never anyone else, however few are left
        ...(at < era.tiers.length - 1 ? cast(era) : { opponents: era.bosses }),
      })),
    );
  const route = (id, eras) => ({
    id,
    name: "All Eras",
    endless: true,
    unlocks: true,
    stops: stops(eras),
  });
  return {
    timelines: [
      route(
        TIMELINE,
        ERAS.filter((era) => era.id !== BASE_ERA),
      ),
      route(OLD_TIMELINE, ERAS),
    ],
    default: TIMELINE,
  };
}

// packs: era-packs.json. allCards: the cards of all-cards.json. known: the card ids the campaign already has.
function erasMod({ packs, allCards, known, duelists }) {
  const cards = allCards.filter(({ id }) => !known.has(id));
  return mod(
    MOD_ID,
    "All Eras",
    new Map([
      ["packs.json", file({ add: packs })],
      ["characters.json", file({ add: [ownCharacter(packs)] })],
      ["cards/cards.json", file({ add: cards })],
      ["timeline.json", file(timelines(duelists))],
    ]),
  );
}

const cardsOf = (deck) => (deck.match(/^\d+/gm) || []).map(Number);

// The era's packs, best fit for these cards first: how many copies of its cards the decks play, less for big packs.
function fittingPacks(cards, packs) {
  const score = (pack) => {
    const ids = new Set([...pack.common, ...pack.rare]);
    return cards.filter((id) => ids.has(id)).length ** 2 / ids.size;
  };
  return packs
    .map((pack) => [score(pack), pack.id])
    .sort((a, b) => b[0] - a[0]);
}

// One duelist with our packs in place of the mod's own.
function withOurPacks(duelist, packs, texts) {
  const era = eraOf(duelist.key);
  const cards = (duelist.opponent?.decks || []).flatMap((name) =>
    cardsOf(texts[`decks/${name}.ydk`] || ""),
  );
  const [[, best], [, next]] = fittingPacks(
    cards,
    packs.filter((pack) => pack.era === era.id),
  );
  const starting = [best, best, next, FIRST_YEARS_PACK];
  return {
    ...duelist,
    pack: best,
    starting_packs: starting,
    loadouts: (duelist.loadouts || []).map((loadout) => ({
      ...loadout,
      starting_packs: starting,
    })),
  };
}

// texts: the mod's text files, {path: text}. Returns {mod, duelists: the keys it adds}.
function duelistsMod(texts, packs) {
  const manifest = JSON.parse(texts["mod.json"]);
  const roster = JSON.parse(texts["characters.json"]);
  // The mod's bosses of no era are left out.
  const duelists = roster.add.filter(({ key }) => eraOf(key));
  const files = modFiles(texts);
  files.set(
    "characters.json",
    file({
      ...roster,
      add: duelists.map((duelist) => withOurPacks(duelist, packs, texts)),
    }),
  );
  return {
    mod: { ...mod(manifest.id, manifest.name, files), manifest },
    duelists: duelists.map(({ key }) => key),
  };
}

// The cards of each era and all before it: those of the first years, then what the era's packs brought.
function cardPools(firstYears, packs, cards) {
  const pools = {};
  let ids = firstYears.map(({ id }) => id);
  for (const { id } of ERAS) {
    const fresh = packs.filter(({ era }) => era === id);
    ids = [
      ...ids,
      ...fresh.flatMap(({ common, rare }) => [...common, ...rare]),
    ];
    pools[id] = [...new Set(ids)].map((id) => cards.get(id)).filter(Boolean);
  }
  return pools;
}

// Gives every opponent an Extra Deck of their era: the game's own duelists in `files`, the downloaded ones in the texts
// returned.
function withExtraDecks(files, texts, cards, pools) {
  const own = Object.keys(files).filter((path) => OWN_DECK.test(path));
  const theirs = Object.keys(texts).filter((path) => DECK.test(path));
  const known = { cards, pools };
  for (const path of own)
    files[path] = withExtraDeck(path, files[path], BASE_ERA, known);
  const changed = { ...texts };
  for (const path of theirs) {
    const era = eraOf(DECK.exec(path)[1])?.id;
    if (era) changed[path] = withExtraDeck(path, texts[path], era, known);
  }
  return changed;
}

// Lays both mods over the campaign's files (campaign-files.json, changed in place). allCards: the cards of
// all-cards.json. Returns the mods, in load order.
export function joinEras(files, texts, allCards) {
  const packs = JSON.parse(files["data/era-packs.json"]);
  const own = ["data/era-cards.json", "data/custom-cards.json"].flatMap(
    (name) => JSON.parse(files[name]),
  );
  const cards = new Map([...allCards, ...own].map((card) => [card.id, card]));
  const firstYears = JSON.parse(files["data/era-cards.json"]);
  const pools = cardPools(firstYears, packs, cards);
  const decks = withExtraDecks(files, variedDecks(texts, cards), cards, pools);
  const library = duelistsMod(decks, packs);
  const added = modCards([library.mod]).added.map(({ card }) => card);
  const known = new Set([...own, ...added].map(({ id }) => id));
  const { duelists } = library;
  const mods = [library.mod, erasMod({ packs, allCards, known, duelists })];
  const problems = [];
  patchCampaign(files, mods, problems);
  if (problems.length) console.warn("All eras:", problems);
  return mods;
}

// The screens' content (content.json, changed in place) after Python has read the mods. built: what Python made of them
// (campaign-host.js). pictures: the folder of the downloaded portraits.
export function showEras(content, mods, built, pictures) {
  patchContent(content, mods);
  const { characters, playable, packs, artifacts, curses } = built;
  Object.assign(content, {
    pictures,
    characters,
    packs,
    playable: playable.filter((id) => {
      const key = characters[id].mod_key;
      return !key || key === OWN_KEY || CAST.includes(key);
    }),
  });
  Object.assign(content.artifacts, artifacts);
  Object.assign(content.curses, curses);
  for (const character of characters)
    if (character.sprite?.startsWith("rd-"))
      character.sprite = pictures + character.sprite;
  content.relicCards = relicCards(mods[0], RELIC_CARDS);
}

// The relics of the later eras share the code that hangs their effects on a card (bind). It learns here which relic it
// works for, and gives the effect that relic's description (mod_hooks.STAT_TAGS) instead of a nameless one.
const BINDS = "R.installed[id]=true";
const REMEMBERS =
  "R.installed[id]=true R.relicUse=R.relicUse or {} R.relicUse[id]=ShadowRelicNow";
const EFFECT_TEXT =
  /(e:SetDescription\()(R\.prompts\[id\] or 1150|\d+)(\)\s*e:SetType\(EFFECT_TYPE_(?:IGNITION|QUICK_O)\))/g;
const RULE = /R\.rules\["([^"]+)"\]/g;
export function nameEraRelics(script) {
  if (!script.includes(BINDS)) return script;
  return script
    .replace(EFFECT_TEXT, (_all, before, text, after, at) => {
      const rule = [...script.slice(0, at).matchAll(RULE)].at(-1)?.[1];
      const id = text.startsWith("R.") ? "id" : JSON.stringify(rule);
      return `${before}R.relicUse[${id}] or ${text}${after}`;
    })
    .replaceAll(BINDS, REMEMBERS);
}

// What the rules engine needs of the mods: the cards it does not know with their numbers, and every rule and card script
// of theirs.
export function eraRules(engine, content, mods) {
  const data = Object.fromEntries(
    Object.entries(patchEngineData({}, mods)).filter(
      ([id]) => !engine.data[id],
    ),
  );
  const scripts = patchScripts(
    { "utility.lua": engine.scripts["utility.lua"] },
    mods,
  );
  for (const [name, script] of Object.entries(scripts))
    scripts[name] = nameEraRelics(script);
  const cards = [...content.cards, ...content.tokenCards].filter(
    ({ id }) => id in data,
  );
  return { cards, data, scripts };
}
