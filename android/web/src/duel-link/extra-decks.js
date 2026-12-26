// Extra Decks for the opponents of a run (all-eras.js). Most of their decks had none, or a few cards they never got to
// use, so cards that answer an Extra Deck Summon were dead in the player's hand (user, 2026-12-26). Each deck gets what
// its era plays: Fusions in the first years and GX, then Synchro, Xyz and Link Monsters, with the cards that Summon them
// in place of the deck's weakest ones. Its size stays the same.
const TYPE = {
  monster: 0x1,
  spell: 0x2,
  normal: 0x10,
  fusion: 0x40,
  ritual: 0x80,
  tuner: 0x1000,
  synchro: 0x2000,
  xyz: 0x800000,
  pendulum: 0x1000000,
  link: 0x4000000,
};
const EXTRA = TYPE.fusion | TYPE.synchro | TYPE.xyz | TYPE.link;
const LEVEL_BITS = 0xff; // a Pendulum Monster's scales are in the bits above
// What a Fusion deck plays beside its materials: Polymerization, Fusion Sage, which searches it, and King of the Swamp,
// which searches it too or stands in for a material. Searches are what cards like "Ash Blossom" wait for.
const FUSION_CARDS = [
  [24094653, 3],
  [26902560, 1],
  [79109599, 2],
];
// Special Summons Fusion Monsters of Level 6 or lower by itself.
const MAGICAL_SCIENTIST = 34206604;
const SCIENTISTS = 1;
const COPIES = 3;
const FEW = 2;
const EXTRA_SIZE = 8; // a deck with this many Extra Deck cards gets no more
const EACH_KIND = 5; // most new cards of one kind
const TUNERS = 9;
const SMALL_LEVEL = 4;
const LEVEL_SHARE = 8; // Xyz need this many monsters of their Level in the deck
const LEAST_ATTACK = 1900;
// The first duel is an easy one.
// Thunder Dragon finds its other copies, so its Fusion comes out more often than any: for one deck in this many.
const THUNDER = { part: 31786629, fusion: 54752875, oneIn: 2 };
const OPENING = /(?:^|\/)tutorial-/;
const OPENING_ATTACK = 2200;
// The strongest decks of the first years keep their good cards: they get the one Fusion that needs the least room.
const STRONG = /^data\/decks\/.*tier-?[34]/;
// What a fitting Type or Attribute is worth beside ATK, and how far chance moves a card, so that not everyone plays the same.
const SAME_RACE = 500;
const SAME_ATTRIBUTE = 300;
const CHANCE = 700;
const THEME_COPIES = 5; // an archetype with this many cards in the deck is its theme, which stays
const HELD_MATERIAL = 400; // for each copy of a Fusion's materials the deck already plays

const DRAWBACK =
  /cannot (?:declare an )?attack|you take|destroy this card|Cannot be Special Summoned|must (?:first )?be|You can only control/i;
const GENERIC = {
  synchro: /^1 Tuner \+ 1(?:\+| or more) non-Tuner monsters?\s*(?:\n|$)/i,
  xyz: /^2 Level (\d+) monsters\s*(?:\n|$)/i,
  link: /^(?:2|3|2\+|3\+) (?:Effect )?Monsters\s*(?:\n|$)/i,
};
// What an era's duelists Summon, the main thing first.
const KINDS = {
  dm: ["fusion"],
  gx: ["fusion"],
  synchro: ["synchro"],
  xyz: ["xyz"],
  pendulum: ["xyz", "synchro"],
  link: ["link", "xyz"],
};

const has = (card, type) => !!(card?.data?.type & type);
const levelOf = (card) => card.data.level & LEVEL_BITS;
const attackOf = (card) => Number(card.atk) || 0;
const strengthOf = (card) =>
  Math.max(attackOf(card), Number(card.defense) || 0);
const setsOf = (card) => card?.data?.setcodes || [];
const firstLine = (card) => card.desc.trim().split("\n")[0];

// A number from 0 to 1 that is always the same for a deck and a card.
function chance(name, id) {
  let hash = id;
  for (const letter of name)
    hash = (Math.imul(hash, 31) + letter.charCodeAt(0)) >>> 0;
  return (Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d) >>> 0) / 2 ** 32;
}

function parse(text) {
  const [head, rest = ""] = text.split("#extra");
  const [extra, side = ""] = rest.split("!side");
  const ids = (part) => (part.match(/^\d+/gm) || []).map(Number);
  return { main: ids(head), extra: ids(extra), side: ids(side) };
}

