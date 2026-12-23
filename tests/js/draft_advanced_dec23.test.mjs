// Draft Duels, 2026-12-23 (user): spectators see the draft (spectate-ui.js applyPick / draftMarkup), and the Host window's
// folding Tournament rules and Advanced settings sections (draft-ui.js hostMarkup). The Worker side is in
// multiplayer/cloudflare/draft-advanced.test.mjs.
import { describe, expect, it } from "vitest";

// The client modules touch the page when they load: a bare stand-in is enough to read their markup.
const el = () => ({
  style: {},
  classList: { add() {}, remove() {}, toggle() {} },
  setAttribute() {},
  append() {},
  remove() {},
  addEventListener() {},
  querySelector: () => null,
  querySelectorAll: () => [],
});
globalThis.document ??= {
  documentElement: el(),
  body: el(),
  head: el(),
  createElement: el,
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
  removeEventListener() {},
};
globalThis.window ??= globalThis;
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
globalThis.localStorage ??= {
  getItem: () => null,
  setItem() {},
  removeItem() {},
};
globalThis.Audio ??= class {
  play() {
    return Promise.resolve();
  }
  load() {}
  addEventListener() {}
};
const { SpectateUI } = await import("../../android/web/src/multiplayer/spectate-ui.js");
const { DraftUI } = await import("../../android/web/src/draft/draft-ui.js");

const content = {
  artifacts: { blade: ["Blade", 0, "+100 ATK"], sword: ["Sword", 0, "+200 ATK"], bone: ["Bone", 0, "x"] },
  artifactInfo: {},
  packs: [
    { id: "DRAFT-YUGI", name: "Yugi" },
    { id: "DRAFT-KAIBA", name: "Kaiba" },
    { id: "DRAFT-JOEY", name: "Joey" },
  ],
  characters: [{ name: "Yugi" }, { name: "Kaiba" }],
};
function spectator(room) {
  const ui = new SpectateUI({
    root: { innerHTML: "" },
    content,
    backend: async () => ({}),
    kind: "draft",
    code: room.code,
  });
  ui.room = structuredClone(room);
  ui.refreshed = 0;
  ui.refresh = () => ui.refreshed++;
  ui.render = () => {};
  return ui;
}
const ROOM = {
  code: "ABCDE",
  phase: "picking",
  game: 1,
  round: 1,
  loop: true,
  players: [
    { name: "Ann", character: 0 },
    { name: "Bob", character: 1 },
  ],
  offer: { relics: ["blade", "sword", "bone"], packs: ["DRAFT-YUGI", "DRAFT-KAIBA", "DRAFT-JOEY"] },
  pickOrder: [1, 0],
  picks: [null, null],
};

describe("spectators see the draft", () => {
  it("shows every relic and pack offered and whose turn it is", () => {
    const ui = spectator(ROOM),
      html = ui.draftMarkup(ui.room);
    expect(html).toContain("Draft 1");
    for (const name of ["Blade", "Sword", "Bone", "Yugi", "Kaiba", "Joey"]) expect(html).toContain(name);
    expect(html).toContain("Bob is picking…");
    expect(html).not.toContain("’s pick");
  });
  it("adds a pick event to the screen without asking for the room again", () => {
    const ui = spectator(ROOM);
    ui.matchMessage({ t: "room", phase: "picking", game: 1, pick: { round: 1, seat: 1, relic: 2, pack: 0 } });
    expect(ui.refreshed).toBe(0);
    expect(ui.room.picks[1]).toEqual({ relic: 2, pack: 0 });
    const html = ui.draftMarkup(ui.room);
    expect(html).toContain("Bob’s pick");
    expect(html).toContain("Ann is picking…");
    ui.matchMessage({ t: "room", phase: "picking", game: 1, pick: { round: 1, seat: 0, relic: 0, pack: 1, auto: true } });
    expect(ui.draftMarkup(ui.room)).toContain("Ann’s pick · Timer");
  });
  it("refreshes once for a pick it cannot place, a nudge without one, or a new phase", () => {
    const ui = spectator(ROOM);
    ui.matchMessage({ t: "room", phase: "picking", game: 1, pick: { round: 2, seat: 1, pack: 0 } });
    ui.matchMessage({ t: "room", phase: "picking", game: 1, pick: { round: 1, seat: 5, pack: 0 } });
    ui.matchMessage({ t: "room", phase: "picking", game: 1 });
    ui.matchMessage({ t: "room", phase: "drafting", game: 1 });
    expect(ui.refreshed).toBe(4);
    expect(ui.room.picks).toEqual([null, null]);
  });
  it("keeps this draft's picks while the players build decks, and shows nothing in a duel or the first draft", () => {
    const ui = spectator({ ...ROOM, phase: "drafting", picks: [{ relic: 0, pack: 1 }, { relic: 1, pack: 0 }] });
    const html = ui.draftMarkup(ui.room);
    expect(html).toContain("Picks of this draft");
    expect(html).toContain("Ann’s pick");
    expect(ui.draftMarkup({ ...ui.room, phase: "duel" })).toBe("");
    expect(ui.draftMarkup({ ...ui.room, round: 0 })).toBe("");
  });
  it("a packs-only Draft Screen (relic rounds over) shows packs alone", () => {
    const ui = spectator({ ...ROOM, offer: { relics: [], packs: ROOM.offer.packs } });
    const html = ui.draftMarkup(ui.room);
    expect(html).not.toContain(">Relics<");
    expect(html).toContain("Character packs");
  });
});

