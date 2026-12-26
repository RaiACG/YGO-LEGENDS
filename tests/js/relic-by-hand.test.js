// A mod relic used by hand hangs its effect on one of your monsters (mod_hooks.STAT_TAGS). The player must see it on the
// relic, not as an effect of that monster (user, 2026-12-26: a Normal Monster was offered an "Effect").
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { DuelHost } from "../../android/web/src/duel-link/duel-host.js";
import { MobileDuel } from "../../android/web/src/engine/duel.js";

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const LP = 8000;
const HEALED = 500;
const LESSER_DRAGON = 55444629;
const RELIC = "dark"; // any relic: only its key matters
// A relic as the mods write them: its effect belongs to the first card in your hand, with a number of the mod's own.
const CODE = `local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW)
s:SetOperation(function(s) s:Reset() local c=Duel.GetFieldGroup(0,LOCATION_HAND,0):GetFirst()
local e=Effect.CreateEffect(c) e:SetDescription(868011) e:SetType(EFFECT_TYPE_IGNITION) e:SetRange(LOCATION_HAND) e:SetCountLimit(1)
e:SetOperation(function() Duel.Recover(0,${HEALED},REASON_EFFECT) end) c:RegisterEffect(e) end) Duel.RegisterEffect(s,0)`;
const PYTHON = `import sys
sys.path.insert(0,'game')
import game_path
game_path.install()
import passives,mod_hooks
run=dict(curses=[],challenge_level=0,character=0,gold=0,artifacts=['${RELIC}'])
print(passives.script(run)+chr(10)+mod_hooks.relic_block('${RELIC}',sys.argv[1]))`;
let engine;

beforeAll(async () => {
  const content = json("content.json");
  engine = await new MobileDuel([...content.cards, ...content.tokenCards]).init(
    [json("engine-data.json"), json("scripts.json")],
  );
}, 60000);

test("a relic's effect on a Normal Monster is offered on the relic", () => {
  const sent = [];
  const host = new DuelHost(engine, (message) => sent.push(message));
  const deck = Array(40).fill(LESSER_DRAGON);
  const passives = execFileSync(
    process.env.PYTHON || "python3",
    ["-B", "-c", PYTHON, CODE],
    { encoding: "utf8", maxBuffer: 1 << 26 },
  );
  host.startRun(
    {
      deck,
      enemy: deck,
      extra: [],
      enemyExtra: [],
      lp: LP,
      enemyLP: LP,
      draw: 5,
      seed: 5,
      passives,
    },
    [],
    () => {},
  );
  const ask = sent.at(-1);
  const effects = ask.options.filter((option) => option.action === "effect");
  expect(effects).toHaveLength(1);
  expect(effects[0]).toMatchObject({ relic: RELIC, at: { p: 0, l: 0, s: 0 } });

  const picks = [ask.options.indexOf(effects[0])];
  // The screen has shown what the relic does.
  host.receive({ t: "answer", id: ask.id, picks, sure: true });
  const steps = sent.filter((message) => message.t === "step");
  const events = steps.flatMap((step) => step.events);
  expect(events.find(({ k }) => k === "chain")).toMatchObject({ relic: RELIC });
  expect(steps.at(-1).state.lp[0]).toBe(LP + HEALED);
  engine.destroy();
});
