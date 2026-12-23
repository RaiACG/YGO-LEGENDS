// Review Dec 23b (sub-agent "cpu2"): the CPU misplays the user listed as item 9 of the Dec 23 list. Hand-built boards ask the
// CPU policy directly (both seats), each fix with a control case. Code carries "review Dec 23b".
//   runtime/ai/node.exe node_modules/vitest/vitest.mjs run tests/js/flags_dec23b_cpu.test.mjs
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MobileDuel, M, L } from "../../android/web/src/engine/duel.js";
import { smartContext } from "../../android/web/src/ai/smart_policy.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const json = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""));
const meta = json("android/web/public/content.json"),
  data = json("android/web/public/engine-data.json");
const allCards = [...meta.cards, ...(meta.tokenCards || [])];
const id = (n) => {
  const c = allCards.find((c) => c.name === n);
  if (!c) throw Error("no card " + n);
  return c.id;
};
const DEF_UP = 4,
  DOWN = 8,
  UP = 5;

function board(seat, { turn = 5, phase = 4, lp = [8000, 8000], player = seat, relics = [[], []] } = {}) {
  const e = new MobileDuel(allCards);
  Object.assign(e, {
    data, lp: [...lp], turn, player, phase, events: [], visuals: [], peak: { turns: 0 }, pendingSummons: [], activeChain: [],
    battleProtected: [false, false], tributeSets: new Set(), releasedForSet: [0, 0], cancelledAttacks: new Map(), piercingTurn: {},
    piercingCards: new Map(), feedbackStats: new Map(), misprintedHands: [new Set(), new Set()],
    misprintedHandStats: [new Map(), new Map()], attackLocks: new Map(), attacksThisTurn: new Map(),
    aiModifiers: { activeRelics: relics, statRelics: [[], []], firstPlayer: 0 },
  });
  const zones = [{}, {}];
  e.query = (s, l) => {
    const z = zones[s][l] || [];
    return l === L.MZONE || l === L.SZONE
      ? Array.from({ length: l === L.MZONE ? 5 : 6 }, (_, i) => z.find((c) => c.sequence === i) || null)
      : z;
  };
  const put = (name, side, loc, { position = loc === L.MZONE ? 1 : loc === L.SZONE ? 10 : 0, sequence, ...more } = {}) => {
    const list = zones[side][loc] || (zones[side][loc] = []);
    const code = id(name),
      d = data[code] || {};
    const c = { code, controller: side, owner: side, location: loc, sequence: sequence ?? list.length, position,
      attack: d.attack, defense: d.defense, level: d.level, attribute: d.attribute, race: d.race, status: 0, ...more };
    list.push(c);
    return c;
  };
  for (let i = 0; i < 12; i++) {
    put("Kuriboh", 0, L.DECK);
    put("Kuriboh", 1, L.DECK);
  }
  return { e, put, me: seat, foe: 1 - seat, ctx: (prompt) => smartContext(e, seat, L, prompt) };
}
const idle = (seat, more = {}) => ({ type: M.SELECT_IDLECMD, player: seat, summons: [], monster_sets: [], activates: [],
  spell_sets: [], special_summons: [], pos_changes: [], to_bp: true, to_ep: true, ...more });
const chainP = (seat, cards) => ({ type: M.SELECT_CHAIN, player: seat, selects: cards });
const link = (c, player, targets = []) => ({ code: c.code, player, location: c.location, sequence: c.sequence, targets });
const at = (c) => ({ controller: c.controller, location: c.location, sequence: c.sequence });

const UMI = "A Legendary Ocean";

