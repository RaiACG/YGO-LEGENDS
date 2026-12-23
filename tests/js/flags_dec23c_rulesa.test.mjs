// Review Dec 23c (rulesa): rules bugs from the evening's flags and Discord.
//  1. The First Sarcophagus (Discord TricMagic): "If 1 Sarcophagus card is removed from your side of the field, all of them
//     on your side of the field are sent to the Graveyard." Upstream also answered the opponent's Sarcophagus cards leaving,
//     so the opponent's Third Sarcophagus sent the player's Sarcophagus cards too (card-scripts/official/c31076103.lua).
//  2. Copycat Mirror on the CPU's side (Discord TricMagic): the side-1 script kept "IsSummonPlayer(1)", so the CPU's copy
//     copied its own Summons and never the player's (passives.multiplayer_script).
//  3. A randomized "switch control of that monster and this card" (flag 5cd8d82c, Happy Lover): with 5 monsters on your
//     field the FLIP effect was never offered, because its targets were checked with IsControlerCanBeChanged (needs a free
//     zone); a swap trades zones, as Creature Swap (randomizer.lua).
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { MobileDuel, M, R, I, L } from "../../android/web/src/engine/duel.js";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const json = (p) =>
  JSON.parse(
    fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""),
  );
const meta = json("android/web/public/content.json");
const cards = [...meta.cards, ...(meta.tokenCards || [])];
// The two edited scripts are read from source, so the test does not need a rebuilt scripts.json.
const src = (p) =>
  fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, "");
const engineFiles = () => [
  json("android/web/public/engine-data.json"),
  {
    ...json("android/web/public/scripts.json"),
    "randomizer.lua": src("assets/data/randomizer/randomizer.lua"),
    "c31076103.lua": src("card-scripts/official/c31076103.lua"),
  },
];
const id = (name) => meta.cards.find((c) => c.name === name).id;
const KURIBOH = id("Kuriboh");

// Places cards before the duel starts (as the Jinzo test did).
function withCards(duel, list) {
  const core = duel.core,
    startDuel = core.startDuel;
  core.startDuel = function (h) {
    core.startDuel = startDuel;
    for (const c of list)
      core.duelNewCard(h, { team: c.controller, duelist: 0, ...c });
    return startDuel.call(this, h);
  };
}
const codes = (duel, p, l) =>
  duel
    .query(p, l)
    .filter(Boolean)
    .map((c) => c.code);

//  4. Flag 9e1e6f8e: Proton Blast dealt the last 500 damage and then asked the winner to destroy 1 card; EDOPro only ends the
//     duel once the effect is done, so the duel sat at 0 LP on that prompt. Official rule: the Duel ends at once, so the
//     winner's prompts at that point are answered automatically (MobileDuel.advance).
describe("A duel ends as soon as a player reaches 0 LP", () => {
  it("a prompt after the lethal damage, in the same effect, does not hold the duel", async () => {
    const rule = `do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE_START|PHASE_MAIN1)
e:SetCountLimit(1) e:SetOperation(function() Duel.Damage(1,8000,REASON_EFFECT)
 Duel.Hint(HINT_SELECTMSG,0,HINTMSG_DESTROY) Duel.SelectMatchingCard(0,aux.TRUE,0,LOCATION_HAND,0,1,1,nil) end) Duel.RegisterEffect(e,0) end`;
    const duel = await new MobileDuel(cards).init(engineFiles());
    const s = duel.start(
      Array(40).fill(KURIBOH),
      Array(40).fill(KURIBOH),
      8000,
      8000,
      5,
      7,
      [],
      [],
      rule,
      0,
    );
    expect(duel.lp[1]).toBe(0);
    expect(duel.pending).toBeFalsy();
    expect(s.finished ?? duel.finished).toMatchObject({ player: 0 });
  });
});

