// The user's relic picks of 2026-12-24 (game/relics/relics_dec24.py) in the real core, with the Lua passives.py writes:
// Send in the Clowns, Safety Net, Clown Party, Bloodletting and Pot of Biblical Greed. Shop and card-pool rules:
// tests/python/test_relics_dec24.py.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  MobileDuel,
  M,
  R,
  I,
  B,
  L,
} from "../../android/web/src/engine/duel.js";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const json = (p) =>
  JSON.parse(
    fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""),
  );
const meta = json("android/web/public/content.json");
const id = (name) => meta.cards.find((c) => c.name === name).id;
const KEYS = [
  "",
  "send_in_the_clowns",
  "safety_net",
  "clown_party",
  "cursed_bloodletting",
  "cursed_pot_of_biblical_greed",
];
const START_LP = 8000;
const SAGGI = id("Saggi the Dark Clown");
const BEWD = id("Blue-Eyes White Dragon");
const KURIBOH = id("Kuriboh");

// Each relic's duel script, as passives.script writes it for a run that owns only that relic.
const scripts = JSON.parse(
  execFileSync(
    path.join(ROOT, "python/python.exe"),
    [
      "-B",
      "-c",
      "import sys,json;sys.path.insert(0,'game');import game_path;game_path.install();import passives\n" +
        "base={'curses':[],'challenge_level':0,'character':0}\n" +
        `print(json.dumps({k:passives.script(dict(base,artifacts=[k] if k else []),telemetry=False) for k in ${JSON.stringify(KEYS)}}))`,
    ],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 },
  ),
);
const duel = await new MobileDuel([
  ...meta.cards,
  ...(meta.tokenCards || []),
]).init([
  json("android/web/public/engine-data.json"),
  json("android/web/public/scripts.json"),
]);
const fill = (code) => Array.from({ length: 40 }, () => code);
const onField = (code, p = 0) =>
  `Duel.MoveToField(Duel.CreateToken(${p},${code}),${p},${p},LOCATION_MZONE,POS_FACEUP_ATTACK,true)`;
// `setup` runs at the start of the first Draw Phase; `look(turn)` reads the field at each of player 0's Main Phase 1.
function play(
  key,
  {
    deck,
    enemy = fill(KURIBOH),
    setup = "",
    turns = 3,
    plan = () => null,
    look = () => {},
  },
) {
  const hook = `local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW) s:SetOperation(function(e) e:Reset() ${setup} end) Duel.RegisterEffect(s,0)`;
  duel.start(
    deck,
    enemy,
    START_LP,
    START_LP,
    5,
    5,
    [],
    [],
    hook + "\n" + scripts[key],
  );
  const looked = new Set();
  for (
    let i = 0;
    i < 4000 && duel.pending && !duel.finished && duel.turn <= turns;
    i++
  ) {
    const m = duel.pending;
    if (
      m.type === M.SELECT_IDLECMD &&
      m.player === 0 &&
      !looked.has(duel.turn)
    ) {
      looked.add(duel.turn);
      look(duel.turn);
    }
    const own = plan(m);
    if (own) duel.respond(own);
    else if (m.type === M.SELECT_IDLECMD)
      // The opponent goes to its Battle Phase and attacks with everything; player 0 never attacks.
      duel.respond({
        type: R.SELECT_IDLECMD,
        action:
          m.player === 1 && m.to_bp ? I.TO_BP : m.to_ep ? I.TO_EP : I.TO_BP,
        index: null,
      });
    else if (m.type === M.SELECT_BATTLECMD)
      duel.respond(
        m.attacks.length && m.player === 1
          ? { type: R.SELECT_BATTLECMD, action: B.SELECT_BATTLE, index: 0 }
          : {
              type: R.SELECT_BATTLECMD,
              action: m.to_m2 ? B.TO_M2 : B.TO_EP,
              index: null,
            },
      );
    else duel.respond(duel.auto());
  }
  expect(duel.errors.filter((x) => String(x).trim())).toEqual([]);
}
const mine = (code, p = 0, loc = L.MZONE) =>
  duel
    .query(p, loc)
    .filter(Boolean)
    .filter((c) => c.code === code);

describe("Dec 24 relics in the core", () => {
  it("Send in the Clowns: Clown monsters gain 500 ATK/DEF", () => {
    let seen;
    play("send_in_the_clowns", {
      deck: fill(KURIBOH),
      setup: onField(SAGGI),
      turns: 1,
      look: () => (seen = mine(SAGGI).map((c) => [c.attack, c.defense])),
    });
    expect(seen).toEqual([[600 + 500, 1500 + 500]]);
  });

  it("Safety Net: only the first Clown destroyed by battle each turn survives", () => {
    play("safety_net", {
      deck: fill(KURIBOH),
      setup: [
        onField(SAGGI),
        onField(SAGGI),
        onField(BEWD, 1),
        onField(BEWD, 1),
      ].join(" "),
      turns: 2,
    });
    expect(mine(SAGGI).length).toBe(1);
    play("", {
      deck: fill(KURIBOH),
      setup: [
        onField(SAGGI),
        onField(SAGGI),
        onField(BEWD, 1),
        onField(BEWD, 1),
      ].join(" "),
      turns: 2,
    });
    expect(mine(SAGGI).length).toBe(0);
  });

  it("Clown Party: +600 ATK/DEF and 3 Clown monsters from the Deck in your Standby Phase", () => {
    let seen;
    const hand = (key) => {
      play(key, {
        deck: fill(SAGGI),
        turns: 1,
        look: () => (seen = duel.query(0, L.HAND).filter(Boolean).length),
      });
      return seen;
    };
    expect(hand("clown_party") - hand("")).toBe(3);
    play("clown_party", {
      deck: fill(KURIBOH),
      setup: onField(SAGGI),
      turns: 1,
      look: () => (seen = mine(SAGGI).map((c) => c.attack)),
    });
    expect(seen).toEqual([600 + 600]);
  });

  it("Bloodletting: any number of Normal Summons, 600 LP each", () => {
    let summoned = 0;
    play("cursed_bloodletting", {
      deck: fill(KURIBOH),
      turns: 1,
      plan: (m) => {
        if (m.type !== M.SELECT_IDLECMD || m.player !== 0 || summoned >= 3)
          return null;
        const k = m.summons.findIndex((c) => c.code === KURIBOH);
        if (k < 0) return null;
        summoned++;
        return { type: R.SELECT_IDLECMD, action: I.SELECT_SUMMON, index: k };
      },
    });
    expect([summoned, mine(KURIBOH).length, duel.lp[0]]).toEqual([
      3,
      3,
      START_LP - 3 * 600,
    ]);
  });

  it("Pot of Biblical Greed: each draw draws 1 more and costs 200 LP per card drawn", () => {
    let seen;
    const at3 = (key) => {
      play(key, {
        deck: fill(KURIBOH),
        turns: 3,
        look: (turn) => {
          if (turn === 3)
            seen = [duel.query(0, L.HAND).filter(Boolean).length, duel.lp[0]];
        },
      });
      return seen;
    };
    const [baseHand] = at3("");
    // The Draw Phases of turns 1 and 3 each draw 2 (1 + 1): 400 LP each. The opening hand does not count. The turn 1 End
    // Phase discards down to 6, so turn 3 shows 6 + 2 cards (baseline: 5 + 1 + 1).
    expect(baseHand).toBe(7);
    expect(at3("cursed_pot_of_biblical_greed")).toEqual([
      6 + 2,
      START_LP - 2 * 2 * 200,
    ]);
  });
});
