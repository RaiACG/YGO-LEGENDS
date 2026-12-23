// Review Dec 23b, item 14 (mods): the user's answers to the Dec 23 list.
//  1. Mod duelists had empty card-sleeve slots (Pennybags, Discord Dec 22).
//  2. The Pixel Art look left the Graveyard's top card a shrunk, blurry whole card (dev, Discord Dec 22).
//  3-5. A mod's alternate win played Exodia's finale with Exodia's pieces (Overlondon, Discord Dec 22). Now the engine
//     names the cards that won (win-source.js), a mod win plays the finale with its own cards, a card's Lua or its
//     cards.json names the animation, and code/main.js can register animations of its own (api.winAnimation).
import { beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  winFinale,
  setModCardWins,
  registerWinAnimation,
  clearWinAnimations,
  isModCardId,
} from "../../android/web/src/duel/win-animations.js";
import { isCardWin } from "../../android/web/src/duel/exodia-finale.js";
import { parseWinSource } from "../../android/web/src/engine/win-source.js";
import { modWinRows } from "../../android/web/src/mods/mod-win-animations.js";
import {
  sleeveImage,
  setMadeSleeve,
} from "../../android/web/src/cosmetics/sleeves.js";
import { modSleeveJobs } from "../../android/web/src/mods/mod-sleeves.js";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const json = (p) =>
  JSON.parse(
    fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, ""),
  );
const EXODIA = [70903634, 8124921, 33396948, 44519536, 7902349];
const MOD_A = 201000001,
  MOD_B = 201000002;

describe("which finale a win plays", () => {
  beforeEach(() => clearWinAnimations());
  it("keeps the game's own Exodia, Final Countdown and Destiny Board finales", () => {
    expect(winFinale({ player: 0, reason: 0x10, cards: EXODIA })).toBe(null);
    expect(winFinale({ player: 0, reason: 0x10 })).toBe(null);
    expect(isCardWin({ player: 0, reason: 0x10, cards: EXODIA })).toBe(true);
    expect(isCardWin({ player: 0, reason: 0x11, cards: [95308449] })).toBe(
      true,
    );
    expect(isCardWin({ player: 0, reason: 1 })).toBe(false);
  });
  it("shows a mod's own cards for a win that copies Exodia's reason", () => {
    const r = { player: 0, reason: 0x10, cards: [MOD_A, MOD_B, MOD_A] };
    expect(winFinale(r)).toEqual({
      animation: "pieces",
      cards: [MOD_A, MOD_B],
    });
    expect(isCardWin(r)).toBe(true);
    // Any card-win reason, not only the three with a finale (a mod using Last Turn's reason, 0x16).
    expect(winFinale({ ...r, reason: 0x16 })?.animation).toBe("pieces");
  });
  it("lets the card's script or its cards.json name the animation and the cards", () => {
    setModCardWins(
      modWinRows([
        {
          data: {
            add: [
              { id: MOD_A, win_animation: "countdown" },
              { id: MOD_B, win_animation: "none" },
              { id: MOD_B + 1, win_cards: [MOD_B + 2, MOD_B + 3] },
            ],
            change: { 28566710: { desc: "new text" } },
          },
        },
      ]),
    );
    expect(winFinale({ reason: 0x10, cards: [MOD_A] })).toEqual({
      animation: "countdown",
      cards: [MOD_A],
    });
    expect(isCardWin({ reason: 0x10, cards: [MOD_B] })).toBe(false);
    expect(winFinale({ reason: 0x10, cards: [MOD_B + 1] }).cards).toEqual([
      MOD_B + 2,
      MOD_B + 3,
    ]);
    // The script's own name wins over the card's data; an unknown name plays the default.
    expect(
      winFinale({ reason: 0x10, cards: [MOD_A], animation: "pieces" })
        .animation,
    ).toBe("pieces");
    expect(
      winFinale({ reason: 0x10, cards: [MOD_A], animation: "nobody" })
        .animation,
    ).toBe("pieces");
    // A game card a mod only re-texted stays the game's (Last Turn keeps no finale).
    expect(isModCardId(28566710)).toBe(false);
    expect(winFinale({ reason: 0x16, cards: [28566710] })).toBe(null);
  });
  it("plays a mod's registered animation, even with no cards", () => {
    registerWinAnimation("origins", { id: "blight", play: () => {} });
    expect(
      winFinale({ reason: 0x10, cards: [MOD_A], animation: "blight" }),
    ).toEqual({
      animation: "blight",
      cards: [MOD_A],
    });
    expect(
      winFinale({ reason: 0x10, cards: [], animation: "blight" })?.animation,
    ).toBe("blight");
    expect(() =>
      registerWinAnimation("origins", { id: "pieces", play() {} }),
    ).toThrow();
    expect(() => registerWinAnimation("origins", { id: "x" })).toThrow();
  });
  it("reads the engine's line", () => {
    expect(
      parseWinSource("SHADOW_WIN\t0\t16\tblight\t201000001,201000002"),
    ).toEqual({
      player: 0,
      reason: 16,
      animation: "blight",
      cards: [MOD_A, MOD_B],
    });
    expect(parseWinSource("some script error")).toBe(null);
  });
});

