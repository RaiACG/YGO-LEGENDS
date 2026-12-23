// User, Dec 23 (option C of the five looks): the duel's relic rail shows a VS divider between the opponent's relics and
// curses and your relics, only when both sides have something; red on their side, pastel blue on yours, no yellow.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

describe("relic rail VS divider", () => {
  it("the rail puts theirs, the divider, then yours, and the divider needs both sides", () => {
    const js = read("android/web/mobile.js");
    expect(js).toContain(
      '<div class="portrait-relics">${duelRelicRail()}</div>',
    );
    const body = js.match(/function duelRelicRail\(\) \{([\s\S]*?)\n\}/)[1];
    expect(body).toMatch(/theirs && ownedRelics\(\)\.length/);
    expect(body).toMatch(/return theirs \+ divider \+ yours/);
  });
  it("is styled in both orientations with red and pastel blue lines", () => {
    const css = read("android/web/mobile.css");
    expect(css).toMatch(
      /\.relic-rail-vs \{[^}]*border-top: 2px solid #e0484a;[^}]*border-bottom: 2px solid #bcdff6;/,
    );
    expect(css).toMatch(
      /\.relic-rail-vs \{[^}]*order: 1;[^}]*border-right: 2px solid #e0484a;[^}]*border-left: 2px solid #bcdff6;/,
    );
  });
});
