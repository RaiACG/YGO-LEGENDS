// Blindfold, the boss curse (user, 2026-12-21, from his own Discord idea of Dec 19): the opponent's monsters are shown to
// you as face-down cards until they declare an attack or activate their effects. Amplified: every monster; base: each
// monster has a 50% chance. Only what you see changes; the duel itself is untouched (the CPU, rules and stats are not).
//
// passives.py marks the curse in the duel's passives script ("-- SHADOW_RUN_MASKED <chance>"), so a solo duel, a Tag duel
// and a replay all read it from the same place. Each monster that lands in the opponent's Monster Zone rolls once, from
// the duel seed, in message order: every seat that runs the same duel makes the same rolls. MobileDuel.snapshot() marks
// the masked monsters (masked: true) and mobile.js draws them as card backs with a "?" mark.
export const MASKED_SIDE = 1;
export function maskedChance(passives) {
  const m = String(passives || "").match(
    /^-- SHADOW_RUN_MASKED ([0-9.]+)\s*$/m,
  );
  const n = m ? Number(m[1]) : 0;
  return Number.isFinite(n) && n > 0 ? Math.min(1, n) : 0;
}
export class MaskedMonsters {
  constructor(chance = 0, seed = 0) {
    this.chance = chance;
    this.state = ((Number(seed) >>> 0) ^ 0x9e3779b9) >>> 0 || 1;
    this.masked = new Set();
    this.activated = new Set();
  }
  get active() {
    return this.chance > 0;
  }
  key(c) {
    return `${c.controller}:${c.location}:${c.sequence}`;
  }
  // xorshift32, so the rolls never touch the duel's own random numbers.
  roll() {
    if (this.chance >= 1) return true;
    let x = this.state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 4294967296 < this.chance;
  }
  isMasked(c, L) {
    return (
      !!c &&
      this.active &&
      c.controller === MASKED_SIDE &&
      (!L || c.location === L.MZONE) &&
      this.masked.has(this.key(c))
    );
  }
  message(m, M, L) {
    if (!this.active) return;
    if (m.type === M.MOVE && m.from && m.to) {
      const f = m.from,
        t = m.to,
        fromField = f.location === L.MZONE,
        was = fromField && this.masked.delete(this.key(f));
      if (t.location === L.MZONE) this.masked.delete(this.key(t));
      if (t.location !== L.MZONE || t.controller !== MASKED_SIDE) return;
      // Moving between the opponent's own zones keeps what you saw. A monster taken from your field, or one that just
      // activated its effect in the hand, Graveyard or Spell & Trap Zone (a Trap Monster), is already known: it lands shown.
      if (fromField && f.controller === MASKED_SIDE) {
        if (was) this.masked.add(this.key(t));
        return;
      }
      if (fromField) return;
      if (this.activated.has(Number(m.card))) {
        this.activated.delete(Number(m.card));
        return;
      }
      if (this.roll()) this.masked.add(this.key(t));
      return;
    }
    if (m.type === M.SWAP && m.card1 && m.card2) {
      const a = this.key(m.card1),
        b = this.key(m.card2),
        hasA = this.masked.delete(a),
        hasB = this.masked.delete(b);
      if (hasA && m.card2.controller === MASKED_SIDE) this.masked.add(b);
      if (hasB && m.card1.controller === MASKED_SIDE) this.masked.add(a);
      return;
    }
    if (m.type === M.CHAINING && m.controller === MASKED_SIDE) {
      if (m.location === L.MZONE) this.masked.delete(this.key(m));
      else this.activated.add(Number(m.code));
      return;
    }
    if (m.type === M.CHAIN_END) {
      this.activated.clear();
      return;
    }
    if (
      m.type === M.ATTACK &&
      m.card?.controller === MASKED_SIDE &&
      m.card.location === L.MZONE
    )
      this.masked.delete(this.key(m.card));
  }
}
