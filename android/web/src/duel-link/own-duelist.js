// The player's own duelist as an entry of the all-eras mod (all-eras.js). game/run/own_duelist.py has its rules,
// own-duelist-screens.js the pages where the player makes it.
export const OWN_KEY = "own-duelist"; // own_duelist.KEY
const FIRST_LOOK = "dm13.png"; // Yugi Muto, until the player chooses another

// The entry of characters.json. Python gives it the boosters, cards and relic when a run starts.
export const ownCharacter = (packs) => ({
  key: OWN_KEY,
  name: "My Duelist",
  sprite: FIRST_LOOK,
  theme: "Your cards, your relic",
  starting_packs: [packs[0].id],
  starting_relic: "random",
});

// Gives the duelist the look the player chose (content.json, changed in place).
export function dressOwn({ characters, pictures }, { own_duelist: own }) {
  const duelist = characters.find(({ mod_key }) => mod_key === OWN_KEY);
  if (!duelist || !own?.look) return;
  // Downloaded pictures are in a folder of their own.
  duelist.sprite = own.look.startsWith("rd-") ? pictures + own.look : own.look;
}
