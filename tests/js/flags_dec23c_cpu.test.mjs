// Review Dec 23c (sub-agent "cpu"): CPU misplays from the evening flags (items 18-24 of review-dec23b.md). Hand-built boards
// ask the CPU policy directly (both seats), each fix with a control case. Code carries "Dec 23c".
//   runtime/ai/node.exe node_modules/vitest/vitest.mjs run tests/js/flags_dec23c_cpu.test.mjs
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MobileDuel, M, L } from "../../android/web/src/engine/duel.js";
import { smartContext } from "../../android/web/src/ai/smart_policy.js";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const json = (p) =>
  JSON.parse(
    fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""),
  );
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

function board(
  seat,
  {
    turn = 5,
    phase = 4,
    lp = [8000, 8000],
    player = seat,
    relics = [[], []],
    stats = [[], []],
  } = {},
) {
  const e = new MobileDuel(allCards);
  Object.assign(e, {
    data,
    lp: [...lp],
    turn,
    player,
    phase,
    events: [],
    visuals: [],
    peak: { turns: 0 },
    pendingSummons: [],
    activeChain: [],
    battleProtected: [false, false],
    tributeSets: new Set(),
    releasedForSet: [0, 0],
    cancelledAttacks: new Map(),
    piercingTurn: {},
    piercingCards: new Map(),
    feedbackStats: new Map(),
    misprintedHands: [new Set(), new Set()],
    misprintedHandStats: [new Map(), new Map()],
    attackLocks: new Map(),
    attacksThisTurn: new Map(),
    aiModifiers: { activeRelics: relics, statRelics: stats, firstPlayer: 0 },
  });
  const zones = [{}, {}];
  e.query = (s, l) => {
    const z = zones[s][l] || [];
    return l === L.MZONE || l === L.SZONE
      ? Array.from(
          { length: l === L.MZONE ? 5 : 6 },
          (_, i) => z.find((c) => c.sequence === i) || null,
        )
      : z;
  };
  const put = (
    name,
    side,
    loc,
    {
      position = loc === L.MZONE ? 1 : loc === L.SZONE ? 10 : 0,
      sequence,
      ...more
    } = {},
  ) => {
    const list = zones[side][loc] || (zones[side][loc] = []);
    const code = id(name),
      d = data[code] || {};
    const c = {
      code,
      controller: side,
      owner: side,
      location: loc,
      sequence: sequence ?? list.length,
      position,
      attack: d.attack,
      defense: d.defense,
      level: d.level,
      attribute: d.attribute,
      race: d.race,
      status: 0,
      ...more,
    };
    list.push(c);
    return c;
  };
  for (let i = 0; i < 12; i++) {
    put("Kuriboh", 0, L.DECK);
    put("Kuriboh", 1, L.DECK);
  }
  return {
    e,
    put,
    me: seat,
    foe: 1 - seat,
    ctx: (prompt) => smartContext(e, seat, L, prompt),
  };
}
const idle = (seat, more = {}) => ({
  type: M.SELECT_IDLECMD,
  player: seat,
  summons: [],
  monster_sets: [],
  activates: [],
  spell_sets: [],
  special_summons: [],
  pos_changes: [],
  to_bp: true,
  to_ep: true,
  ...more,
});
const chainP = (seat, cards) => ({
  type: M.SELECT_CHAIN,
  player: seat,
  selects: cards,
});
const link = (c, player, targets = []) => ({
  code: c.code,
  player,
  location: c.location,
  sequence: c.sequence,
  targets,
});
const at = (c) => ({
  controller: c.controller,
  location: c.location,
  sequence: c.sequence,
});

const side = (seat, mine, theirs) => (seat ? [theirs, mine] : [mine, theirs]);

