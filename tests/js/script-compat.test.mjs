// Every name the card scripts call must exist in the duel core: a misspelled or newer one stops its effect in the middle
// of a duel (android/web/src/engine/script-compat.js adds what is missing). Tokens need their data as well.
import fs from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { DuelHost } from "../../android/web/src/duel-link/duel-host.js";
import { MobileDuel } from "../../android/web/src/engine/duel.js";

const BLUE_EYES = 89631139;
const SATISFACTION_TOKEN = 101404154;
const DECK_SIZE = 40;
const NAMES_AT_ONCE = 100;
const LOAD_TIMEOUT = 60000;
// Hooks that a script sets for a moment and the base scripts ask for; they are empty at rest.
const HOOKS = new Set([
  "aux.RitualSummoningLevel",
  "Cost.SelfTribute2",
  "Fusion.CheckAdditional",
  "Fusion.SummonEffect",
  "Synchro.CheckAdditional",
]);

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const withoutComments = (script) =>
  script
    .replace(/--\[\[[\s\S]*?\]\]/g, "")
    .replace(/--.*$/gm, "")
    .replace(/"[^"\n]*"/g, '""');
let engine, cards, scripts;

beforeAll(async () => {
  const { cards: own, tokenCards } = json("content.json"),
    added = json("all-cards.json");
  cards = [...own, ...tokenCards, ...added.cards, ...added.tokens];
  const known = new Set(cards.map((card) => `c${card.id}.lua`)),
    all = json("scripts.json");
  scripts = Object.entries(all.scripts ?? all)
    .filter(([name]) => known.has(name))
    .map(([name, text]) => [name, withoutComments(text)]);
  engine = await new MobileDuel(cards).init([
    json("engine-data.json"),
    json("scripts.json"),
  ]);
  const deck = { main: Array(DECK_SIZE).fill(BLUE_EYES), extra: [] };
  new DuelHost(engine, () => {}).start(deck, deck, 1);
}, LOAD_TIMEOUT);

function said(script) {
  engine.probe = [];
  engine.core.loadScript(engine.h, "question.lua", script);
  const answers = engine.probe;
  engine.probe = null;
  return answers;
}

// The names the core does not have; `there` writes the Lua condition for one.
function missing(names, there) {
  const absent = [];
  for (let i = 0; i < names.length; i += NAMES_AT_ONCE)
    absent.push(
      ...said(
        names
          .slice(i, i + NAMES_AT_ONCE)
          .map(
            (name) =>
              `if not (${there(name)}) then Debug.Message("${name}") end`,
          )
          .join("\n"),
      ),
    );
  return absent;
}

const used = (pattern) => [
  ...new Set(
    scripts.flatMap(([, text]) =>
      [...text.matchAll(pattern)].map((match) => match[1]),
    ),
  ),
];

test("card scripts call no function that the core lacks", () => {
  const functions = used(
    /\b((?:Duel|Card|Effect|Group|aux|Fusion|Synchro|Xyz|Link|Pendulum|Ritual|Cost|Chain)\.[A-Za-z_]\w*)/g,
  ).filter((name) => !HOOKS.has(name));
  expect(functions.length).toBeGreaterThan(500);
  expect(missing(functions, (name) => `${name}~=nil`)).toEqual([]);
  const methods = used(/:([A-Za-z_]\w*)\s*\(/g);
  expect(
    missing(
      methods,
      (name) =>
        `Card.${name} or Effect.${name} or Group.${name} or string.${name}`,
    ),
  ).toEqual([]);
});

test("every Token that a script makes by its own number has data", () => {
  const ids = new Set(cards.map((card) => card.id));
  const unknown = scripts.flatMap(([name, text]) =>
    [...text.matchAll(/CreateToken\([^,()]+,\s*id\+(\d+)\)/g)]
      .map((match) => Number(name.slice(1, -".lua".length)) + Number(match[1]))
      .filter((token) => !ids.has(token)),
  );
  expect(unknown).toEqual([]);
});

test("a Token's number alone tells whether it can be summoned", () => {
  expect(
    said(
      `Debug.Message(tostring(Duel.IsPlayerCanSpecialSummonMonster(0,${SATISFACTION_TOKEN})))`,
    ),
  ).toEqual(["true"]);
});
