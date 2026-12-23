// Review Dec 23b (ui2): the user's answers to items 10-13 of the Dec 23 list.
//  12. Randomized equips did not stick (TricMagic, Discord Dec 22/23):
//      - Graverobber's Retribution dealt Metalmorph's "equip this card to it" as a Normal Trap: the card was sent to
//        the GY when its activation resolved, because nothing kept it on the field (real Metalmorph pays
//        aux.RemainFieldCost).
//      - Exarion Universe dealt Sword Hunter's "equip all monsters destroyed by battle": the equip limit came from the
//        equip card and was never registered on the monster (Card.EquipByEffectLimit needs both), so every monster fell
//        off again at once, and the 200 ATK was an equip effect on the monster itself, which applies to nothing.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MobileDuel, M, R, I, B, L } from "../../android/web/src/engine/duel.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const json = (p) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""));

const STONE = 13039848; // Giant Soldier of Stone 1300/2000
const ELF = 15025844; // Mystical Elf 800/2000

async function duelWith(randomCards) {
  const meta = json("android/web/public/content.json");
  const scripts = json("android/web/public/scripts.json");
  // the library as it is in the source, not the last built bundle
  scripts["randomizer.lua"] = fs.readFileSync(
    process.env.RANDOMIZER_LUA || path.join(ROOT, "assets/data/randomizer/randomizer.lua"),
    "utf8",
  );
  const duel = await new MobileDuel([...meta.cards, ...(meta.tokenCards || [])]).init([
    json("android/web/public/engine-data.json"),
    scripts,
  ]);
  duel.data = { ...duel.data };
  for (const { id, name, desc, type, attack = 0, defense = 0, level = 0, rand } of randomCards) {
    duel.cards.set(id, { id, name, desc, type: type & 1 ? "Effect Monster" : "Trap Card" });
    duel.data[id] = {
      code: id, alias: 0, setcodes: [], type, level, attribute: type & 1 ? 4 : 0, race: type & 1 ? "128" : "0",
      attack, defense, lscale: 0, rscale: 0, link_marker: 0,
    };
    duel.scripts[`c${id}.lua`] =
      `if not Randomizer then Duel.LoadScript("randomizer.lua") end\nlocal s,id=GetID()\ns.rand=${rand}\n` +
      `function s.initial_effect(c) Randomizer.Build(c,s,id) end`;
  }
  return duel;
}

describe("randomized Metalmorph equip on a Normal Trap (Graverobber's Retribution)", () => {
  for (const [act, costs, gain] of [
    ["metalmorph_equip", "{}", 300],
    ["metalmorph_equip", `{{k="tribute_recover_stat"}}`, 300],
    ["blast_with_chain_equip", "{}", 500],
    ["kunai_with_chain", "{}", 500],
  ]) {
    it(`${act} stays on the field equipped to its target (costs ${costs})`, async () => {
      const ID = 191999102;
      const duel = await duelWith([
        {
          id: ID,
          name: "Test Retribution",
          desc: "Target 1 face-up monster on the field; equip this card to it; it gains 300 ATK/DEF.",
          type: 4,
          rand: `{slot="t_normal",frame="",conds={},costs=${costs},acts={{k="${act}"}},limits={},others={}}`,
        },
      ]);
      // player 0: two Giant Soldiers of Stone face-up and the Trap Set (usable this turn); player 1: Mystical Elf
      const setup = `
local done=false
local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS)
e:SetCode(EVENT_PHASE_START+PHASE_MAIN1)
e:SetOperation(function()
 if done then return end done=true
 for i=1,2 do
  local c=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_HAND|LOCATION_DECK,0,nil,${STONE})
  Duel.MoveToField(c,0,0,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
 end
 local c=Duel.GetFirstMatchingCard(Card.IsCode,1,LOCATION_HAND|LOCATION_DECK,0,nil,${ELF})
 Duel.MoveToField(c,1,1,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
 local t=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_HAND|LOCATION_DECK,0,nil,${ID})
 Duel.MoveToField(t,0,0,LOCATION_SZONE,POS_FACEDOWN,true)
 local q=Effect.CreateEffect(t)
 q:SetType(EFFECT_TYPE_SINGLE)
 q:SetCode(EFFECT_TRAP_ACT_IN_SET_TURN)
 q:SetProperty(EFFECT_FLAG_SET_AVAILABLE)
 t:RegisterEffect(q)
end)
Duel.RegisterEffect(e,0)
`;
      let s = duel.start([ID, ...Array(20).fill(STONE)], Array(20).fill(ELF), 8000, 8000, 5, 12345, [], [], setup, 5);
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
      const zone = duel.query(0, L.SZONE).filter(Boolean).map((c) => c.code);
      expect(zone).toContain(ID);
      expect(duel.query(0, L.GRAVE).filter(Boolean).map((c) => c.code)).not.toContain(ID);
      const boosted = [...duel.query(0, L.MZONE), ...duel.query(1, L.MZONE)]
        .filter(Boolean)
        .filter((c) => (c.code === STONE && c.attack === 1300 + gain) || (c.code === ELF && c.attack === 800 + gain));
      expect(boosted).toHaveLength(1);
    });
  }
});