for (const seat of [0, 1]) {
  describe(`review Dec 23b CPU (seat ${seat})`, () => {
    // Their face-up Tornado Wall under A Legendary Ocean; our three attackers and a Set Raigeki Break with one card to discard.
    const wallBoard = (ocean, lp = 3000) => {
      const b = board(seat, { lp: seat ? [lp, 8000] : [8000, lp] }),
        { put, me, foe } = b;
      ["Gemini Elf", "Gemini Elf", "Vorse Raider"].forEach((n, i) => put(n, me, L.MZONE, { sequence: i, attack_count: 0 }));
      const wall = put("Tornado Wall", foe, L.SZONE, { sequence: 0, position: UP });
      if (ocean) put(UMI, foe, L.SZONE, { sequence: 5, position: UP });
      put("Solemn Judgment", foe, L.SZONE, { sequence: 1 });
      const rb = put("Raigeki Break", me, L.SZONE, { sequence: 0 });
      put("Kuriboh", me, L.HAND);
      return { ...b, wall, rb };
    };

    it("2df923a4, d2dee468: Tornado Wall stops battle damage, and Raigeki Break destroys it for lethal", () => {
      const on = wallBoard(true),
        s = on.ctx(chainP(on.me, [on.rb]));
      expect(s.planDamage()).toBe(0);
      expect(s.planDamage([], [on.wall])).toBeGreaterThanOrEqual(3000);
      expect(s.lethalClear(on.rb)).toBe(true);
      expect(s.activation(on.rb, true)).toBeGreaterThanOrEqual(120);
      const ocean = on.e.query(on.foe, L.SZONE).find((c) => c?.sequence === 5);
      expect(s.targetScore("Raigeki Break", on.wall, {})).toBeGreaterThan(s.targetScore("Raigeki Break", ocean, {}));
      // control: without Umi the Wall does nothing, the damage counts and there is nothing to clear
      const off = wallBoard(false),
        t = off.ctx(chainP(off.me, [off.rb]));
      expect(t.planDamage()).toBeGreaterThanOrEqual(3000);
      expect(t.lethalClear(off.rb)).toBe(false);
    });

    it("2df923a4: Mermaid Knight attacks twice while Umi is face-up", () => {
      const make = (ocean) => {
        const b = board(seat),
          { put, me, foe } = b;
        const k = put("Mermaid Knight", me, L.MZONE, { sequence: 0 });
        if (ocean) put(UMI, foe, L.SZONE, { sequence: 5, position: UP });
        return b.ctx(idle(me)).swings(k);
      };
      expect(make(true)).toBe(2);
      expect(make(false)).toBe(1); // control
    });

    it("a9ff63af, d374ebb3: Mind Control only in Main Phase 1 when taking their strongest opens an attack", () => {
      const make = (phase, attacker = true) => {
        const b = board(seat, { phase }),
          { put, me, foe } = b;
        if (attacker) put("Gemini Elf", me, L.MZONE, { sequence: 0, attack_count: 0 });
        put("Summoned Skull", foe, L.MZONE, { sequence: 0 });
        const mc = put("Mind Control", me, L.HAND);
        return b.ctx(idle(me, { activates: [mc], to_bp: phase === 4 })).activation(mc, false);
      };
      expect(make(256)).toBeLessThan(0); // Main Phase 2 (d374ebb3)
      expect(make(4, false)).toBeLessThan(0); // no attacker of ours (a9ff63af)
      expect(make(4)).toBeGreaterThanOrEqual(0); // control: Gemini Elf attacks directly once the Skull is ours
    });

    it("3795e4f7, 312b330a: an ATK Equip Spell that changes no battle stays in hand", () => {
      const make = (equip, holder, theirs, theirAtk) => {
        const b = board(seat),
          { put, me, foe } = b;
        put(holder, me, L.MZONE, { sequence: 0, attack_count: 0 });
        put(theirs, foe, L.MZONE, { sequence: 0, attack: theirAtk });
        const eq = put(equip, me, L.HAND);
        put("Kuriboh", me, L.HAND);
        return b.ctx(idle(me, { activates: [eq] })).activation(eq, false);
      };
      expect(make("Black Pendant", "Hinotama Soul", "Sasuke Samurai #4", 1200)).toBeLessThan(0); // 1100 into 1200
      expect(make("Black Pendant", "Hinotama Soul", "Sasuke Samurai #4", 1000)).toBeGreaterThanOrEqual(0); // control: 1100 beats 1000
      expect(make("Mage Power", "Rescue Cat", "Gearfried the Iron Knight", 1800)).toBeLessThan(0); // 800 into 1800
      expect(make("Mage Power", "Rescue Cat", "Gearfried the Iron Knight", 700)).toBeGreaterThanOrEqual(0); // control
    });

    it("40beb59f: a seen Set Summoned Skull is the attack target over a weaker face-up monster", () => {
      const make = (seen) => {
        const b = board(seat, { phase: 8 }),
          { e, put, me, foe } = b;
        const susa = put("Susa Soldier", me, L.MZONE, { sequence: 2, attack_count: 0 });
        const skull = put("Summoned Skull", foe, L.MZONE, { sequence: 2, position: DOWN });
        const kycoo = put("Kycoo the Ghost Destroyer", foe, L.MZONE, { sequence: 3 });
        e.knownFieldCard = (viewer, c) =>
          seen && viewer === me && c.controller === foe && c.location === L.MZONE && c.sequence === 2 ? skull.code : 0;
        Object.assign(e, { selectionHint: 549, attacker: { player: me, sequence: susa.sequence, attack: 2000 } });
        const r = e.auto({ type: M.SELECT_CARD, player: me, min: 1, max: 1, selects: [skull, kycoo] });
        return r.indicies[0];
      };
      expect(make(true)).toBe(0); // the Skull
      expect(make(false)).toBe(1); // control: an unseen Set card is only a guess, Kycoo it is
    });

    it("2ae0dd6f: no Waboku on chip damage at high LP, over our A Hero Emerges, or after its monster arrived", () => {
      const make = ({ lp = 8000, hero = false, blocker = false } = {}) => {
        const b = board(seat, { player: 1 - seat, phase: 8, lp: seat ? [8000, lp] : [lp, 8000] }),
          { e, put, me, foe } = b;
        const manju = put("Manju of the Ten Thousand Hands", foe, L.MZONE, { sequence: 3, attack_count: 0 });
        if (blocker) put("Frontier Wiseman", me, L.MZONE, { sequence: 2 });
        const wb = put("Waboku", me, L.SZONE, { sequence: 1 });
        const ahe = put("A Hero Emerges", me, L.SZONE, { sequence: 2, position: UP });
        Object.assign(e, { attackCard: at(manju), attackTarget: null });
        if (hero) e.activeChain = [link(ahe, me)];
        return b.ctx(chainP(me, [wb])).activation(wb, true);
      };
      expect(make({ lp: 12000 })).toBeLessThan(0); // 1400 is under 1/8 of 12000
      expect(make({ hero: true })).toBeLessThan(0); // A Hero Emerges already answers it
      expect(make({ blocker: true })).toBeLessThan(0); // replayed into our 1600 Frontier Wiseman
      expect(make()).toBeGreaterThanOrEqual(0); // control: 1400 direct at 8000 LP
    });

    it("7f6c90af: Snatch Steal takes their Snipe Hunter for the lethal line, and the Hunter keeps shooting", () => {
      const make = (theirLp) => {
        const b = board(seat, { lp: seat ? [theirLp, 1700] : [1700, theirLp] }),
          { e, put, me, foe } = b;
        const hunter = put("Snipe Hunter", foe, L.MZONE, { sequence: 1 });
        put("Newdoria", foe, L.MZONE, { sequence: 2 });
        put("Giant Germ", foe, L.MZONE, { sequence: 3, position: DOWN });
        const ss = put("Snatch Steal", me, L.HAND);
        ["Blue-Eyes Toon Dragon", "Toon Summoned Skull", "Mirror Wall"].forEach((n) => put(n, me, L.HAND));
        const serpent = put("Sinister Serpent", me, L.HAND);
        const s = b.ctx(idle(me, { activates: [ss], summons: [serpent], monster_sets: [serpent] }));
        return { steal: s.activation(ss, false), target: s.targetScore("Snatch Steal", hunter, {}) };
      };
      expect(make(1600).steal).toBeGreaterThanOrEqual(0);
      expect(make(4000).steal).toBeLessThan(0); // control: 1500 + 300 is no lethal at 4000

      // The Hunter is ours now: it fires again at their last blocker, and its discard keeps Sinister Serpent.
      const shoot = (theirLp) => {
        const b = board(seat, { lp: seat ? [theirLp, 1700] : [1700, theirLp] }),
          { e, put, me, foe } = b;
        const hunter = put("Snipe Hunter", me, L.MZONE, { sequence: 1, owner: foe, attack_count: 0 });
        put("Newdoria", foe, L.MZONE, { sequence: 2 });
        const tss = put("Toon Summoned Skull", me, L.HAND);
        put("Mirror Wall", me, L.HAND);
        const serpent = put("Sinister Serpent", me, L.HAND);
        const s = b.ctx(idle(me, { activates: [hunter], summons: [serpent] }));
        const fire = s.activation(hunter, false);
        e.effect = { code: hunter.code, player: me };
        const s2 = b.ctx({ type: M.SELECT_CARD, player: me, min: 1, max: 1, selects: [tss, serpent] });
        return { fire, keep: s2.handLoss(serpent) - s2.handLoss(tss) };
      };
      expect(shoot(1600).fire).toBe(99);
      expect(shoot(1600).keep).toBeGreaterThan(10000);
      expect(shoot(4000).fire).not.toBe(99); // control: no lethal line
    });

    it("55ceddf3: Hand of Nephthys is summoned beside a Tribute for Sacred Phoenix, and a discard keeps it", () => {
      const make = (phoenix) => {
        const b = board(seat),
          { e, put, me, foe } = b;
        put("Gilasaurus", me, L.MZONE, { sequence: 1 });
        put("The Thing in the Crater", me, L.MZONE, { sequence: 2, position: DOWN });
        put("Giant Rat", foe, L.MZONE, { sequence: 1, position: DOWN });
        const hand = put("Hand of Nephthys", me, L.HAND);
        const mf = put("Mirror Force", me, L.HAND);
        if (phoenix) put("Sacred Phoenix of Nephthys", me, L.DECK);
        const s = b.ctx(idle(me, { summons: [hand] }));
        return { utility: s.summonUtility(hand), keep: s.handLoss(hand) - s.handLoss(mf) };
      };
      expect(make(true).utility).toBe(true);
      expect(make(true).keep).toBeGreaterThan(1500);
      expect(make(false).utility).toBe(false); // control: no Phoenix left to call
    });

    it("506f4812: a Set Shrink destroys their Reaper on the Nightmare by targeting it", () => {
      const make = (reaper) => {
        const b = board(seat),
          { put, me, foe } = b;
        const r = put(reaper ? "Reaper on the Nightmare" : "Mystical Elf", foe, L.MZONE, { sequence: 0, position: DEF_UP });
        put("Command Knight", foe, L.MZONE, { sequence: 1 });
        const cap = put("Marauding Captain", me, L.MZONE, { sequence: 0, attack_count: 0 });
        const sh = put("Shrink", me, L.SZONE, { sequence: 0 });
        const s = b.ctx(idle(me, { activates: [sh] }));
        return { act: s.activation(sh, false), pick: s.targetScore("Shrink", r, {}) };
      };
      expect(make(true).act).toBe(88);
      expect(make(true).pick).toBeGreaterThan(40000000);
      expect(make(false).act).not.toBe(88); // control: nothing a target destroys
    });
  });
}
