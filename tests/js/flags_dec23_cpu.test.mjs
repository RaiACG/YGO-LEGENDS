// Review Dec 23 (sub-agent "cpu"): CPU play fixes from the behaviour flags after v0.2.66. Hand-built boards ask the CPU
// policy directly (both seats where the rule is seat-free), each fix with a control case. Code carries "review Dec 23".
//   runtime/ai/node.exe node_modules/vitest/vitest.mjs run tests/js/flags_dec23_cpu.test.mjs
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

for (const seat of [0, 1]) {
  describe(`review Dec 23 CPU (seat ${seat})`, () => {
    it("c3090b3a: no second Order to Charge on their only monster", () => {
      const make = (first) => {
        const b = board(seat, { player: 1 - seat, phase: 8 }),
          { e, put, me, foe } = b;
        const scout = put("Sky Scout", foe, L.MZONE, { sequence: 0 });
        put("Sonic Duck", me, L.MZONE, { sequence: 0 });
        const otc = put("Order to Charge", me, L.SZONE, { sequence: 0 });
        const other = put("Order to Charge", me, L.SZONE, { sequence: 1 });
        Object.assign(e, { attackCard: at(scout), attackTarget: null });
        if (first) e.activeChain = [link(other, me)];
        return b.ctx(chainP(me, [otc])).activation(otc, true);
      };
      expect(make(true)).toBeLessThan(0);
      expect(make(false)).toBeGreaterThanOrEqual(0); // control: the first one still destroys the attacker
    });

    it("744c9bfe, 8b739951: one Half or Nothing per turn", () => {
      const make = (used) => {
        const b = board(seat, { player: 1 - seat, phase: 8 }),
          { e, put, me, foe } = b;
        const harpie = put("Cyber Harpie Lady", foe, L.MZONE, { sequence: 3 });
        const hon = put("Half or Nothing", me, L.SZONE, { sequence: 2 });
        Object.assign(e, { attackCard: at(harpie), attackTarget: null });
        if (used) e.halfOrNothingTurn = seat ? [0, 5] : [5, 0];
        return b.ctx(chainP(me, [hon])).activation(hon, true);
      };
      expect(make(true)).toBeLessThan(0);
      expect(make(false)).toBeGreaterThanOrEqual(0); // control: the first copy answers the 2300 direct attack
    });

    it("0e976775: a Set Torrential Tribute their chain destroys is used on their Tribute Summoned monster", () => {
      const make = (aimed) => {
        const b = board(seat, { player: 1 - seat }),
          { e, put, me, foe } = b;
        const mob = put("Mobius the Frost Monarch", foe, L.MZONE, { sequence: 2 });
        put("Don Zaloog", me, L.MZONE, { sequence: 0 });
        const tt = put("Torrential Tribute", me, L.SZONE, { sequence: 4 });
        put("Shrink", me, L.SZONE, { sequence: 3 });
        e.lastSummoned = [at(mob)];
        e.activeChain = [link(mob, foe, aimed ? [at(tt)] : [])];
        return b.ctx(chainP(me, [tt])).activation(tt, true);
      };
      expect(make(true)).toBeGreaterThanOrEqual(0);
      expect(make(false)).toBeLessThan(0); // control: not threatened, a 1-for-1 trade is still passed
    });

    it("fd7299f4: Flint never goes on Gearfried the Iron Knight", () => {
      const b = board(seat),
        { e, put, me, foe } = b;
      const gear = put("Gearfried the Iron Knight", foe, L.MZONE, { sequence: 0, attack: 2300 });
      const guard = put("Guardian of the Labyrinth", foe, L.MZONE, { sequence: 1 });
      const flint = put("Flint", me, L.HAND);
      e.effect = { code: flint.code, player: me };
      const s = b.ctx({ type: M.SELECT_CARD, player: me, selects: [gear, guard] });
      expect(s.targetScore("Flint", gear, {})).toBeLessThan(s.targetScore("Flint", guard, {}));
      expect(s.targetScore("Flint", gear, {})).toBeLessThan(-100000);
    });

    it("2639f00d: Brain Control's target pick after the 800 LP are paid", () => {
      const make = (lp) => {
        const b = board(seat, { lp: seat ? [5100, lp] : [lp, 5100] }),
          { e, put, me, foe } = b;
        const dm = put("Dark Magician", foe, L.MZONE, { sequence: 0, attack: 2900 });
        put("Luster Dragon", foe, L.MZONE, { sequence: 1, attack: 2100 });
        put("Morphing Jar", me, L.MZONE, { sequence: 2, position: DOWN });
        const bc = put("Brain Control", me, L.HAND);
        e.effect = { code: bc.code, player: me };
        return b.ctx({ type: M.SELECT_CARD, player: me, selects: [dm] }).targetScore("Brain Control", dm, {});
      };
      expect(make(1800)).toBeGreaterThanOrEqual(0); // 2600 before paying
      expect(make(900)).toBeLessThan(0); // control: far too low anyway
    });

    it("d3821778: Horus the Black Flame Dragon LV4 cannot change control", () => {
      const b = board(seat),
        { put, me, foe } = b;
      const horus = put("Horus the Black Flame Dragon LV4", foe, L.MZONE, { sequence: 0 });
      const bc = put("Brain Control", me, L.HAND);
      expect(b.ctx(idle(me, { activates: [bc] })).activation(bc, false)).toBeLessThan(0);
      const b2 = board(seat),
        { put: put2, me: me2, foe: foe2 } = b2;
      put2("Luster Dragon", foe2, L.MZONE, { sequence: 0 });
      const bc2 = put2("Brain Control", me2, L.HAND);
      expect(b2.ctx(idle(me2, { activates: [bc2] })).activation(bc2, false)).toBeGreaterThanOrEqual(0); // control
      void horus;
    });

    it("a1245739: no Spell into their face-up Horus the Black Flame Dragon LV8", () => {
      const make = (lv) => {
        const b = board(seat),
          { put, me, foe } = b;
        put(lv, foe, L.MZONE, { sequence: 2, attack: 3000 });
        const pot = put("Pot of Greed", me, L.HAND);
        return b.ctx(idle(me, { activates: [pot] })).activation(pot, false);
      };
      expect(make("Horus the Black Flame Dragon LV8")).toBeLessThan(0);
      expect(make("Horus the Black Flame Dragon LV6")).toBeGreaterThanOrEqual(0); // control
    });

    it("d80c32c5: our own monster effect is not activated under our face-up Doomcaliber Knight", () => {
      const make = (knight) => {
        const b = board(seat, { phase: 8 }),
          { put, me, foe } = b;
        put("Dragon Zombie", foe, L.MZONE, { sequence: 0 });
        if (knight) put("Doomcaliber Knight", me, L.MZONE, { sequence: 3, position: DEF_UP });
        const tomato = put("Mystic Tomato", me, L.GRAVE);
        put("Man-Eater Bug", me, L.DECK);
        const prompt = { type: M.SELECT_EFFECTYN, player: me, code: tomato.code, controller: me, location: L.GRAVE, sequence: 0 };
        return b.e.auto(prompt).yes;
      };
      expect(make(true)).toBe(false);
      expect(make(false)).toBe(true); // control
    });

    it("19404d00: Armed Ninja is not Flip Summoned onto our own Spell", () => {
      const make = (theirSet) => {
        const b = board(seat),
          { e, put, me, foe } = b;
        const ninja = put("Armed Ninja", me, L.MZONE, { sequence: 2, position: DOWN });
        put("Toon World", me, L.SZONE, { sequence: 2, position: UP });
        if (theirSet) put("Waboku", foe, L.SZONE, { sequence: 0 });
        return b.ctx(idle(me, { pos_changes: [ninja] })).flipUseful("Armed Ninja", ninja);
      };
      expect(make(false)).toBe(false);
      expect(make(true)).not.toBe(false); // control: their Set card is a target
    });

    it("23a7829d: a seen Set Mask of Weakness is counted in the attack", () => {
      const make = (mask) => {
        const b = board(seat),
          { e, put, me, foe } = b;
        const a = put("A Man with Wdjat", me, L.MZONE, { sequence: 2, attack: 1900 });
        const t = put("A Man with Wdjat", foe, L.MZONE, { sequence: 1 });
        const hat = put("White Magical Hat", foe, L.MZONE, { sequence: 2 });
        const set = put("Mask of Weakness", foe, L.SZONE, { sequence: 3 });
        e.knownFieldCard = (viewer, c) => (mask && viewer === me && c.location === L.SZONE && c.sequence === 3 ? set.code : 0);
        const s = b.ctx({ type: M.SELECT_BATTLECMD, player: me, attacks: [a] });
        return { wdjat: s.attackScore(a, t, {}), hat: s.attackScore(a, hat, {}) };
      };
      expect(make(true).wdjat).toBeLessThanOrEqual(-99999);
      expect(make(true).hat).toBeGreaterThan(-99999); // 1200 still beats the 1000 Hat
      expect(make(false).wdjat).toBeGreaterThan(-99999); // control: unseen Set card
    });

    it("86f5a8a0: no Limiter Removal for a known Set monster that cannot be destroyed by battle", () => {
      const make = (foeName) => {
        const b = board(seat, { phase: 8 }),
          { e, put, me, foe } = b;
        put(foeName, foe, L.MZONE, { sequence: 2, position: DOWN });
        const xy = put("XY-Dragon Cannon", me, L.MZONE, { sequence: 2 });
        const lr = put("Limiter Removal", me, L.SZONE, { sequence: 1 });
        e.knownFieldCard = (viewer, c) => (viewer === me && c.location === L.MZONE && c.controller === foe ? id(foeName) : 0);
        return b.ctx({ type: M.SELECT_CHAIN, player: me, selects: [lr], attacks: [xy] }).activation(lr, true);
      };
      expect(make("Moth LV6")).toBeLessThan(0); // 2500 DEF, cannot be destroyed by battle
      expect(make("Gate Guardian")).toBeGreaterThanOrEqual(0); // control: 3400 DEF that 4400 ATK breaks
    });

    it("7ab42e47: Multiplication of Ants does not Tribute a Set Man-Eater Bug", () => {
      const make = (pos) => {
        const b = board(seat),
          { put, me, foe } = b;
        put("Zera the Mant", foe, L.MZONE, { sequence: 0 });
        const bug = put("Man-Eater Bug", me, L.MZONE, { sequence: 2, position: pos });
        const ants = put("Multiplication of Ants", me, L.HAND);
        return b.ctx(idle(me, { activates: [ants], pos_changes: [bug] })).activation(ants, false);
      };
      expect(make(DOWN)).toBeLessThan(0);
      expect(make(1)).toBeGreaterThanOrEqual(0); // control: a face-up Bug has done its job
    });

    it("48f5b3c3: Draining Shield waits for the much stronger direct attacker", () => {
      const make = (big) => {
        const b = board(seat, { player: 1 - seat, phase: 8, lp: seat ? [3400, 13600] : [13600, 3400] }),
          { e, put, me, foe } = b;
        const kou = put("Koumori Dragon", foe, L.MZONE, { sequence: 1, attack_count: 0 });
        put(big, foe, L.MZONE, { sequence: 2, attack: big === "Twin-Headed Thunder Dragon" ? 3700 : 1600 });
        const ds = put("Draining Shield", me, L.SZONE, { sequence: 0 });
        Object.assign(e, { attackCard: at(kou), attackTarget: null });
        return b.ctx(chainP(me, [ds])).activation(ds, true);
      };
      expect(make("Twin-Headed Thunder Dragon")).toBeLessThan(0);
      expect(make("Frontier Wiseman")).toBeGreaterThanOrEqual(0); // control: nothing much bigger is left
    });
  });
}

describe("review Dec 23 CPU: opening turn", () => {
  it("8b739951: on the first turn the CPU Sets its back row instead of entering a Battle Phase the core skips", () => {
    const make = (turn) => {
      const b = board(1, { turn, lp: [900, 8000] }),
        { e, put } = b;
      e.aiModifiers.firstPlayer = 1;
      put("The Judgement Hand", 1, L.MZONE, { sequence: 2, attack: 1700 });
      const sj = put("Solemn Judgment", 1, L.HAND);
      return e.auto(idle(1, { spell_sets: [sj] }));
    };
    expect(make(2).action).toBe(4); // Set (SELECT_SPELL_SET)
    expect(make(4).action).toBe(6); // control: a later turn attacks for the win (TO_BP)
  });
});
