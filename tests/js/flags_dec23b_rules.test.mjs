// Review Dec 23b (rules2): the user's answers to the Dec 23 list.
//  4. flag b12ec196: Divine Gambler (fused relic second_coin_toss) called one result for every coin. It now asks per coin
//     where the number of Heads changes the effect (Gambler of Legend), and keeps one call where it does not (Blowback Dragon).
//  6. flag ded0a094: the material-sum window named "hand or field" when Contract with the Abyss could use GY materials.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { MobileDuel, M, L, R } from "../../android/web/src/engine/duel.js";
import { sumMaterialsText } from "../../android/web/src/duel/selection-feedback.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const json = (p) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""));

const GAMBLER = 2196767; // Gambler of Legend: 3 Heads destroy their monsters, 2 Heads discard 1 random card of theirs
const BLOWBACK = 25551951; // Blowback Dragon: 2 or more Heads of 3 destroy 1 card
const ELF = 15025844; // Mystical Elf (player 1)

// The relic's Lua as the run builds it.
const gamblerLua = () =>
  execFileSync(
    path.join(ROOT, "python/python.exe"),
    [
      "-B",
      "-c",
      "import sys;sys.path.insert(0,'game');import game_path;game_path.install();import relic_fusions;sys.stdout.write(relic_fusions.effect('fused_second_coin_toss'))",
    ],
    { cwd: ROOT, encoding: "utf8" },
  );

// Player 0's `code` and player 1's Mystical Elf start face-up on the field.
const setup = (code) => `
local done=false
local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS)
e:SetCode(EVENT_PHASE_START+PHASE_MAIN1)
e:SetOperation(function()
 if done then return end done=true
 local c=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_DECK|LOCATION_HAND,0,nil,${code})
 Duel.MoveToField(c,0,0,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
 local o=Duel.GetFirstMatchingCard(Card.IsCode,1,LOCATION_DECK|LOCATION_HAND,0,nil,${ELF})
 Duel.MoveToField(o,1,1,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
end)
Duel.RegisterEffect(e,0)
`;

function settle(duel, onCoin) {
  for (let i = 0; i < 80 && duel.pending && !duel.finished; i++) {
    const m = duel.pending;
    if (m.type === M.SELECT_CHAIN) duel.respond({ type: R.SELECT_CHAIN, index: null });
    else if (m.type === M.SELECT_OPTION && m.player === 0) {
      const names = m.options.map((v) => duel.description(v));
      const heads = names.findIndex((t) => /heads/i.test(t));
      expect(heads).toBeGreaterThanOrEqual(0);
      const want = onCoin() ? heads : names.findIndex((t) => /tails/i.test(t));
      duel.respond({ type: R.SELECT_OPTION, index: want });
    } else if (m.type === M.SELECT_CARD) duel.respond({ type: 5, indicies: [0] });
    else if (m.type === M.SELECT_PLACE || m.type === M.SELECT_DISFIELD) {
      // the first free zone: a set bit of field_mask is a zone that cannot be chosen (own zones in bits 0-15)
      const bit = [0, 1, 2, 3, 4, 8, 9, 10, 11, 12].find((b) => !(Number(m.field_mask) & (1 << b)));
      duel.respond({
        type: 10,
        places: [{ player: m.player, location: bit < 8 ? L.MZONE : L.SZONE, sequence: bit % 8 }],
      });
    } else if (m.type === M.SELECT_EFFECTYN || m.type === M.SELECT_YESNO)
      duel.respond({ type: m.type === M.SELECT_EFFECTYN ? R.SELECT_EFFECTYN : R.SELECT_YESNO, yes: false });
    else return m;
  }
  return duel.pending;
}

async function tossWith(code, calls) {
  const meta = json("android/web/public/content.json");
  const duel = await new MobileDuel([...meta.cards, ...(meta.tokenCards || [])]).init([
    json("android/web/public/engine-data.json"),
    json("android/web/public/scripts.json"),
  ]);
  duel.start(
    [code, ...Array(20).fill(ELF)],
    Array(20).fill(ELF),
    8000,
    8000,
    5,
    424242,
    [],
    [],
    gamblerLua() + "\n" + setup(code),
    5,
  );
  let m = settle(duel, () => true);
  expect(duel.errors).toEqual([]);
  expect(m?.type).toBe(M.SELECT_IDLECMD);
  const index = m.activates.findIndex((c) => c.code === code);
  expect(index).toBeGreaterThanOrEqual(0);
  const hand = duel.query(1, L.HAND).length;
  let asked = 0;
  duel.respond({ type: R.SELECT_IDLECMD, action: 5, index });
  m = settle(duel, () => calls[asked++] ?? true);
  expect(duel.errors).toEqual([]);
  return { duel, asked, hand, m };
}