describe("The First Sarcophagus only answers your own Sarcophagus cards", () => {
  it("destroying the opponent's Second Sarcophagus leaves your First Sarcophagus", async () => {
    const FIRST = 31076103,
      SECOND = 4081094,
      MST = id("Mystical Space Typhoon");
    const duel = await new MobileDuel(cards).init(engineFiles());
    withCards(duel, [
      {
        code: FIRST,
        controller: 0,
        location: L.SZONE,
        sequence: 0,
        position: 1,
      },
      { code: MST, controller: 0, location: L.HAND, sequence: 0, position: 8 },
      {
        code: FIRST,
        controller: 1,
        location: L.SZONE,
        sequence: 0,
        position: 1,
      },
      {
        code: SECOND,
        controller: 1,
        location: L.SZONE,
        sequence: 1,
        position: 1,
      },
    ]);
    let s = duel.start(
        Array(40).fill(KURIBOH),
        Array(40).fill(KURIBOH),
        8000,
        8000,
        5,
        7,
        [],
        [],
        "",
        0,
      ),
      used = false;
    for (let i = 0; i < 200 && !s.finished && duel.turn <= 1; i++) {
      const m = duel.pending;
      let r = duel.auto();
      if (m.player === 0 && m.type === M.SELECT_IDLECMD) {
        const mst = m.activates.findIndex((c) => c.code === MST);
        r =
          !used && mst >= 0
            ? { type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index: mst }
            : { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
        used ||= r.action === I.SELECT_ACTIVATE;
      }
      if (m.player === 0 && m.type === M.SELECT_CARD) {
        const k = m.selects.findIndex(
          (c) => c.code === SECOND && c.controller === 1,
        );
        if (k >= 0) r = { type: R.SELECT_CARD, indicies: [k] };
      }
      if (m.player === 0 && m.type === M.SELECT_CHAIN)
        r = { type: R.SELECT_CHAIN, index: null };
      s = duel.respond(r);
    }
    expect(used).toBe(true);
    expect(codes(duel, 1, L.GRAVE)).toEqual(
      expect.arrayContaining([FIRST, SECOND]),
    );
    expect(codes(duel, 0, L.SZONE)).toContain(FIRST);
    expect(codes(duel, 0, L.GRAVE)).not.toContain(FIRST);
  });
});

describe("Copycat Mirror on the CPU's side copies the player's Summons", () => {
  it("the player's Normal Summon is copied for the CPU", async () => {
    const rule = execFileSync(
      path.join(ROOT, "python/python.exe"),
      [
        "-B",
        "-c",
        "import sys;sys.path.insert(0,'game');import game_path;game_path.install();import passives;" +
          "run={'curses':[],'artifacts':['copycat_mirror'],'cursed_artifacts':[],'challenge_level':0};" +
          "sys.stdout.write('\\n'.join(passives.duel_rules(passives.multiplayer_script(run,1))))",
      ],
      { cwd: ROOT, encoding: "utf8", maxBuffer: 16 << 20 },
    );
    expect(rule).toContain("IsSummonPlayer(0)");
    const duel = await new MobileDuel(cards).init(engineFiles());
    let s = duel.start(
        Array(40).fill(KURIBOH),
        Array(40).fill(KURIBOH),
        8000,
        8000,
        5,
        7,
        [],
        [],
        rule,
        0,
      ),
      summoned = false;
    for (let i = 0; i < 200 && !s.finished && duel.turn <= 1; i++) {
      const m = duel.pending;
      let r = duel.auto();
      if (m.player === 0 && m.type === M.SELECT_IDLECMD)
        r =
          !summoned && m.summons?.length
            ? { type: R.SELECT_IDLECMD, action: I.SELECT_SUMMON, index: 0 }
            : { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
      if (r.action === I.SELECT_SUMMON) summoned = true;
      // The CPU's relic asks it which Summoned monster to copy: take it.
      if (m.player === 1 && m.type === M.SELECT_CARD)
        r = { type: R.SELECT_CARD, indicies: [0] };
      if (m.player === 0 && m.type === M.SELECT_CHAIN)
        r = { type: R.SELECT_CHAIN, index: null };
      s = duel.respond(r);
    }
    expect(summoned).toBe(true);
    expect(codes(duel, 0, L.MZONE)).toEqual([KURIBOH]);
    expect(codes(duel, 1, L.MZONE)).toEqual([KURIBOH]);
  });
});

describe("A randomized control swap works with a full field", () => {
  it("Happy Lover's FLIP effect is offered with 5 monsters and swaps control", async () => {
    // The randomized card from flag 5cd8d82c, as the replay recorded it.
    const happy = JSON.parse(
      String.raw`{"card":{"id":191000078,"name":"Happy Lover","desc":"FLIP: You can pay LP so that you only have 100 left, then target 1 monster your opponent controls; switch control of that monster and this card.","type":"Flip Effect Monster","race":"Spellcaster","attribute":"LIGHT","level":6,"atk":2300,"defense":2000,"sets":[],"strings":["Activate","Pay LP to keep \"Happy Lover\"?","","","","","","","","","","","","","",""]},"data":{"code":191000078,"alias":0,"setcodes":[],"type":2097185,"level":6,"attribute":16,"race":"2","attack":2300,"defense":2000,"lscale":0,"rscale":0,"link_marker":0}}`,
    );
    happy.script =
      '--Happy Lover (randomized card, dealt by randomizer.py)\nif not Randomizer then Duel.LoadScript("randomizer.lua") end\nlocal s,id=GetID()\n' +
      's.rand={slot="m_main",frame="effect",effects={{conds={{k="flip"}},costs={{k="pay_lp_down_to",n=100}},acts={{k="swap_control_with_opp_mon"}},limits={},others={}}}}\n' +
      "function s.initial_effect(c) Randomizer.BuildReal(c,s,id) end\n";
    const HAPPY = happy.card.id;
    const duel = await new MobileDuel(cards).init(engineFiles());
    duel.data = { ...duel.data, [HAPPY]: happy.data };
    duel.cards.set(HAPPY, happy.card);
    duel.scripts[`c${HAPPY}.lua`] = happy.script;
    withCards(duel, [
      ...[0, 1, 2, 3].map((sequence) => ({
        code: KURIBOH,
        controller: 0,
        location: L.MZONE,
        sequence,
        position: 1,
      })),
      {
        code: HAPPY,
        controller: 0,
        location: L.MZONE,
        sequence: 4,
        position: 8,
      },
      {
        code: KURIBOH,
        controller: 1,
        location: L.MZONE,
        sequence: 0,
        position: 1,
      },
    ]);
    let s = duel.start(
        Array(40).fill(KURIBOH),
        Array(40).fill(KURIBOH),
        8000,
        8000,
        5,
        7,
        [],
        [],
        "",
        0,
      ),
      flipped = false,
      offered = false;
    for (let i = 0; i < 200 && !s.finished && duel.turn <= 1; i++) {
      const m = duel.pending;
      let r = duel.auto();
      if (m.player === 0 && m.type === M.SELECT_IDLECMD) {
        const k = (m.pos_changes || []).findIndex((c) => c.code === HAPPY);
        r =
          !flipped && k >= 0
            ? {
                type: R.SELECT_IDLECMD,
                action: I.SELECT_POS_CHANGE ?? 2,
                index: k,
              }
            : { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
        if (k >= 0) flipped = true;
      }
      if (
        m.player === 0 &&
        m.type === M.SELECT_EFFECTYN &&
        Number(m.code) === HAPPY
      ) {
        offered = true;
        r = { type: R.SELECT_EFFECTYN, yes: true };
      }
      if (m.player === 0 && m.type === M.SELECT_CHAIN) {
        const k = (m.selects || []).findIndex((c) => c.code === HAPPY);
        if (k >= 0) offered = true;
        r = { type: R.SELECT_CHAIN, index: k >= 0 ? k : null };
      }
      s = duel.respond(r);
    }
    expect(flipped).toBe(true);
    expect(offered).toBe(true);
    expect(s.lp?.[0] ?? duel.lp[0]).toBe(100);
    expect(codes(duel, 1, L.MZONE)).toContain(HAPPY);
    expect(codes(duel, 0, L.MZONE).filter((c) => c === KURIBOH)).toHaveLength(
      5,
    );
  });
});
