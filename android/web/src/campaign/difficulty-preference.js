// Which Challenge Levels and alternate loadouts a profile has unlocked, and which level the menu remembers.
// Imported by mobile.js, draft-ui.js, tag-ui.js, loadouts.js and draft-character-select.js. profile is the campaign
// profile: character_levels {character: highest level beaten}, character_last_levels, run_history entries.
import { levelText } from "./challenge-level.js";
// True when the alternate loadout of `character` is open: the debug code, level 2 beaten, or a Level -1 (no relics) win.
const ALTERNATE_UNLOCK_LEVEL = 2; // beating this Challenge Level opens the alternate loadout
export function alternateUnlocked(profile, character) {
  // Testing Code "alteregos" (debug) unlocks every alternate variant.
  return (
    !!profile.variants_unlocked ||
    (profile.character_levels?.[character] ?? -1) >= ALTERNATE_UNLOCK_LEVEL ||
    (profile.run_history || []).some(
      (run) =>
        run.character === character &&
        run.challenge_level === -1 &&
        run.result === "complete" &&
        run.round >= (run.length || 9),
    )
  );
}
// The highest level every duelist may start at: beating Level X with any of them opens Level X+1 for all (user, 2026-12-26).
// character_levels (the roster colours, "Completed") stay each character's own clears. Same rule as
// challenge_levels.unlocked. The top level is the last level text, a mod's included (challenge-level.js, mod-loader.js).
export function unlockedLevel(profile) {
  const beaten = Object.values(profile?.character_levels || {})
    .map(Number)
    .filter(Number.isFinite);
  return Math.min(levelText.length - 1, Math.max(-1, ...beaten) + 1);
}
// The level the character screen preselects: the last one played if still allowed, else 0.
// -1 is the no-relics level and needs relicless_unlocked.
export function rememberedLevel(profile, character) {
  const level = Number(profile.character_last_levels?.[character] ?? 0),
    max = unlockedLevel(profile);
  return Number.isInteger(level) &&
    (level === -1 ? profile.relicless_unlocked : level >= 0 && level <= max)
    ? level
    : 0;
}

// Easy mode clears (user, 2026-12-12): a little flower on the character's portrait, like the Level -1 star.
export function hasEasyClear(profile, character) {
  if (profile.testing_all_clears) return true;
  return (profile.run_history || []).some(
    (r) =>
      Number(r.character) === Number(character) &&
      r.easy &&
      r.result === "complete" &&
      r.round >= (r.length || 9),
  );
}
// True when the character beat a Level -1 run (or the debug code testing_all_clears is on).
export function hasReliclessClear(profile, character) {
  if (profile.testing_all_clears) return true;
  return (profile.run_history || []).some(
    (run) =>
      Number(run.character) === Number(character) &&
      run.challenge_level === -1 &&
      run.result === "complete" &&
      run.round >= (run.length || 9),
  );
}
