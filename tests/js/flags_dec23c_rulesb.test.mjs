// Review Dec 23c (rulesb).
//  32. Floppy (Discord Dec 23): a randomized Normal Spell "Target 1 monster your opponent controls; destroy it, then
//      return this card to your hand." (destroy_mon + self_gy_to_hand) went to the GY instead of the hand.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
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

const STONE = 13039848; // Giant Soldier of Stone 1300/2000
const ELF = 15025844; // Mystical Elf 800/2000

async function duelWith(randomCards) {
  const meta = json("android/web/public/content.json");
  const scripts = json("android/web/public/scripts.json");
  scripts["randomizer.lua"] = fs.readFileSync(
    path.join(ROOT, "assets/data/randomizer/randomizer.lua"),
    "utf8",
  );
  const duel = await new MobileDuel([
    ...meta.cards,
    ...(meta.tokenCards || []),
  ]).init([json("android/web/public/engine-data.json"), scripts]);
  duel.data = { ...duel.data };
  for (const { id, name, desc, type, rand } of randomCards) {
    duel.cards.set(id, { id, name, desc, type: "Spell Card" });
    duel.data[id] = {
      code: id,
      alias: 0,
      setcodes: [],
      type,
      level: 0,
      attribute: 0,
      race: "0",
      attack: 0,
      defense: 0,
      lscale: 0,
      rscale: 0,
      link_marker: 0,
    };
    duel.scripts[`c${id}.lua`] =
      `if not Randomizer then Duel.LoadScript("randomizer.lua") end\nlocal s,id=GetID()\ns.rand=${rand}\n` +
      `function s.initial_effect(c) Randomizer.Build(c,s,id) end`;
  }
  return duel;
}

describe("randomized Normal Spell that returns itself to the hand (Floppy, The Warrior Returning Alive)", () => {
  it("destroys the target, then goes to the hand, not the GY", async () => {
    const ID = 191999201;
    const duel = await duelWith([
      {
        id: ID,
        name: "Test Returning",
        desc: "Target 1 monster your opponent controls; destroy it, then return this card to your hand.",
        type: 2,
        rand: `{slot="s_normal",frame="",conds={},costs={},acts={{k="destroy_mon"},{k="self_gy_to_hand"}},limits={},others={}}`,
      },
    ]);
    const setup = `
local done=false
local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS)
e:SetCode(EVENT_PHASE_START+PHASE_MAIN1)
e:SetOperation(function()
 if done then return end done=true
 local c=Duel.GetFirstMatchingCard(Card.IsCode,1,LOCATION_HAND|LOCATION_DECK,0,nil,${ELF})
 Duel.MoveToField(c,1,1,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
 local t=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_DECK,0,nil,${ID})
 if t then Duel.SendtoHand(t,nil,REASON_RULE) end
end)
Duel.RegisterEffect(e,0)
`;
    let s = duel.start(
      [ID, ...Array(20).fill(STONE)],
      Array(20).fill(ELF),
      8000,
      8000,
      5,
      12345,
      [],
      [],
      setup,
      5,
    );
    let used = false;
    for (let i = 0; i < 80 && !s.finished && duel.pending; i++) {
      const m = duel.pending;
      let a;
      if (m.player === 0 && m.type === M.SELECT_IDLECMD) {
        const index = (m.activates || []).findIndex((c) => c.code === ID);
        if (!used && index >= 0) {
          used = true;
          a = { type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index };
        } else break;
      } else if (m.type === M.SELECT_CARD) a = { type: 5, indicies: [0] };
      else if (m.type === M.SELECT_CHAIN) a = { type: 8, index: null };
      else a = duel.auto();
      s = duel.respond(a);
    }
    expect(used).toBe(true);
    expect(duel.errors).toEqual([]);
    expect(
      duel
        .query(1, L.MZONE)
        .filter(Boolean)
        .map((c) => c.code),
    ).not.toContain(ELF);
    expect(
      duel
        .query(0, L.GRAVE)
        .filter(Boolean)
        .map((c) => c.code),
    ).not.toContain(ID);
    expect(
      duel
        .query(0, L.HAND)
        .filter(Boolean)
        .map((c) => c.code),
    ).toContain(ID);
  });
});
