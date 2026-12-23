// Dec 23 backlog (user): mods give any monster the full-screen legendary summon (summons.json).
import { describe, expect, it } from "vitest";
import { summonConfig, summonTheme, SUMMON_COLOR } from "../../android/web/src/mods/mod-cosmetics.js";
import * as maker from "../../mod-maker/lib/mod-cosmetics.js";
import { looksOnly, describeMod } from "../../android/web/src/mods/mod-format.js";

const enc = (j) => new TextEncoder().encode(JSON.stringify(j));
const mod = (json) => ({ manifest: { name: "Test" }, files: new Map([["summons.json", enc(json)]]) });
const names = { 70781052: "Summoned Skull", 1: "Other" };
const nameOf = (c) => names[c];

describe("summons.json", () => {
  it("reads monsters by passcode or name, with a colour and hearts", () => {
    const problems = [];
    const map = summonConfig([mod({ monsters: { "Summoned Skull": { color: "#c35cff" }, 1: { hearts: true }, 2: { color: "red" } } })], problems);
    expect(summonTheme(map, 70781052, nameOf)).toEqual({ name: "Summoned Skull", color: "#c35cff" });
    expect(summonTheme(map, 1, nameOf)).toEqual({ name: "Other", color: SUMMON_COLOR, hearts: true });
    expect(summonTheme(map, 3, nameOf)).toBe(null);
    expect(map["2"].color).toBe(SUMMON_COLOR);
    expect(problems.length).toBe(1);
    expect(maker.summonConfig([mod({ monsters: { 1: {} } })])).toEqual({ 1: { color: SUMMON_COLOR } });
  });
  it("is a looks-only file and is counted in the mod summary", () => {
    const files = new Map([["mod.json", enc({})], ["summons.json", enc({ monsters: { a: {}, b: {} } })]]);
    expect(looksOnly(files, {})).toBe(true);
    expect(JSON.stringify(describeMod(files))).toContain("2 summon animations");
  });
});