for (const seat of [0, 1]) {
  describe(`review Dec 23c CPU (seat ${seat})`, () => {
    it("41d901f7: a Set Call of the Haunted their Mobius destroys revives Dandylion (2 Fluff Tokens)", () => {
      const make = (inGrave) => {
        const b = board(seat, { player: 1 - seat }),
          { put, me, foe, e } = b;
        const coth = put("Call of the Haunted", me, L.SZONE, { sequence: 0 });
        put("The World Tree", me, L.SZONE, { sequence: 1, position: UP });
        put(inGrave, me, L.GRAVE);
        const mobius = put("Mobius the Frost Monarch", foe, L.MZONE, {
          sequence: 0,
        });
        e.activeChain = [link(mobius, foe, [at(coth)])];
        return b.ctx(chainP(me, [coth])).activation(coth, true);
      };
      expect(make("Dandylion")).toBeGreaterThanOrEqual(95);
      expect(make("Gemini Elf")).toBeLessThan(95); // control: a monster with no "sent to the GY" effect
    });

    it("1f618224: Lightning Vortex and Curse of the Masked Beast break a wall none of our attackers beats", () => {
      const make = (card, extra) => {
        const b = board(seat),
          { put, me, foe } = b;
        put("Vorse Raider", me, L.MZONE, { sequence: 0, attack_count: 0 });
        put("Archfiend Soldier", me, L.MZONE, { sequence: 1, attack_count: 0 });
        if (extra) put(extra, me, L.MZONE, { sequence: 2, attack_count: 0 });
        put("Aqua Madoor", foe, L.MZONE, { sequence: 0, position: DEF_UP });
        const c = put(card, me, L.HAND);
        put("The Masked Beast", me, L.HAND);
        put("Kuriboh", me, L.HAND);
        return b.ctx(idle(me, { activates: [c] })).activation(c, false);
      };
      expect(make("Lightning Vortex")).toBeGreaterThanOrEqual(100);
      expect(make("Curse of the Masked Beast")).toBeGreaterThanOrEqual(95);
      // control: Summoned Skull (2500) already beats the 2000 DEF wall
      expect(make("Lightning Vortex", "Summoned Skull")).toBeLessThan(0);
      expect(make("Curse of the Masked Beast", "Summoned Skull")).toBeLessThan(
        0,
      );
    });

    it("2f6291ac: Normal Barrier keeps Blue-Eyes safe from Fissure even under Iron Silence", () => {
      const make = (barrier) => {
        const theirs = [
          "cursed_iron_silence",
          ...(barrier ? ["normal_barrier"] : []),
        ];
        const b = board(seat, { relics: side(seat, [], theirs) }),
          { put, me, foe } = b;
        put("Blue-Eyes White Dragon", foe, L.MZONE, { sequence: 0 });
        const f = put("Fissure", me, L.HAND);
        return b.ctx(idle(me, { activates: [f] })).activation(f, false);
      };
      expect(make(true)).toBeLessThan(0);
      expect(make(false)).toBeGreaterThanOrEqual(0); // control: no Normal Barrier
    });

    it("61c874f6: no Nightmare Wheel on a Skilled Dark Magician with 3 Spell Counters", () => {
      const make = (n) => {
        const b = board(seat, { player: 1 - seat, phase: 1 }),
          { put, me, foe } = b;
        put("Skilled Dark Magician", foe, L.MZONE, {
          sequence: 0,
          counters: { 1: n },
        });
        const w = put("Nightmare Wheel", me, L.SZONE, { sequence: 0 });
        return b.ctx(chainP(me, [w])).activation(w, true);
      };
      expect(make(3)).toBeLessThan(0);
      expect(make(1)).toBeGreaterThanOrEqual(0); // control: it can't Tribute itself yet
    });

    it("6007c071: their Fusion pierces under their Fusion Fever relic", () => {
      const make = (fever) => {
        const b = board(seat, {
          stats: side(
            seat,
            [],
            fever
              ? [
                  {
                    effect: "approved_fusion_fever",
                    amount: 0,
                    filter: "",
                    key: "cursed_fusion_fever",
                  },
                ]
              : [],
          ),
        });
        const g = b.put("Gaia the Dragon Champion", b.foe, L.MZONE, {
          sequence: 0,
        });
        return b.ctx(idle(b.me)).pierce(g);
      };
      expect(make(true)).toBe(true);
      expect(make(false)).toBe(false); // control
    });

    it("81680ae6: Creature Swap gives a Spirit only when it returns this End Phase, and never one with Mirror of Yata", () => {
      const make = ({ summonedNow, mirror }) => {
        const b = board(seat),
          { put, me, foe, e } = b;
        const susa = put("Susa Soldier", me, L.MZONE, { sequence: 0 });
        if (summonedNow)
          e.spiritUpTurn = new Map([
            [`${me}:0`, { turn: e.turn, code: susa.code }],
          ]);
        if (mirror)
          put("Mirror of Yata", me, L.SZONE, {
            sequence: 0,
            position: UP,
            equipCard: at(susa),
          });
        put("Kuriboh", foe, L.MZONE, { sequence: 0, position: DOWN });
        const cs = put("Creature Swap", me, L.HAND);
        return b.ctx(idle(me, { activates: [cs] })).activation(cs, false);
      };
      expect(make({ summonedNow: false })).toBeLessThan(0);
      expect(make({ summonedNow: true, mirror: true })).toBeLessThan(0);
      expect(make({ summonedNow: true })).toBeGreaterThanOrEqual(0); // control: the Spirit goes back to our hand tonight
    });
  });
}
