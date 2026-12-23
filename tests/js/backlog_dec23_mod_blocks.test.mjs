// Dec 23 backlog (Earth Dragon Alaba, Discord Dec 20): Mod Maker blocks played in the duel engine.
//  - relic "Special Summon 1 [monster] monster from your hand or Deck" (summon_choose, with a "from" zone);
//  - relic "[monster] monsters you control can make up to N attacks during each Battle Phase" (extra_attacks_n);
//  - card "skip your next N Draw Phases" (skip_next_n_draw_phases), the official reset count (Offerings to the Doomed).
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const json = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""));
const BEWD = 89631139;

// The relic Lua as the game writes it from the blocks (game/modding/mod_relic_blocks.py).
function relicLua(effects) {
  const code =
    "import sys,json; sys.path.insert(0,'game'); import game_path; game_path.install(); import mod_relic_blocks as m; " +
    "print(m.lua(json.loads(sys.argv[1])))";
  const r = spawnSync(path.join(ROOT, "python/python.exe"), ["-B", "-c", code, JSON.stringify(effects)], {
    cwd: ROOT,
    encoding: "utf8",
  });
  if (r.status !== 0) throw Error(r.stderr);
  return r.stdout.trim();
}

async function duel(rule) {
  const { MobileDuel } = await import("../../android/web/src/engine/duel.js");
  const meta = json("android/web/public/content.json");
  // This checkout's randomizer library, which the published scripts.json gets at the next build.
  const scripts = {
    ...json("android/web/public/scripts.json"),
    "randomizer.lua": fs.readFileSync(path.join(ROOT, "assets/data/randomizer/randomizer.lua"), "utf8"),
  };
  const e = await new MobileDuel([...meta.cards, ...meta.tokenCards]).init([
    json("android/web/public/engine-data.json"),
    scripts,
  ]);
  const s = e.start(Array(40).fill(BEWD), Array(40).fill(BEWD), 8000, 8000, 5, 5, [], [], rule);
  return { e, s };
}

describe("Alaba's Mod Maker blocks", () => {
  it("summon_choose Special Summons the picked monster from the hand or Deck", async () => {
    const lua = relicLua([
      { when: { k: "standby", whose: "you" }, do: [{ k: "summon_choose", monster: "any", from: "hand_deck" }] },
    ]);
    expect(lua).toContain("LOCATION_HAND|LOCATION_DECK");
    let { e, s } = await duel(lua);
    for (let i = 0; i < 60 && !s.finished && e.turn <= 1 && e.phase <= 4; i++) {
      if (!e.pending) break;
      if (e.snapshot().players[0].monsters.some((c) => c?.code === BEWD)) break;
      s = e.respond(e.auto());
    }
    expect(e.snapshot().players[0].monsters.filter((c) => c?.code === BEWD).length).toBeGreaterThan(0);
  });

  it("extra_attacks_n gives the attacks beyond the first as EFFECT_EXTRA_ATTACK's value", async () => {
    const lua = relicLua([{ when: { k: "always" }, do: [{ k: "extra_attacks_n", monster: "Dragon", n: 3 }] }]);
    expect(lua).toContain("EFFECT_EXTRA_ATTACK");
    expect(lua).toContain("SetValue(2)");
    const { e, s } = await duel(lua);
    expect(s.finished).toBeFalsy();
    expect(e.pending).toBeTruthy();
  });

  it("skip_next_n_draw_phases skips exactly N of your Draw Phases", async () => {
    const rule =
      'do local done=false local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE+PHASE_STANDBY) e:SetCountLimit(1) ' +
      'e:SetOperation(function(e) if done then return end done=true if not Randomizer then Duel.LoadScript("randomizer.lua") end ' +
      'Randomizer.RelicAct(e,0,nil,0,0,nil,0,0,{k="skip_next_n_draw_phases",n=2}) end) Duel.RegisterEffect(e,0) end';
    let { e, s } = await duel(rule);
    const deckAt = {};
    for (let i = 0; i < 2000 && !s.finished && e.turn <= 7; i++) {
      if (!e.pending) break;
      if (e.phase > 1) deckAt[e.turn] ??= e.snapshot().players[0].deck;
      s = e.respond(e.auto());
    }
    // Turns 3 and 5 (yours) are skipped; turn 7 draws again (the counts are read in Main Phase 1).
    expect(deckAt[3]).toBe(deckAt[1]);
    expect(deckAt[5]).toBe(deckAt[1]);
    expect(deckAt[7]).toBe(deckAt[1] - 1);
  });
});