describe("the duel engine names the cards that won", () => {
  const start = async (deck, rule) => {
    const { MobileDuel, M, R, I } =
      await import("../../android/web/src/engine/duel.js");
    const meta = json("android/web/public/content.json");
    const e = await new MobileDuel([...meta.cards, ...meta.tokenCards]).init([
      json("android/web/public/engine-data.json"),
      json("android/web/public/scripts.json"),
    ]);
    let s = e.start(
      deck,
      Array(40).fill(84257639),
      8000,
      8000,
      5,
      7,
      [],
      [],
      rule,
    );
    for (let i = 0; i < 50 && !s.finished; i++) {
      const m = e.pending;
      if (!m) break;
      s = e.respond(
        m.player === 0 && m.type === M.SELECT_IDLECMD
          ? { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null }
          : e.auto(),
      );
    }
    return s;
  };
  // At the start of Main Phase 1, a rule confirms a group and wins, as Exodia's script does.
  const winRule = (body) =>
    `do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE_START+PHASE_MAIN1) e:SetCountLimit(1) e:SetOperation(function() ${body} end) Duel.RegisterEffect(e,0) end`;
  it("keeps the cards one of them names (Exodia's head and pieces), not the whole group", async () => {
    const deck = EXODIA.flatMap((c) => Array(8).fill(c));
    const s = await start(
      deck,
      winRule(
        "local g=Duel.GetFieldGroup(0,LOCATION_DECK+LOCATION_HAND,0) Duel.ConfirmCards(1,g) Duel.Win(0,WIN_REASON_EXODIA)",
      ),
    );
    expect(s.finished?.reason).toBe(0x10);
    expect([...s.finished.cards].sort()).toEqual([...EXODIA].sort());
    expect(winFinale(s.finished)).toBe(null); // the real Exodia keeps its own finale
  });
  it("takes the animation and the cards a script passes to Duel.Win", async () => {
    const s = await start(
      Array(40).fill(84257639),
      winRule(
        'Duel.Win(0,WIN_REASON_EXODIA,"my-win",Duel.GetFieldGroup(0,LOCATION_HAND,0))',
      ),
    );
    expect(s.finished).toMatchObject({
      player: 0,
      reason: 0x10,
      animation: "my-win",
    });
    expect(s.finished.cards.length).toBeGreaterThanOrEqual(5);
    expect(new Set(s.finished.cards)).toEqual(new Set([84257639]));
  });
});

describe("mod duelists' card sleeves", () => {
  const content = {
    playable: [0, 1, 2, 3],
    characters: [
      { name: "Yugi Muto", sprite: "characters/yugi.png" },
      {
        name: "Aria",
        mod_key: "aria",
        sprite: "characters/aria.png",
        cards: ["Mod Card"],
      },
      {
        name: "Morrigan",
        mod_key: "morrigan",
        sprite: "characters/m.png",
        sleeve: "sleeves/m.jpg",
      },
      { name: "Leliana", mod_key: "leliana", sprite: "characters/l.png" },
    ],
    cards: [{ id: MOD_A, name: "Mod Card" }],
  };
  it("uses the duelist's own sleeve picture", () => {
    expect(sleeveImage(content, 2)).toBe("assets/sleeves/m.jpg");
    expect(sleeveImage(content, 0)).toBe("assets/sleeves/yugi-muto.jpg");
  });
  it("draws one for the mod duelists without a sleeve file", () => {
    const jobs = modSleeveJobs(
      content,
      (p) => p === "assets/sleeves/leliana.jpg",
    );
    expect(jobs).toEqual([
      {
        slug: "aria",
        sprite: "assets/characters/aria.png",
        art: `assets/cards/${MOD_A}.jpg`,
      },
    ]);
    setMadeSleeve("aria", "blob:aria");
    expect(sleeveImage(content, 1)).toBe("blob:aria");
  });
});

describe("Pixel Art look, Graveyard pile", () => {
  it("frames the pile's face-up top card like the field's cards", () => {
    const src = fs.readFileSync(
      path.join(ROOT, "android/web/mobile.js"),
      "utf8",
    );
    const pile = src.slice(
      src.indexOf("function pile(player, kind, col, row)"),
    );
    expect(pile.slice(0, 2500)).toMatch(
      /data-frame="\$\{cardFrame\(shown\)\}"/,
    );
  });
});