describe("randomized Sword Hunter rule (Exarion Universe)", () => {
  it("equips the monster it destroyed by battle and gains 200 ATK", async () => {
    const ID = 191999101;
    const duel = await duelWith([
      {
        id: ID,
        name: "Test Exarion",
        desc: "At the end of the Battle Phase, equip all monsters destroyed by battle with this card this turn from the GYs to this card; it gains 200 ATK for each monster equipped by this effect.",
        type: 0x21,
        attack: 2400,
        defense: 1700,
        level: 5,
        rand: `{slot="m_main",frame="effect",conds={},costs={},acts={{k="sword_hunter"}},limits={},others={}}`,
      },
    ]);
    const setup = `
local done=false
local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS)
e:SetCode(EVENT_PHASE_START+PHASE_MAIN1)
e:SetOperation(function()
 if done then return end done=true
 local c=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_HAND|LOCATION_DECK,0,nil,${ID})
 Duel.MoveToField(c,0,0,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
 local o=Duel.GetFirstMatchingCard(Card.IsCode,1,LOCATION_HAND|LOCATION_DECK,0,nil,${STONE})
 Duel.MoveToField(o,1,1,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
end)
Duel.RegisterEffect(e,0)
`;
    // player 1 only has Spell-less Giant Soldiers of Stone; it is never left in a position to destroy the hunter
    let s = duel.start([ID, ...Array(30).fill(ELF)], Array(30).fill(STONE), 8000, 8000, 5, 7, [], [], setup, 5);
    let attacked = false;
    for (let i = 0; i < 400 && !s.finished && duel.pending && duel.turn <= 3; i++) {
      const m = duel.pending;
      let a;
      if (m.player === 0 && m.type === M.SELECT_IDLECMD) {
        if (duel.turn === 3 && m.to_bp && !attacked) a = { type: R.SELECT_IDLECMD, action: I.TO_BP, index: null };
        else if (duel.turn === 3 && attacked) break;
        else a = { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
      } else if (m.player === 0 && m.type === M.SELECT_BATTLECMD) {
        const index = (m.attacks || []).findIndex((c) => c.code === ID);
        if (!attacked && index >= 0) {
          attacked = true;
          a = { type: R.SELECT_BATTLECMD, action: B.SELECT_BATTLE, index };
        } else a = { type: R.SELECT_BATTLECMD, action: m.to_m2 ? B.TO_M2 : B.TO_EP, index: null };
      } else if (m.player === 0 && m.type === M.SELECT_CARD) a = { type: 5, indicies: [0] };
      else a = duel.auto();
      s = duel.respond(a);
    }
    expect(attacked).toBe(true);
    expect(duel.errors).toEqual([]);
    const hunter = duel.query(0, L.MZONE).filter(Boolean).find((c) => c.code === ID);
    expect(hunter).toBeTruthy();
    const equipped = duel.query(0, L.SZONE).filter(Boolean).map((c) => c.code);
    expect(equipped.filter((code) => code === STONE).length).toBeGreaterThanOrEqual(1);
    expect(hunter.attack).toBe(2400 + 200 * equipped.filter((code) => code === STONE).length);
  });
});

//  12b. The broken replay image (TricMagic, Discord Dec 23): a replay's randomized cards showed a missing picture
//       (assets/cards/<randomized id>.jpg) on the watch board, and the card window showed the run's card with that id and
//       its donor's scan. The replay viewer now answers for its own randomized cards and their drawn pictures.
describe("replay viewer pictures of randomized cards", () => {
  const stub = () =>
    new Proxy(function () {}, {
      get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : stub()),
      apply: () => stub(),
      construct: () => stub(),
    });
  const globals = ["document", "window", "localStorage", "navigator", "location", "matchMedia",
    "requestAnimationFrame", "Image", "Audio", "AudioContext", "HTMLElement", "customElements",
    "sessionStorage", "screen"];
  it("uses the replay's own card and picture, else its donor scan, never a missing file", async () => {
    for (const k of globals) if (!(k in globalThis)) globalThis[k] = stub();
    const { ReplayViewer } = await import("../../android/web/src/replays/duel-replay-viewer.js");
    const { CPUViewer } = await import("../../android/web/src/replays/cpu-viewer.js");
    const pot = { id: 191000004, name: "Avatar of The Pot", desc: "FLIP: ...", randomized: { art_from: 5285665 } };
    const viewer = Object.create(ReplayViewer.prototype);
    viewer.randomCards = new Map([[pot.id, pot]]);
    viewer.content = { cards: [] };
    viewer.engine = { cards: new Map([[pot.id, pot]]) };
    expect(viewer.randomCard(pot.id)).toBe(pot);
    expect(viewer.randomCard(191000005)).toBe(null);
    // before its picture is drawn: the donor's scan, on the board too
    expect(viewer.randomPicture(pot.id)).toBe("assets/cards/5285665.jpg");
    expect(CPUViewer.prototype.pic.call(viewer, pot.id)).toBe("assets/cards/5285665.jpg");
    viewer.pictures = new Map([[pot.id, "blob:drawn"]]);
    expect(viewer.randomPicture(pot.id)).toBe("blob:drawn");
    expect(CPUViewer.prototype.pic.call(viewer, pot.id)).toBe("blob:drawn");
    // a Watch CPU duel (no replay cards) with a run card: the donor scan, not assets/cards/191000004.jpg
    const watch = Object.create(CPUViewer.prototype);
    watch.content = { cards: [] };
    watch.engine = { cards: new Map([[pot.id, pot]]) };
    expect(watch.pic(pot.id)).toBe("assets/cards/5285665.jpg");
    expect(watch.pic(46986414)).toBe("assets/cards/46986414.jpg");
  });
});
