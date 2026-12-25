// The decks the Godot duel screen offers: two of its own, by card name ([name, copies]), those with a plan of their own
// (ai/pilots/) and the campaign duelists' decks from content.json.
import { PLANNED_DECKS } from "../ai/pilots/planned-decks.js";

const OWN_DECKS = {
  "blue-eyes": {
    title: "Blue-Eyes White Dragon",
    ace: "Blue-Eyes White Dragon, the White Phantom Beast",
    main: [
      ["Blue-Eyes White Dragon", 3],
      ["Blue-Eyes White Dragon, the White Phantom Beast", 2],
      ["Deep-Eyes White Dragon, the Blue Abyss", 1],
      ["Blue-Eyes Alternative White Dragon", 3],
      ["Blue-Eyes Abyss Dragon", 1],
      ["Blue-Eyes Jet Dragon", 1],
      ["Dragon Spirit of White", 2],
      ["Sage with Eyes of Blue", 3],
      ["Master with Eyes of Blue", 2],
      ["Maiden with Eyes of Blue", 1],
      ["The White Stone of Ancients", 3],
      ["The White Stone of Legend", 2],
      ["The Melody of Awakening Dragon", 2],
      ["The Guiding Flute of Summoning Dragons", 2],
      ["Trade-In", 3],
      ["Bingo Machine, Go!!!", 2],
      ["Return of the Dragon Lords", 1],
      ["Ultimate Fusion", 2],
      ["Polymerization", 1],
      ["Monster Reborn", 1],
      ["Raigeki", 1],
      ["True Light", 1],
    ],
    extra: [
      ["Blue-Eyes Spirit Dragon", 2],
      ["Azure-Eyes Silver Dragon", 1],
      ["Stardust Dragon", 1],
      ["Blue-Eyes Twin Burst Dragon", 2],
      ["Neo Blue-Eyes Ultimate Dragon", 1],
      ["Blue-Eyes Alternative Ultimate Dragon", 1],
      ["Blue-Eyes Tyrant Dragon", 2],
      ["Number 39: Utopia", 1],
      ["Linkuriboh", 1],
      ["Decode Talker", 1],
    ],
  },
  "dark-magician": {
    title: "Dark Magician",
    ace: "Dark Magician, the Pharaoh's Servant",
    main: [
      ["Dark Magician", 3],
      ["Dark Magician, the Pharaoh's Servant", 2],
      ["Dark Magician Girl", 2],
      ["Magician's Rod", 3],
      ["Magician's Robe", 1],
      ["Apprentice Illusion Magician", 2],
      ["Magicians' Souls", 3],
      ["Magician of Dark Illusion", 1],
      ["Skilled Dark Magician", 1],
      ["Spellbook Magician of Prophecy", 1],
      ["Kuriboh - Multiply!", 1],
      ["Dark Magical Circle", 3],
      ["Soul Servant", 2],
      ["Secrets of Dark Magic", 1],
      ["Dark Magic Attack", 2],
      ["Dark Magical Curtain", 2],
      ["Swords of Revealing Light", 1],
      ["Monster Reborn", 1],
      ["Pot of Greed", 1],
      ["Polymerization", 1],
      ["Eternal Soul", 3],
      ["Magician Navigation", 2],
      ["Mirror Force", 1],
    ],
    extra: [
      ["The Dark Magicians", 2],
      ["Dark Magician the Dragon Knight", 1],
      ["Dark Cavalry", 1],
      ["Dark Paladin", 1],
      ["Red-Eyes Dark Dragoon", 1],
      ["Ebon Illusion Magician", 2],
      ["Linkuriboh", 1],
      ["Selene, Queen of the Master Magicians", 1],
    ],
  },
};

// Duelists whose decks are left out: nobody of the main cast (game/run/cast.py).
const EXTRAS = new Set([5, 9]); // Lumis and Umbra, Bonz
// Two decks of one kind that share more of their cards than this are the same deck twice (user, 2026-12-25).
const SAME_DECK = 0.56;

// How much of the smaller deck the other one holds too.
function sharedCards(one, other) {
  const free = Map.groupBy([...one.main, ...one.extra], (id) => id);
  const cards = [...other.main, ...other.extra];
  const shared = cards.filter((id) => free.get(id)?.pop()).length;
  return shared / Math.min(cards.length, one.main.length + one.extra.length);
}

// The decks without near copies of an earlier one.
function withoutCopies(decks) {
  const kept = [];
  for (const deck of decks)
    if (!kept.some((other) => sharedCards(other, deck) > SAME_DECK))
      kept.push(deck);
  return kept;
}

function ownDeck([id, { title, ace, main, extra }], byName) {
  const card = (name) => {
    if (!byName.has(name)) throw Error(`No card named ${name}.`);
    return byName.get(name);
  };
  const ids = (rows) =>
    rows.flatMap(([name, copies]) => Array(copies).fill(card(name)));
  return {
    id,
    title,
    subtitle: "Master Rule deck",
    ace: card(ace),
    main: ids(main),
    extra: ids(extra),
  };
}

// Every deck once, as {id, title, subtitle, ace, main, extra}: cards are ids, ace is the card on the deck's picture.
// byName: Map of card name to id.
export function listDecks(content, byName) {
  const duelists = Object.values(content.cpuDecks)
    .flat()
    .filter((deck) => !EXTRAS.has(deck.character))
    // Of two alike the stronger one stays.
    .sort((a, b) => b.tier - a.tier)
    .map((deck) => {
      const { name, cards } = content.characters[deck.character];
      const named = deck.name && deck.name !== name ? deck.name : "";
      return {
        id: deck.deck,
        title: name,
        subtitle:
          content.bossDeckNames[deck.character]?.[deck.tier] ||
          named ||
          `Deck ${deck.tier}`,
        ace: cards.map((card) => byName.get(card)).find(Boolean),
        main: deck.main,
        extra: deck.extra,
      };
    });
  const own = Object.entries(OWN_DECKS).map((entry) => ownDeck(entry, byName));
  const order = new Map(
    Object.values(content.cpuDecks)
      .flat()
      .map((deck, at) => [deck.deck, at]),
  );
  return [
    ...withoutCopies([...own, ...PLANNED_DECKS]),
    ...withoutCopies(duelists).sort(
      (a, b) => order.get(a.id) - order.get(b.id),
    ),
  ];
}
