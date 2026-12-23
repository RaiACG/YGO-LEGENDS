// Dec 23 backlog (Discord Dec 22, Dingosig; dev: "if an opponent is revealed you can check their deck list"):
// the route screen's View deck shows for revealed opponents and bosses, not only with Deck Spyglass.
import { describe, expect, it } from "vitest";

// encounter-reveal.js's imports touch the page when loaded; stand-ins are enough here.
globalThis.document ??= {
  documentElement: { classList: { toggle() {}, add() {}, remove() {} }, style: {} },
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => ({ style: {}, classList: { add() {} } }),
};
globalThis.window ??= globalThis;
globalThis.addEventListener ??= () => {};
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { canPeekDeck } = await import(
  "../../android/web/src/campaign/encounter-reveal.js"
);

describe("View deck on the route screen", () => {
  const run = { round: 1, artifacts: [], revealed_opponents: [5] };
  it("shows for a revealed opponent only", () => {
    expect(canPeekDeck(run, 5)).toBe(true);
    expect(canPeekDeck(run, 6)).toBe(false);
  });
  it("shows for every opponent with Deck Spyglass", () => {
    expect(canPeekDeck({ ...run, artifacts: ["deck_spyglass"] }, 6)).toBe(true);
  });
});
