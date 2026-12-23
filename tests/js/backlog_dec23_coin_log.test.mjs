// Dec 23 backlog (Discord Dec 21, TheLarvi: "Log in multiplayer doesn't seem to log coinflips"; dev "Will fix"): every
// coin toss and dice roll is written to the duel log, and the other seat of a PvP/Tag duel reads it from its side.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const json = (p) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""));

describe("coin tosses and dice rolls in the duel log", () => {
  it("logs each result, and the other seat sees it as the opponent's", async () => {
    const { MobileDuel } = await import("../../android/web/src/engine/duel.js");
    const { seatLogs } = await import("../../android/web/src/engine/tag-duel.js");
    const meta = json("android/web/public/content.json");
    // A rule that tosses 2 coins for player 0 and rolls 1 die for player 1 in the first Standby Phase.
    const rule =
      "do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE+PHASE_STANDBY) e:SetCountLimit(1) " +
      "e:SetOperation(function() Duel.TossCoin(0,2) Duel.TossDice(1,1) end) Duel.RegisterEffect(e,0) end";
    const e = await new MobileDuel([...meta.cards, ...meta.tokenCards]).init([
      json("android/web/public/engine-data.json"),
      json("android/web/public/scripts.json"),
    ]);
    let s = e.start(
      Array(40).fill(89631139),
      Array(40).fill(89631139),
      8000, 8000, 5, 5, [], [], rule,
    );
    for (let i = 0; i < 100 && !s.finished && e.turn <= 1; i++) {
      if (!e.pending) break;
      s = e.respond(e.auto());
      if (e.logs.some((l) => l.includes("Dice roll"))) break;
    }
    const coin = e.logs.find((l) => l.includes("Coin toss: "));
    const dice = e.logs.find((l) => l.includes("Dice roll: "));
    expect(coin).toMatch(/^You · Coin toss: (Heads|Tails) · (Heads|Tails)$/);
    expect(dice).toMatch(/^Opponent · Dice roll: [1-6]$/);
    expect(seatLogs([coin], 1)[0]).toMatch(/^Opponent · Coin toss: /);
  });
});