const written = ({ main, extra, side }) =>
  ["#main", ...main, "#extra", ...extra, "!side", ...side, ""].join("\n");

const most = (values) => {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
};

// What was found in a pool, which over a thousand decks share: {kind: cards} by pool.
const found = new WeakMap();
function once(pool, kind, find) {
  if (!found.has(pool)) found.set(pool, {});
  return (found.get(pool)[kind] ??= find());
}

// One deck while it is changed. cards: all cards by id. pool: those of its era and before.
class Deck {
  constructor(name, text, cards, pool) {
    Object.assign(this, parse(text), { name, cards, pool });
    this.kept = new Set();
    const monsters = this.monsters();
    this.race = most(monsters.map(({ race }) => race));
    const sets = this.main.flatMap((id) => setsOf(cards.get(id)));
    this.themes = new Set(
      sets.filter(
        (set) => sets.filter((other) => other === set).length >= THEME_COPIES,
      ),
    );
    this.attribute = most(monsters.map(({ attribute }) => attribute));
  }

  monsters() {
    return this.main
      .map((id) => this.cards.get(id))
      .filter((card) => has(card, TYPE.monster));
  }

  count(id) {
    return this.main.filter((other) => other === id).length;
  }

  // How well a card suits this deck.
  worth(card) {
    return (
      attackOf(card) +
      (card.race === this.race ? SAME_RACE : 0) +
      (card.attribute === this.attribute ? SAME_ATTRIBUTE : 0) +
      chance(this.name, card.id) * CHANCE
    );
  }

  // The main deck cards that may go, the least useful first: weak monsters, or Spells and Traps it has several of.
  // Cards that others name in their text stay.
  spare(monsters) {
    const all = [...new Set(this.main)].map((id) => this.cards.get(id));
    const named = new Set(
      all.flatMap((card) =>
        [...(card?.desc || "").matchAll(/"([^"]+)"/g)]
          .map(([, name]) => name)
          .filter((name) => name !== card.name),
      ),
    );
    const value = (card) =>
      strengthOf(card) + (has(card, TYPE.normal) ? 0 : SAME_RACE);
    return this.main
      .map((id) => this.cards.get(id))
      .filter(
        (card) =>
          card &&
          has(card, TYPE.monster) === monsters &&
          !this.kept.has(card.id) &&
          !named.has(card.name) &&
          !setsOf(card).some((set) => this.themes.has(set)) &&
          (!monsters || levelOf(card) <= SMALL_LEVEL) &&
          !has(card, TYPE.ritual),
      )
      .sort((a, b) =>
        monsters ? value(a) - value(b) : this.count(b.id) - this.count(a.id),
      );
  }

  // Brings a card to `copies` in the main deck; each new one takes the place of a card of the same sort if it can.
  raise(id, copies) {
    this.kept.add(id);
    const monster = has(this.cards.get(id), TYPE.monster);
    while (this.count(id) < copies) {
      const out = this.spare(monster)[0] ?? this.spare(!monster)[0];
      if (!out) return;
      this.main[this.main.indexOf(out.id)] = id;
    }
  }

  // Adds the best of these to the Extra Deck, one copy each.
  extend(candidates, limit = EACH_KIND) {
    const best = candidates
      .filter(({ id }) => !this.extra.includes(id))
      .sort((a, b) => this.worth(b) - this.worth(a));
    const room = Math.min(limit, EXTRA_SIZE - this.extra.length);
    this.extra.push(...best.slice(0, Math.max(0, room)).map(({ id }) => id));
  }

  generic(kind) {
    return once(this.pool, kind, () =>
      this.pool.filter(
        (card) =>
          has(card, TYPE[kind]) &&
          GENERIC[kind].test(card.desc.trim().replaceAll("\r", "")) &&
          attackOf(card) >= LEAST_ATTACK &&
          !DRAWBACK.test(card.desc),
      ),
    );
  }
}