describe("Host window", () => {
  const QUICK = {
    size: 2,
    relics: true,
    starters: false,
    deckTime: 0,
    turnLimit: 0,
    allowance: 300000,
    timeoutDuel: false,
    wins: 3,
    relicOffer: 0,
    packOffer: 0,
    boosters: 3,
    pickTime: 0,
    lp: 8000,
    noFusions: false,
    relicRounds: 0,
  };
  const markup = (settings = {}, hostOpen = {}) =>
    DraftUI.prototype.hostMarkup.call({
      hostSettings: { ...QUICK, ...settings },
      hostOpen,
      content: { playable: [0] },
      selectedCharacter: 0,
      starterIcon: () => "",
      starterKey: () => null,
      variantFor: () => 0,
    });
  it("both sections start folded, with their headers", () => {
    const html = markup();
    expect(html.match(/data-collector="host-fold"/g)).toHaveLength(2);
    expect(html).toContain("Tournament rules");
    expect(html).toContain("Advanced settings");
    expect(html).not.toContain("Deck building time");
    expect(html).not.toContain("Wins to take the match");
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(2);
  });
  it("an open section shows its rows; Quick Match's values are pressed", () => {
    const html = markup({}, { advanced: true, tournament: true });
    for (const label of [
      "Deck building time",
      "Wins to take the match",
      "Relics on each Draft Screen",
      "Packs on each Draft Screen",
      "Boosters per pack",
      "Pick timer",
      "Starting LP",
      "Draft Screens with relics",
      "Relic fusions",
    ])
      expect(html).toContain(label);
    expect(html).toMatch(/data-key="wins" data-value='3' aria-pressed="true"/);
    expect(html).toMatch(/data-key="lp" data-value='8000' aria-pressed="true"/);
    expect(html).toMatch(/data-key="relicOffer" data-value='0' aria-pressed="true"[^>]*>3</);
  });
  it("a folded section says how many of its settings differ; 2v2 offers start at 5", () => {
    expect(markup({ wins: 2, lp: 4000 })).toContain("2 changed");
    expect(markup({ pickTime: 30000 })).toContain("1 changed");
    const twoVsTwo = markup({ size: 4 }, { advanced: true });
    expect(twoVsTwo).toMatch(/data-key="relicOffer" data-value='0' aria-pressed="true"[^>]*>5</);
    expect(twoVsTwo).toContain("data-key=\"packOffer\" data-value='8'");
  });
  it("relics off disables the rows that need relics", () => {
    const html = markup({ relics: false }, { advanced: true });
    expect(html).toMatch(/data-key="noFusions"[^>]*disabled/);
    expect(html).toMatch(/data-key="relicRounds"[^>]*disabled/);
    expect(html).not.toMatch(/data-key="boosters"[^>]*disabled/);
  });
});
