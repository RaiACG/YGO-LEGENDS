// The player's own duelist as an entry of the all-eras mod (all-eras.js). game/run/own_duelist.py has its rules,
// own-duelist-screens.js the pages where the player makes it.
export const OWN_KEY = "own-duelist"; // own_duelist.KEY
export const OWN_NAME = "My Duelist"; // own_duelist.NAME
const FIRST_LOOK = "dm13.png"; // Yugi Muto, until the player chooses another

// The entry of characters.json. Python gives it the boosters, cards and relic when a run starts.
export const ownCharacter = (packs) => ({
  key: OWN_KEY,
  name: OWN_NAME,
  sprite: FIRST_LOOK,
  theme: "Your cards, your relic",
  starting_packs: [packs[0].id],
  starting_relic: "random",
});

export const ownId = ({ characters }) =>
  characters.findIndex(({ mod_key }) => mod_key === OWN_KEY);

// The builds the player made, the one in use and its number.
export function buildsOf({ own_duelist: own }) {
  const builds = own?.builds ?? [{}];
  const active = own?.active ?? 0;
  return { builds, active, build: builds[active] ?? {} };
}

// Whether a look is a picture of the player's own (own_duelist.PHOTOS).
export const isPhoto = (look) => !!look?.startsWith("user://looks/");

// A build's name and picture. pictures: the folder of the downloaded ones.
export const nameOf = ({ name } = {}) => name || OWN_NAME;
export function pictureOf({ look } = {}, pictures = "") {
  if (!look) return FIRST_LOOK;
  return look.startsWith("rd-") ? pictures + look : look;
}

// Gives the duelist the name and look of a build (content.json, changed in place).
export function dressOwn(content, build) {
  const duelist = content.characters[ownId(content)];
  if (!duelist) return;
  duelist.name = nameOf(build);
  duelist.sprite = pictureOf(build, content.pictures);
}
