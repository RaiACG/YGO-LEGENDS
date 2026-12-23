// Spectate without taking a seat (user, 2026-12-23): each open room in the shared room list (Tag, Draft Duels, Ultimate
// Collector) gets a Spectate chip beside its join button, and the Join screens get a Spectate button for a typed code.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

globalThis.localStorage ??= {
  getItem: () => null,
  setItem() {},
  removeItem() {},
};
const { RoomBrowser } = await import(
  "../../android/web/src/multiplayer/room-list.js"
);

const list = (rooms, attr = "data-collector") => {
  const b = new RoomBrowser();
  b.update(rooms);
  return b.markup({ characters: {} }, attr);
};
const items = (html) => html.match(/<li[\s\S]*?<\/li>/g) || [];

describe("room list Spectate chip", () => {
  it("an open room joins from its card and spectates from the chip, a sibling of the join button", () => {
    const [li] = items(list([{ code: "ABCDE", name: "Kaiba" }]));
    expect(li).toMatch(/<button data-collector="join-listed" data-code="ABCDE">/);
    expect(li).toMatch(
      /<\/button><button class="room-spectate" data-collector="watch-listed" data-code="ABCDE" aria-label="Spectate Kaiba">Spectate<\/button><\/li>/,
    );
  });
  it("a full or running room keeps its single Watch button and gets no chip", () => {
    const [li] = items(list([{ code: "FGHJK", name: "Yugi", watch: true }]));
    expect(li).toContain('data-collector="watch-listed"');
    expect(li).not.toContain("room-spectate");
    expect(li).not.toContain("join-listed");
  });
  it("Tag Duels lists use their own attribute", () => {
    const [li] = items(list([{ code: "ABCDE", name: "Joey" }], "data-tag"));
    expect(li).toContain('class="room-spectate" data-tag="watch-listed"');
  });
  it("the room name in the chip label is escaped", () => {
    const [li] = items(list([{ code: "ABCDE", name: '<b>"x"</b>' }]));
    expect(li).not.toContain("<b>");
  });
});

describe("Join screens offer Spectate for a typed code", () => {
  const src = (f) =>
    readFileSync(new URL(`../../android/web/src/${f}`, import.meta.url), "utf8");
  it("Draft Duels and Ultimate Collector (collector-ui.js)", () => {
    const s = src("collector/collector-ui.js");
    expect(s).toContain('button("Spectate", "watch-room")');
    expect(s).toMatch(/action === "watch-room"[\s\S]{0,300}this\.spectate\(\{ code \}, false\)/);
  });
  it("Tag Duels (tag-ui.js)", () => {
    const s = src("multiplayer/tag-ui.js");
    expect(s).toContain('button("Spectate", "watch-room"');
    expect(s).toMatch(/action === "watch-room"[\s\S]{0,400}onSpectate\(\{ kind: "tag", code, endpoint \}\)/);
  });
});
