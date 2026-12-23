// Review Dec 23 (r1): rules fixes from the behaviour flags after v0.2.66.
//  1. flags 888b2b63 / 63f8fbce: a randomized "Target 1 monster your opponent controls; destroy it, then swap the original
//     ATK and DEF of all face-up monsters" destroyed the player's own monster. The second action sets every face-up
//     monster as a target too, and Duel.GetFirstTarget returned the lowest card id (the player's own monster).
//     randomizer.lua now lets each action read the targets its own prep chose.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MobileDuel, M, L } from "../../android/web/src/engine/duel.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const json = (p) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""));

const STONE = 13039848; // Giant Soldier of Stone 1300/2000 (player 0)
const ELF = 15025844; // Mystical Elf 800/2000 (player 1)

// Both players start with one monster face-up on the field, and player 0 holds the card `code`.
const setup = (code) => `
local done=false
local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS)
e:SetCode(EVENT_PHASE_START+PHASE_MAIN1)
e:SetOperation(function()
 if done then return end done=true
 local sc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_DECK,0,nil,${code})
 if sc then Duel.SendtoHand(sc,nil,REASON_RULE) end
 for p=0,1 do
  local c=Duel.GetFirstMatchingCard(Card.IsMonster,p,LOCATION_HAND|LOCATION_DECK,0,nil)
  Duel.MoveToField(c,p,p,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
 end
end)
Duel.RegisterEffect(e,0)
`;

async function duelWith(randomCards) {
  const meta = json("android/web/public/content.json");
  const scripts = json("android/web/public/scripts.json");
  // the library as it is in the source, not the last built bundle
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

// Answers every prompt with its first choice (no chains), except the cards `pick` names.
function settle(duel, pick = () => null, stop = (m) => false) {
  for (let i = 0; i < 60 && duel.pending && !duel.finished; i++) {
    const m = duel.pending;
    if (stop(m)) return m;
    if (m.type === M.SELECT_CHAIN) duel.respond({ type: 8, index: null });
    else if (m.type === M.SELECT_CARD) {
      const want = pick(m.selects || m.select_cards || []);
      duel.respond({ type: 5, indicies: [want ?? 0] });
    } else if (m.type === M.SELECT_PLACE || m.type === M.SELECT_DISFIELD) {
      // the first free zone: a set bit of field_mask is a zone that cannot be chosen (own zones in bits 0-15)
      const bit = [0, 1, 2, 3, 4, 8, 9, 10, 11, 12].find(
        (b) => !(Number(m.field_mask) & (1 << b)),
      );
      duel.respond({
        type: 10,
        places: [
          {
            player: m.player,
            location: bit < 8 ? L.MZONE : L.SZONE,
            sequence: bit % 8,
          },
        ],
      });
    } else if (m.type === M.SELECT_EFFECTYN || m.type === M.SELECT_YESNO)
      duel.respond({ type: 2, yes: false });
    else return m;
  }
  return duel.pending;
}

describe("randomized card with two actions, one targeting (flags 888b2b63, 63f8fbce)", () => {
  it("destroys the opponent's monster it targeted, then swaps ATK and DEF", async () => {
    const ID = 191999001;
    const duel = await duelWith([
      {
        id: ID,
        name: "Test Breeding Machine",
        desc: "Target 1 monster your opponent controls; destroy it, then swap the original ATK and DEF of all face-up monsters until the End Phase.",
        type: 2,
        rand: `{slot="s_normal",frame="",conds={},costs={},acts={{k="destroy_mon"},{k="swap_base_atk_def_all_turn"}},limits={},others={}}`,
      },
    ]);
    duel.start(
      [ID, ...Array(20).fill(STONE)],
      Array(20).fill(ELF),
      8000,
      8000,
      5,
      12345,
      [],
      [],
      setup(ID),
      5,
    );
    let m = settle(duel);
    expect(duel.errors).toEqual([]);
    expect(m?.type).toBe(M.SELECT_IDLECMD);
    const mine = duel.query(0, L.MZONE).filter(Boolean);
    const theirs = duel.query(1, L.MZONE).filter(Boolean);
    expect(mine.map((c) => c.code)).toEqual([STONE]);
    expect(theirs.map((c) => c.code)).toEqual([ELF]);
    const index = m.activates.findIndex((c) => c.code === ID);
    expect(index).toBeGreaterThanOrEqual(0);
    duel.respond({ type: 1, action: 5, index });
    let offered = [];
    settle(duel, (cards) => {
      offered = cards.map((c) => c.code);
      return cards.findIndex((c) => c.code === ELF);
    });
    expect(offered).toEqual([ELF]);
    expect(duel.query(1, L.MZONE).filter(Boolean)).toEqual([]);
    expect(duel.query(1, L.GRAVE).filter(Boolean).map((c) => c.code)).toContain(ELF);
    const stone = duel.query(0, L.MZONE).filter(Boolean);
    expect(stone.map((c) => c.code)).toEqual([STONE]);
    expect([stone[0].attack, stone[0].defense]).toEqual([2000, 1300]);
  });
});
