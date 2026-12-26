// The run's relics in a duel, for the Godot screen's relic bar (android/godot/scripts/relic_bar.gd): which relics each
// side has, which one just acted, and which of the player's options come from one. Used by duel-host.js.
import { M, L } from "../engine/duel.js";
import { usableRelics } from "../relics/relic-usable.js";

const MESSAGE_HINT = 2; // HINT_MESSAGE in constant.lua
// passives.py RELIC_HINT + a relic's index: that relic acted.
const RELIC_HINT = 1800000000;
// passives.py RELIC_USE + a relic's index: the description of an effect the player uses by hand.
const RELIC_USE = 1870000000;
// Every list of a prompt that can hold a relic's effect.
const NO_OPTIONS = {
  activates: [],
  special_summons: [],
  chains: [],
  selects: [],
};

// The relic a hint message says has acted, or undefined.
export const actingRelic = (engine, message) =>
  message.hint_type === MESSAGE_HINT
    ? engine.aiModifiers?.relicFeedback?.[Number(message.hint) - RELIC_HINT]
    : undefined;

// The relic an effect with this description belongs to, for relics used by hand, or undefined. The card such an effect
// hangs on has nothing to do with it.
export const relicByHand = (engine, { description } = {}) =>
  engine.aiModifiers?.relicFeedback?.[Number(description) - RELIC_USE];

// The player's relic that gives the option `entry` of the prompt's list `list`, or undefined. Without a list: the relic
// whose question the whole prompt is.
export function optionRelic(engine, prompt, list, entry) {
  const byHand = relicByHand(engine, entry);
  if (byHand) return byHand;
  const owned = engine.aiModifiers?.activeRelics?.[0] || [];
  if (!owned.length) return undefined;
  const only = list
    ? { ...prompt, ...NO_OPTIONS, [list]: [entry] }
    : { ...prompt };
  const card = (code) => engine.cards.get(code);
  return [...usableRelics(only, { owned, card, M, L })][0];
}

// The relics of both sides, [player's, opponent's], from the Lua a run's duel starts with (passives.py ai_modifiers).
export function duelRelics(passives) {
  const [, rules] = /^-- SHADOW_RUN_AI (.+)$/m.exec(passives || "") || [];
  const sides = rules ? JSON.parse(rules).activeRelics : [[], []];
  return sides.map((keys) => [...new Set(keys)]);
}
