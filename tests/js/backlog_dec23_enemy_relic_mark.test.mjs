// Dec 23 backlog (Discord Dec 22, 电狗: "give opponent relics a red aura"; dev: "I'm planning to do something a bit
// like that"): the opponent's relics in the duel strip carry a red ring and glow, no yellow, no animation.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

describe("opponent relic mark", () => {
  it("styles every opponent relic button in the compiled stylesheet", () => {
    const css = read("android/web/mobile.css");
    const rule = css.match(/\.active-curse-strip \[data-enemy-relic\] \{([^}]*)\}/);
    expect(rule).not.toBe(null);
    expect(rule[1]).toMatch(/box-shadow/);
    expect(rule[1]).not.toMatch(/animation/);
  });
  it("the duel strip marks opponent relics with data-enemy-relic", () => {
    expect(read("android/web/mobile.js")).toMatch(
      /function duelCurseMarkup\(\)[\s\S]{0,900}data-enemy-relic="\$\{enemy\}"/,
    );
  });
});
