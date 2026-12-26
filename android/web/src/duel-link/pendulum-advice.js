// Why the player cannot Pendulum Summon although both their scales are set: the cards decide it, and the board does not
// show how (user, 2026-12-26). The Godot screen says it when the second scale is set and when a scale is tapped.
import { L } from "../engine/duel.js";

const PLAYER = 0;
const TYPE_PENDULUM = 0x1000000;
// The outer Spell & Trap Zones, where the scales lie.
const [LEFT, RIGHT] = [0, 4];
const FORBIDS = /[^.\]\n]*cannot Pendulum Summon[^.]*\./i;
const OWN_WAY =
  /(?:must (?:first )?be (?:special|ritual|fusion|synchro|xyz) summoned|cannot be (?:pendulum|special) summoned)/i;

const listed = (names) => [...new Set(names)].join(" and ");

// used: whether the player Pendulum Summoned this turn already. "" while they can, or without two scales.
export function pendulumAdvice(engine, prompt, used) {
  const { spells, hand } = engine.snapshot().players[PLAYER];
  const [left, right] = [spells[LEFT], spells[RIGHT]];
  const isScale = (card) =>
    card && engine.data[card.code]?.type & TYPE_PENDULUM;
  if (!isScale(left) || !isScale(right)) return "";
  if (prompt.special_summons.some(({ location }) => location === L.SZONE))
    return "";
  if (used) return "You already Pendulum Summoned this turn.";
  const [low, high] = [left.leftScale, right.rightScale].sort((a, b) => a - b);
  if (high - low < 2)
    return `Scales ${low} and ${high} leave no Level between them.`;
  const range = `Your scales allow Levels ${low + 1} to ${high - 1}.`;
  const fitting = hand.filter(
    ({ level, type }) => type & 1 && level > low && level < high,
  );
  const text = (code) => engine.cards.get(code)?.desc ?? "";
  const reasons = [left, right].flatMap(({ code }) => {
    const [rule] = text(code).split(/-{5,}/)[0].match(FORBIDS) ?? [];
    return rule ? [`${engine.name(code)}: "${rule.trim()}"`] : [];
  });
  const own = fitting.filter(({ code }) => OWN_WAY.test(text(code)));
  if (own.length)
    reasons.push(
      `${listed(own.map(({ code }) => engine.name(code)))} can only be Summoned as its own text says.`,
    );
  if (!fitting.length)
    reasons.push(`No monster in your hand has one of these Levels.`);
  return [range, ...reasons].join(" ");
}
