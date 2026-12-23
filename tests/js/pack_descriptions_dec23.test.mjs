// Dec 23 (user): the pack window shows a short description, "Archetypes: N × name" and "Types and attributes: N [icon]".
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document ??= { addEventListener() {}, querySelector: () => null, documentElement: { classList: { toggle() {} } } };
globalThis.window ??= globalThis;
globalThis.addEventListener ??= () => {};
const { packTermCounts, packTermMatcher } = await import("../../android/web/src/packs/pack-summary.js");
const { packDetailsHtml } = await import("../../android/web/src/cards/card-links.js");
const { PACK_DESCRIPTIONS, packDescription } = await import("../../android/web/src/packs/pack-descriptions.js");
const { packSummary } = await import("../../android/web/src/packs/experience-ui.js");

const read = (p) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), "utf8"));
const monster = (id, name, race, attribute, desc = "") => ({ id, name, race, attribute, desc, data: { type: 0x21 } });
const spell = (id, name, desc) => ({ id, name, desc, data: { type: 0x2 } });
const content = {
  archetypes: [],
  cards: [
    monster(1, "Toon Mermaid", "Aqua", "WATER"),
    monster(2, "Toon Alligator", "Reptile", "WATER"),
    monster(3, "Axe Raider", "Warrior", "EARTH"),
    spell(4, "Toon World", "Toon cards."),
    spell(5, "Legendary Sword", "Equip only to a Warrior monster."),
  ],
  packs: [
    { id: "EN-LOB", common: [1, 2, 3], rare: [4, 5] },
    { id: "MOD-PACK", common: [3], rare: [] },
  ],
};

describe("pack window counts", () => {
  it("counts each archetype, Type and Attribute like the filter links do", () => {
    const c = packTermCounts(content, "EN-LOB");
    const pack = content.cards;
    for (const [name, n] of c.series) expect(n).toBe(pack.filter(packTermMatcher(content, "series", name)).length);
    for (const [race, n] of c.races) expect(n).toBe(pack.filter(packTermMatcher(content, "race", race)).length);
    for (const [attr, n] of c.attributes) expect(n).toBe(pack.filter(packTermMatcher(content, "attribute", attr)).length);
    expect(c.series).toContainEqual(["Toon", 3]);
    expect(c.races).toContainEqual(["Warrior", 2]); // Axe Raider + Legendary Sword (Warrior support)
    expect(c.attributes[0]).toEqual(["WATER", 2]);
  });
  it("shows the description in bold where marked, then the two count lines", () => {
    const html = packDetailsHtml(packTermCounts(content, "EN-LOB"), "The **first** set.");
    expect(html).toContain('<span class="pack-description">The <b>first</b> set.</span>');
    expect(html).toContain('3 × <a href="#" role="button" class="card-link pack-term" data-pack-term="series" data-value="Toon"');
    expect(html).toContain('data-pack-term="attribute" data-value="WATER"');
  });
  it("a pack with no description (mod pack) shows only the counts; a mod's own description is used", () => {
    expect(packDescription({ id: "MOD-PACK" })).toBe("");
    expect(packDescription({ id: "MOD-PACK", description: " Mod text " })).toBe("Mod text");
    const html = packDetailsHtml(packTermCounts(content, "MOD-PACK"), "");
    expect(html).not.toContain("pack-description");
    expect(html).toContain("pack-count-icons");
  });
  it("plain-text summary drops the bold markers", () => {
    expect(packSummary(content, "EN-LOB")).toMatch(/^The \S+ English set/);
    expect(packSummary(content, "EN-LOB")).not.toContain("**");
  });
});

describe("pack descriptions data", () => {
  const packs = read("assets/data/packs.json");
  it("every game pack has a description", () => {
    for (const p of packs) expect(packDescription(p), p.id).not.toBe("");
  });
  it("every description and the new label are translated in all 12 languages, bold markers kept", () => {
    for (const lang of ["de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id"]) {
      const ui = read(`assets/data/i18n/ui/${lang}.json`);
      for (const en of [...Object.values(PACK_DESCRIPTIONS), "Types and attributes:"]) {
        expect(ui[en], `${lang}: ${en.slice(0, 40)}`).toBeTruthy();
        expect(ui[en].split("**").length, `${lang}: ${en.slice(0, 40)}`).toBe(en.split("**").length);
      }
    }
  });
});