describe("Divine Gambler asks per coin only where it matters (flag b12ec196)", () => {
  it("Gambler of Legend: 3 calls, so 2 Heads (a random discard) can be chosen", async () => {
    const { duel, asked, hand } = await tossWith(GAMBLER, [true, true, false]);
    expect(asked).toBe(3);
    expect(duel.query(1, L.MZONE).filter(Boolean).map((c) => c.code)).toEqual([ELF]);
    expect(duel.query(1, L.HAND).length).toBe(hand - 1);
  });
  it("Blowback Dragon: one call sets all 3 coins", async () => {
    const { asked } = await tossWith(BLOWBACK, [true]);
    expect(asked).toBe(1);
  });
});

describe("material-sum window names the allowed zones (flag ded0a094)", () => {
  const at = (...locs) => locs.map((location) => ({ location }));
  it("says GY when a GY material is offered", () => {
    expect(sumMaterialsText(at(L.HAND, L.GRAVE), L, 4, 0)).toBe(
      "Choose materials from your hand or GY. Required total: 4.",
    );
    expect(sumMaterialsText(at(L.HAND, L.MZONE, L.GRAVE), L, 8, 1)).toBe(
      "Choose materials from your hand, field or GY. Required total: 8 or more.",
    );
    expect(sumMaterialsText(at(L.GRAVE), L, 4, 0)).toBe(
      "Choose materials from your GY. Required total: 4.",
    );
  });
  it("keeps the hand or field text, and a plain one for other zones", () => {
    expect(sumMaterialsText(at(L.HAND, L.MZONE), L, 6, 0)).toBe(
      "Choose materials from your hand or field. Required total: 6.",
    );
    expect(sumMaterialsText(at(L.HAND, L.DECK), L, 6, 0)).toBe(
      "Choose materials. Required total: 6.",
    );
  });
  it("every text has its translations", () => {
    const de = json("assets/data/i18n/ui/de.json");
    for (const locs of [[L.GRAVE], [L.HAND, L.GRAVE], [L.MZONE, L.GRAVE], [L.HAND, L.MZONE, L.GRAVE], [L.DECK]])
      for (const lang of ["de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id"]) {
        const key = sumMaterialsText(at(...locs), L, "{0}", 0).replace("{0}.", "{0}{1}.");
        expect(json(`assets/data/i18n/ui/${lang}.json`)[key], `${lang}: ${key}`).toBeTruthy();
      }
    expect(de).toBeTruthy();
  });
});

// 7. "grey out negated cards" (flag ec734d9d): a face-up Call of the Haunted under Jinzo is is_disabled in the snapshot the
//    field is drawn from, and mobile.js zone() turns that into the "negated" class the CSS greys out.
describe("negated cards on the main field (flag ec734d9d)", () => {
  const JINZO = 77585513,
    COTH = 97077563;
  it("a face-up Trap under Jinzo reads as negated, and the field marks it", async () => {
    const meta = json("android/web/public/content.json");
    const duel = await new MobileDuel([...meta.cards, ...(meta.tokenCards || [])]).init([
      json("android/web/public/engine-data.json"),
      json("android/web/public/scripts.json"),
    ]);
    duel.start(
      [COTH, ...Array(20).fill(ELF)],
      [JINZO, ...Array(20).fill(ELF)],
      8000,
      8000,
      5,
      7,
      [],
      [],
      `local done=false
local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE_START+PHASE_MAIN1)
e:SetOperation(function() if done then return end done=true
 Duel.MoveToField(Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_DECK|LOCATION_HAND,0,nil,${COTH}),0,0,LOCATION_SZONE,POS_FACEUP,true)
 Duel.MoveToField(Duel.GetFirstMatchingCard(Card.IsCode,1,LOCATION_DECK|LOCATION_HAND,0,nil,${JINZO}),1,1,LOCATION_MZONE,POS_FACEUP_ATTACK,true)
end) Duel.RegisterEffect(e,0)`,
      5,
    );
    settle(duel, () => true);
    expect(duel.errors).toEqual([]);
    const s = duel.snapshot();
    const trap = s.players[0].spells.find((c) => c?.code === COTH);
    expect(trap?.is_disabled).toBe(true);
    expect(s.players[1].monsters.find((c) => c?.code === JINZO)?.is_disabled).toBe(false);
    const src = fs.readFileSync(path.join(ROOT, "android/web/mobile.js"), "utf8");
    expect(src).toMatch(/\$\{known && !hidden && \w+\.is_disabled \? " negated" : ""\}/);
    expect(fs.readFileSync(path.join(ROOT, "android/web/mobile.css"), "utf8")).toMatch(/\.zone\.negated img\s*\{[^}]*grayscale/);
  });
});
