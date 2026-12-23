// Review Dec 23 (Discord): fixes from the bugs channel.
//  1. Paladin of White Dragon (G, Discord Dec 22): the effect chooser showed "You can Ritual Summon this card with
//     "White Dragon Ritual"." for its Tribute effect. That sentence is a rule, and an unnamed effect from the Main Phase
//     menu (SELECT_IDLECMD) no longer takes a trigger's part ("At the start of the Damage Step ...").
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  effectChoices,
  splitEffects,
} from "../../android/web/src/duel/effect-chooser.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const cards = JSON.parse(
  fs.readFileSync(path.join(ROOT, "assets/data/cards.json"), "utf8"),
);
const byId = new Map(
  (Array.isArray(cards) ? cards : Object.values(cards)).map((c) => [
    Number(c.id),
    c,
  ]),
);
const PALADIN = 73398797;
const script = fs.readFileSync(
  path.join(ROOT, "third_party/CardScripts/official/c73398797.lua"),
  "utf8",
);
const ctx = (code) => ({
  code,
  relics: [],
  name: (c) => byId.get(c)?.name || "",
  text: (c) => byId.get(c)?.desc || "",
  spellTrap: () => false,
  describe: () => "",
  isSystem: () => false,
  hasCard: (c) => byId.has(c),
  script: (c) => (c === PALADIN ? script : ""),
  alias: () => 0,
});

describe("effect chooser, Paladin of White Dragon", () => {
  it("treats the Ritual Spell sentence as a rule", () => {
    const parts = splitEffects(byId.get(PALADIN).desc);
    expect(parts[0].activatable).toBe(false);
  });
  it("shows the Tribute effect from the Main Phase menu", () => {
    const [x] = effectChoices(
      [{ description: PALADIN * 16 + 1, idle: true }],
      ctx(PALADIN),
    );
    expect(x.text).toMatch(/^You can Tribute this card; Special Summon/);
  });
  it("still shows the destroy trigger in a chain window", () => {
    const [x] = effectChoices(
      [{ description: PALADIN * 16 + 0 }],
      ctx(PALADIN),
    );
    expect(x.text).toMatch(/^At the start of the Damage Step/);
  });
});

//  2. Legendary Jujitsu Master (MystRChaos, Discord Dec 22): attacking in Defense Position with the Shield Bash relic,
//     "If this Defense Position card battled a monster" did nothing; the script only checked being attacked.
describe("Legendary Jujitsu Master attacking in Defense Position", () => {
  it("places the monster it battled on top of the Deck", async () => {
    const { MobileDuel, M, R, I, B, L } = await import(
      "../../android/web/src/engine/duel.js"
    );
    const json = (p) =>
      JSON.parse(
        fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""),
      );
    const meta = json("android/web/public/content.json"),
      scripts = json("android/web/public/scripts.json");
    scripts["c25773409.lua"] = fs.readFileSync(
      path.join(ROOT, "card-scripts/official/c25773409.lua"),
      "utf8",
    );
    // Shield Bash's rule (approved_relic_effects.py): your Defense Position monsters can attack.
    const rule =
      "do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_DEFENSE_ATTACK) e:SetTargetRange(LOCATION_MZONE,0) e:SetTarget(function(e,c) return c:IsDefensePos() end) e:SetValue(1) Duel.RegisterEffect(e,0) end";
    const e = await new MobileDuel([...meta.cards, ...meta.tokenCards]).init([
      json("android/web/public/engine-data.json"),
      scripts,
    ]);
    // Jujitsu Master (Summoned turn 1, Defense turn 3, attacks) against Spirit Reaper, which battle can't destroy.
    let s = e.start(
      Array(40).fill(25773409),
      Array(40).fill(23205979),
      8000, 8000, 5, 7, [], [], rule,
    );
    const done = new Set();
    for (let i = 0; i < 400 && !s.finished && e.turn <= 3; i++) {
      const m = e.pending;
      if (!m) break;
      let a;
      if (m.player === 0 && m.type === M.SELECT_IDLECMD) {
        if (e.turn === 1 && m.summons?.length)
          a = { type: R.SELECT_IDLECMD, action: I.SELECT_SUMMON, index: 0 };
        else if (e.turn === 3 && m.pos_changes?.length && !done.has("pos")) {
          done.add("pos");
          a = { type: R.SELECT_IDLECMD, action: I.SELECT_POS_CHANGE, index: 0 };
        } else if (e.turn === 3 && m.to_bp)
          a = { type: R.SELECT_IDLECMD, action: I.TO_BP, index: null };
        else a = { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
      } else if (m.player === 0 && m.type === M.SELECT_BATTLECMD) {
        if (m.attacks?.length && !done.has("atk")) {
          done.add("atk");
          a = { type: R.SELECT_BATTLECMD, action: B.SELECT_BATTLE, index: 0 };
        } else a = { type: R.SELECT_BATTLECMD, action: B.TO_EP, index: null };
      } else a = e.auto();
      s = e.respond(a);
    }
    expect([...done]).toEqual(["pos", "atk"]);
    expect(e.query(1, L.MZONE).filter(Boolean)).toHaveLength(0);
  });
});

//  3. Undying Legion (WhiteTetsu, Discord Dec 22): "All LP you gain are halved" gave the full gain and then took half
//     back (+1000, -500), and that LP loss paid No Pain No Gain. Dian Keto now gains 500 with no LP loss.
describe("Undying Legion halves LP gains up front", () => {
  it("Dian Keto the Cure Master gains 500 and loses nothing", async () => {
    const { execFileSync } = await import("node:child_process");
    const { MobileDuel, M, R, I } = await import(
      "../../android/web/src/engine/duel.js"
    );
    const json = (p) =>
      JSON.parse(
        fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""),
      );
    const rule = execFileSync(
      path.join(ROOT, "python/python.exe"),
      [
        "-B",
        "-c",
        "import sys;sys.path.insert(0,'game');import game_path;game_path.install();import passives;" +
          "sys.stdout.write(passives.multiplayer_script({'curses':[],'artifacts':['undying_legion'],'cursed_artifacts':[],'challenge_level':0},0))",
      ],
      { cwd: ROOT, encoding: "utf8", maxBuffer: 16 << 20 },
    );
    const meta = json("android/web/public/content.json");
    const e = await new MobileDuel([...meta.cards, ...meta.tokenCards]).init([
      json("android/web/public/engine-data.json"),
      json("android/web/public/scripts.json"),
    ]);
    const DIAN_KETO = 84257639;
    let s = e.start(
      Array(40).fill(DIAN_KETO),
      Array(40).fill(DIAN_KETO),
      8000, 8000, 5, 7, [], [], rule,
    );
    let used = false;
    for (let i = 0; i < 100 && !s.finished && e.turn <= 1; i++) {
      const m = e.pending;
      if (!m) break;
      let a;
      if (m.player === 0 && m.type === M.SELECT_IDLECMD) {
        a =
          !used && m.activates?.length
            ? { type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index: 0 }
            : { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
        used ||= a.action === I.SELECT_ACTIVATE;
      } else a = e.auto();
      s = e.respond(a);
    }
    expect(s.lp[0]).toBe(8500);
    const seen = e.events.filter((x) => ["lp_lost", "recover"].includes(x.kind));
    expect(seen).toEqual([{ kind: "recover", amount: 500 }]);
  });
});
