// What the player may see of the next opponents and what a boss reroll costs. Used by encounter-reveal.js (the web
// client's opponent screen) and duel-link/campaign-screens.js.
import { freeJarUse } from "../relics/jar-relics.js";
import { isBossRound } from "./run-shape.js";

// True when the run has Deck Spyglass, or a mirror relic copying it.
export const hasSpyglass = (run) =>
  (run.artifacts || []).includes("deck_spyglass") ||
  run.mirror_copy === "deck_spyglass";
// Discord Dec 22 (Dingosig; dev: "if an opponent is revealed you can check their deck list"): View deck shows for every
// revealed opponent, not only with Deck Spyglass. Bosses are always revealed (mobile_backend / tag_campaign peek-deck).
export const canPeekDeck = (r, i) =>
  hasSpyglass(r) || isBossRound(r) || (r.revealed_opponents || []).includes(i);
// Coins for the next boss reroll: 30, 50, then 100 rising by 50 each time; 0 when a Cyber Jar use makes it free.
export const bossRerollPrice = (run) => {
  if (freeJarUse(run, "cyber_jar", "boss")) return 0;
  const rerolls = Math.max(0, Number(run.boss_rerolls) || 0);
  return rerolls < 2 ? [30, 50][rerolls] : 100 + (rerolls - 2) * 50;
};