// The cards a Fusion names as its materials, or null when it is made of others or of cards beyond the era.
function materials(fusion, byName) {
  const line = firstLine(fusion);
  const names = [...line.matchAll(/"([^"]+)"/g)].map(([, name]) => name);
  if (names.length < 2 || line.replace(/"[^"]+"/g, "").match(/[a-z]/i))
    return null;
  const found = names.map((name) => byName.get(name));
  return found.every((card) => card && !has(card, EXTRA)) ? found : null;
}

// The Fusions made of named monsters: [{card, parts}].
const namedFusions = (pool) =>
  once(pool, "fusion", () => {
    const byName = new Map(pool.map((card) => [card.name, card]));
    return pool
      .filter((card) => has(card, TYPE.fusion))
      .map((card) => ({ card, parts: materials(card, byName) }))
      .filter(({ parts }) => parts);
  });

// The Fusion of two small monsters that suits a deck best. Materials that are good monsters themselves are no dead cards.
function fusionPair(deck, fusions) {
  const worth = ({ card, parts }) =>
    parts.reduce(
      (all, part) => all + deck.count(part.id) * HELD_MATERIAL + attackOf(part),
      deck.worth(card),
    );
  const [best] = fusions
    .filter(
      ({ card, parts }) =>
        attackOf(card) >= LEAST_ATTACK &&
        parts.length === 2 &&
        parts[0] !== parts[1] &&
        parts.every(
          (part) => levelOf(part) <= SMALL_LEVEL || deck.count(part.id),
        ),
    )
    .sort((a, b) => worth(b) - worth(a));
  return best;
}

const ADD = {
  // The Fusions the deck holds the materials for, and one whose materials it gets.
  fusion(deck) {
    const isOpening = OPENING.test(deck.name);
    const isStrong = STRONG.test(deck.name);
    const strongest = isOpening ? OPENING_ATTACK : Infinity;
    const fusions = namedFusions(deck.pool).filter(
      ({ card }) => attackOf(card) <= strongest,
    );
    const pair = isStrong ? null : fusionPair(deck, fusions);
    if (pair) {
      for (const { id } of pair.parts) deck.raise(id, COPIES);
      deck.extra.push(pair.card.id, pair.card.id);
    }
    const thunders = chance(deck.name, THUNDER.part) < 1 / THUNDER.oneIn;
    if (isStrong || (thunders && !isOpening)) {
      deck.raise(THUNDER.part, COPIES);
      deck.extra.push(THUNDER.fusion, THUNDER.fusion);
    }
    for (const [id, copies] of FUSION_CARDS)
      deck.raise(id, isStrong ? Math.min(copies, FEW) : copies);
    if (!isOpening) deck.raise(MAGICAL_SCIENTIST, SCIENTISTS);
    deck.extend(
      fusions
        .filter(({ parts }) => parts.every(({ id }) => deck.count(id)))
        .map(({ card }) => card),
    );
  },

  // Synchro Monsters of the Levels its Tuners reach, with Tuners where it has few.
  synchro(deck) {
    const tuners = () =>
      deck.monsters().filter((card) => has(card, TYPE.tuner));
    const missing = TUNERS - tuners().length;
    const fitting = once(deck.pool, "tuner", () =>
      deck.pool.filter(
        (card) =>
          has(card, TYPE.tuner) &&
          !has(card, EXTRA | TYPE.pendulum) &&
          levelOf(card) <= SMALL_LEVEL &&
          !DRAWBACK.test(card.desc),
      ),
    ).toSorted((a, b) => deck.worth(b) - deck.worth(a));
    for (const { id } of fitting.slice(0, Math.ceil(missing / COPIES)))
      deck.raise(id, COPIES);
    const levels = new Set(
      tuners().flatMap((tuner) =>
        deck
          .monsters()
          .filter((card) => !has(card, TYPE.tuner))
          .filter((card) => levelOf(card) <= SMALL_LEVEL)
          .map((card) => levelOf(card) + levelOf(tuner)),
      ),
    );
    deck.extend(
      deck.generic("synchro").filter((card) => levels.has(levelOf(card))),
    );
  },

  // Xyz Monsters of the Ranks its small monsters make.
  xyz(deck) {
    const share = (level) =>
      deck.monsters().filter((card) => levelOf(card) === level).length;
    deck.extend(
      deck
        .generic("xyz")
        .filter((card) => levelOf(card) <= SMALL_LEVEL)
        .filter((card) => share(levelOf(card)) >= LEVEL_SHARE),
    );
  },

  link(deck) {
    deck.extend(deck.generic("link"));
  },
};

// name: the deck's file. text: its .ydk. era: whose duelist plays it. pools: the cards of each era and those before
// it.
export function withExtraDeck(name, text, era, { cards, pools }) {
  const deck = new Deck(name, text, cards, pools[era]);
  if (deck.extra.length >= EXTRA_SIZE) return text;
  for (const kind of KINDS[era]) ADD[kind](deck);
  return written(deck);
}
