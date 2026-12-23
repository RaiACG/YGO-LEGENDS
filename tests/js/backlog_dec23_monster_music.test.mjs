// Dec 23 backlog (Discord Dec 20, Daa Loo Maa; user Dec 21: "keep this in the backlog for next update"): a mod's
// music.json "monsters" plays a track while that monster is face-up on the field.
import { describe, expect, it } from "vitest";
import { musicConfig, monsterTrack } from "../../android/web/src/mods/mod-cosmetics.js";

const mod = (data) => ({
  id: "m",
  manifest: { name: "Music mod" },
  files: new Map([
    ["music.json", new TextEncoder().encode(JSON.stringify(data))],
    ["assets/music/storm.mp3", new Uint8Array(1)],
  ]),
});

describe("mod music per monster", () => {
  it("music.json keeps a monsters map of passcode or name to track", () => {
    const problems = [];
    const out = musicConfig(
      [mod({ tracks: [{ id: "storm" }], monsters: { 89631139: "storm", "Dark Magician": "storm", x: "Bad Id!" } })],
      problems,
    );
    expect(out.monsters).toEqual({ 89631139: "storm", "Dark Magician": "storm" });
  });
  it("picks a face-up monster's track and keeps the one playing", () => {
    const map = { 89631139: "white", "Dark Magician": "magic" },
      name = (code) => ({ 46986414: "Dark Magician" })[code] || "",
      field = (a, b) => [{ monsters: a }, { monsters: b }];
    // face-down (position 8) does not count
    expect(monsterTrack(map, field([{ code: 89631139, position: 8 }], []), name)).toBe(null);
    expect(monsterTrack(map, field([], [{ code: 46986414, position: 1 }]), name)).toBe("magic");
    const both = field([{ code: 89631139, position: 4 }], [{ code: 46986414, position: 1 }]);
    expect(monsterTrack(map, both, name)).toBe("white");
    expect(monsterTrack(map, both, name, "magic")).toBe("magic");
    expect(monsterTrack(map, field([], []), name, "magic")).toBe(null);
  });
});
