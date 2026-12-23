// Dec 23 backlog: Settings > Effects > Shiny Cards (Discord, dev: "I can add a toggle to effect settings").
// Off, no card gets the foil and the after-duel shiny window stays shut; the card still turns shiny in the profile.
import { describe, expect, it } from "vitest";
import {
  VISUAL_EFFECTS,
  applyEffectOptions,
  setForcedEffectsOff,
} from "../../android/web/src/ui/effect-options.js";
import {
  SHINY_FOIL,
  setShinySources,
  shinyFoil,
  showShinyPopup,
} from "../../android/web/src/cosmetics/shiny-cards.js";

globalThis.requestAnimationFrame ??= () => 0;
// paint() toggles classes on <html>; a stand-in is enough here.
globalThis.document ??= {
  documentElement: { classList: { toggle() {} } },
  querySelectorAll: () => [],
};

describe("Shiny Cards effect switch", () => {
  it("is listed in Settings > Effects", () => {
    expect(VISUAL_EFFECTS.some(([key]) => key === "shiny")).toBe(true);
  });
  it("draws the foil only while the switch is on", () => {
    setShinySources(() => ({ shiny_cards: [89631139] }), () => null, () => null);
    applyEffectOptions([]);
    expect(shinyFoil(89631139)).toBe(SHINY_FOIL);
    applyEffectOptions(["shiny"]);
    expect(shinyFoil(89631139)).toBe("");
    applyEffectOptions([]);
    setForcedEffectsOff(["shiny"]);
    expect(shinyFoil(89631139)).toBe("");
    setForcedEffectsOff([]);
  });
  it("keeps the after-duel window shut while off", () => {
    applyEffectOptions(["shiny"]);
    expect(showShinyPopup({ code: 89631139, name: "Blue-Eyes" })).toBe(null);
    applyEffectOptions([]);
  });
});
