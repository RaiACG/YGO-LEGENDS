// Dec 23 backlog (Kenny, Discord Dec 22): the Relic Picker window folds out the run's relics beside View deck.
import { describe, expect, it, vi } from "vitest";
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document ??= { addEventListener() {}, querySelector: () => null, documentElement: { classList: { toggle() {} } } };
globalThis.window ??= globalThis;
globalThis.addEventListener ??= () => {};
vi.mock("../../android/web/src/packs/experience-ui.js", () => ({
  safe: (v) => String(v).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`),
}));
const { relicPeekMarkup, relicPeekList } = await import("../../android/web/src/relics/choice-relics-ui.js");

const content = {
  artifacts: { lucky: ["Lucky <Coin>", 20, "Flip a coin."], dice: ["Weighted Dice", 30, "Roll high."] },
  artifactInfo: { lucky: { art: "lucky_art" }, dice: {} },
};

describe("Relic Picker relics fold-out", () => {
  it("counts the run's known relics and draws nothing when there are none", () => {
    expect(relicPeekMarkup(content, { artifacts: ["lucky", "dice", "gone"] })).toContain("Relics <small>2</small>");
    expect(relicPeekMarkup(content, { artifacts: [] })).toBe("");
    expect(relicPeekMarkup(content, null)).toBe("");
  });
  it("lists names, art and text, escaped, with no buttons", () => {
    const html = relicPeekList(content, { artifacts: ["lucky", "dice"] }, (a) => `img/${a}.png`);
    expect(html).toContain("Lucky &#60;Coin&#62;");
    expect(html).toContain('src="img/lucky_art.png"');
    expect(html).toContain("Roll high.");
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).not.toContain("<button");
  });
});
