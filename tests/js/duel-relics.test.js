// The relics of a run's duel for the Godot screen (android/web/src/duel-link/duel-relics.js).
import { expect, test } from "vitest";
import { L, M } from "../../android/web/src/engine/duel.js";
import {
  actingRelic,
  duelRelics,
  optionRelic,
} from "../../android/web/src/duel-link/duel-relics.js";

const DRAGON = 1;
const engine = {
  aiModifiers: {
    relicFeedback: ["ankh", "dragon_lords_decree"],
    activeRelics: [["dragon_lords_decree"], []],
  },
  cards: new Map([[DRAGON, { race: "Dragon", level: 8, type: "", desc: "" }]]),
};
const summon = { code: DRAGON, controller: 0, location: L.HAND };

test("both sides' relics are read from the duel's rules, each once", () => {
  const rules = { activeRelics: [["ankh", "ankh", "blade"], ["halo"]] };
  expect(duelRelics(`-- x\n-- SHADOW_RUN_AI ${JSON.stringify(rules)}`)).toEqual(
    [["ankh", "blade"], ["halo"]],
  );
  expect(duelRelics(undefined)).toEqual([[], []]);
});

test("a hint names the relic that acted", () => {
  expect(actingRelic(engine, { hint_type: 2, hint: 1800000001n })).toBe(
    "dragon_lords_decree",
  );
  expect(actingRelic(engine, { hint_type: 3, hint: 1800000001n })).toBe(
    undefined,
  );
});

test("an option knows the relic that gives it", () => {
  const prompt = { type: M.SELECT_IDLECMD, player: 0, activates: [] };
  expect(optionRelic(engine, prompt, "special_summons", summon)).toBe(
    "dragon_lords_decree",
  );
  expect(optionRelic(engine, prompt, "summons", summon)).toBe(undefined);
});
