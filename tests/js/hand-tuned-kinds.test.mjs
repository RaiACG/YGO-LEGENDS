import fs from "node:fs";
import { expect, test } from "vitest";
import {
  deckStats,
  handTunedKinds,
} from "../../android/web/src/relics/feedback-ui.js";

const source = fs.readFileSync(
  new URL("../../android/web/src/relics/feedback-ui.js", import.meta.url),
  "utf8",
);

// deckStats keeps its own numbers for the relic kinds its chain names (k === "..."). A kind missing from the list would be
// counted from its Lua instead, which cannot know amounts only the Duel can tell.
test("handTunedKinds names exactly the kinds deckStats' chain compares", () => {
  const start = source.indexOf("export function deckStats(");
  const chain = source.slice(start, source.indexOf("\n}", start));
  const compared = [...chain.matchAll(/\b(?:k|key|effect) === "(\w+)"/g)].map((m) => m[1]);
  expect([...handTunedKinds()].sort()).toEqual([...new Set(compared)].sort());
});

test("a relic only the chain can count keeps its number in the deck editor", () => {
  const card = {
    id: 1,
    atk: 1300,
    defense: 0,
    level: 4,
    race: "Machine",
    attribute: "EARTH",
    data: { type: 33, setcodes: [0x51] },
  };
  const info = {
    gadget_gadget: {
      effect: "fused_gadget_gadget",
      amount: 0,
      filter: "",
      stats: [
        { stat: "atk", op: "add", side: "own", value: 500, varies: true },
      ],
    },
  };
  const run = {
    challenge_level: 0,
    artifacts: ["gadget_gadget"],
    card_mods: {},
  };
  expect(deckStats(card, run, 0, info)).toEqual([1800, 0]);
});
