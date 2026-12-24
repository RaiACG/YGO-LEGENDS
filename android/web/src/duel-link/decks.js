// The decks the Godot duel screen offers, by card name: [name, copies].
export const DECKS = {
  "blue-eyes": {
    title: "Blue-Eyes White Dragon",
    main: [
      ["Blue-Eyes White Dragon", 3],
      ["Blue-Eyes Alternative White Dragon", 3],
      ["Blue-Eyes Abyss Dragon", 1],
      ["Blue-Eyes Jet Dragon", 1],
      ["Dragon Spirit of White", 2],
      ["Sage with Eyes of Blue", 3],
      ["Master with Eyes of Blue", 2],
      ["Maiden with Eyes of Blue", 1],
      ["The White Stone of Ancients", 3],
      ["The White Stone of Legend", 2],
      ["Kaibaman", 1],
      ["The Melody of Awakening Dragon", 3],
      ["Trade-In", 3],
      ["Bingo Machine, Go!!!", 2],
      ["Return of the Dragon Lords", 1],
      ["Ultimate Fusion", 2],
      ["Polymerization", 1],
      ["Monster Reborn", 1],
      ["Mystical Space Typhoon", 2],
      ["Raigeki", 1],
      ["True Light", 1],
      ["Compulsory Evacuation Device", 1],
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
    main: [
      ["Dark Magician", 3],
      ["Dark Magician Girl", 2],
      ["Magician's Rod", 3],
      ["Magician's Robe", 1],
      ["Apprentice Illusion Magician", 2],
      ["Magicians' Souls", 3],
      ["Magician of Dark Illusion", 1],
      ["Skilled Dark Magician", 2],
      ["Spellbook Magician of Prophecy", 1],
      ["Kuriboh", 1],
      ["Dark Magical Circle", 3],
      ["Soul Servant", 2],
      ["Secrets of Dark Magic", 1],
      ["Dark Magic Attack", 2],
      ["Thousand Knives", 2],
      ["Swords of Revealing Light", 1],
      ["Monster Reborn", 1],
      ["Pot of Greed", 1],
      ["Mystical Space Typhoon", 1],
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

// {main, extra} as card ids. byName: Map of card name to id.
export function deckCards(name, byName) {
  const ids = (rows) =>
    rows.flatMap(([card, copies]) => {
      if (!byName.has(card)) throw Error(`No card named ${card}.`);
      return Array(copies).fill(byName.get(card));
    });
  const { main, extra } = DECKS[name];
  return { main: ids(main), extra: ids(extra) };
}
