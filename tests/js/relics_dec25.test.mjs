// The original relics of 2026-12-25 (game/relics/relics_dec25.py) in the real core: those you use by hand are offered in
// your Main Phase, the relic bar knows them, and they do what they say.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { MobileDuel, M, R, I, L } from "../../android/web/src/engine/duel.js";
import { optionRelic } from "../../android/web/src/duel-link/duel-relics.js";

const json = (name) =>
  JSON.parse(fs.readFileSync(`android/web/public/${name}`, "utf8"));
const START_LP = 8000;
const HAND = 5;
// Without a first turn's Battle Phase, Twin Dawn waits for your second turn.
const LAST_TURN = 3;
const GEMINI_ELF = 69140098;
const ECCLESIA = 60303688; // Dogmatika Ecclesia, the Virtuous
const PYTHON = `import sys,json
sys.path.insert(0,'game')
import game_path
game_path.install()
import passives,relics_dec25
base={'curses':[],'challenge_level':0,'character':0,'gold':170}
script=lambda k:passives.script(dict(base,artifacts=[k]),telemetry=False)
print(json.dumps([{k:script(k) for k in keys} for keys in (relics_dec25.BY_HAND,sys.argv[1].split(','))]))`;
const PASSIVE = [
  "collectors_pride",
  "dragons_hoard",
  "guardian_angel",
  "third_link",
  "grand_entrance",
  "crowd_pleaser",
  "dark",
];
const [scripts, passives] = JSON.parse(
  execFileSync(
    process.env.PYTHON || "python3",
    ["-B", "-c", PYTHON, PASSIVE.join(",")],
    {
      encoding: "utf8",
      maxBuffer: 1 << 26,
    },
  ),
);
const deck = Array(40).fill(GEMINI_ELF);
// What the Creed of the Dogmatika looks for. It lies under the cards drawn first.
const DECKS = {
  dogmatika_creed: [...Array(6).fill(ECCLESIA), ...deck.slice(6)],
};
let duel;

beforeAll(async () => {
  const content = json("content.json");
  const all = json("all-cards.json");
  duel = await new MobileDuel([
    ...content.cards,
    ...content.tokenCards,
    ...all.cards,
  ]).init([json("engine-data.json"), json("scripts.json")]);
}, 60000);

// What has to be true before some relics are offered.
const NEEDS = {
  heart_of_the_cards: "Duel.SetLP(0,4000)",
  stolen_soul: "Duel.SendtoGrave(Duel.GetDecktopGroup(1,1),REASON_RULE)",
};
// Lua that runs `code` once, at the first Draw Phase.
const first = (code) =>
  `do local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW) s:SetOperation(function(e) e:Reset() ${code} end) Duel.RegisterEffect(s,0) end`;

// Starts a duel with one relic, a monster on each side; returns the places of the relic's effect in the first Main Phase that offers it.
function offered(relic) {
  const place = (player) =>
    `Duel.MoveToField(Duel.CreateToken(${player},${GEMINI_ELF}),${player},${player},LOCATION_MZONE,POS_FACEUP_ATTACK,true)`;
  const setup = first(`${place(0)} ${place(1)} ${NEEDS[relic] || ""}`);
  const lua = `${setup}\n${scripts[relic]}`;
  const own = DECKS[relic] || deck;
  duel.start(own, deck, START_LP, START_LP, HAND, 7, [], [], lua);
  const yours = () =>
    duel.pending.type === M.SELECT_IDLECMD && duel.pending.player === 0;
  while (!(yours() && places(relic).length) && duel.turn <= LAST_TURN)
    duel.respond(duel.auto());
  return places(relic);
}
const places = (relic) =>
  duel.pending.activates.flatMap((entry, i) =>
    optionRelic(duel, duel.pending, "activates", entry) === relic ? [i] : [],
  );
// Uses the effect and answers until your Main Phase goes on.
function use(index) {
  duel.respond({
    type: R.SELECT_IDLECMD,
    action: I.SELECT_ACTIVATE,
    index,
  });
  while (duel.pending.type !== M.SELECT_IDLECMD) duel.respond(duel.auto());
}
const count = (player, location) =>
  duel.core.duelQueryCount(duel.h, player, location);

test.each(Object.keys(scripts))("%s is offered once", (relic) => {
  const [index, ...more] = offered(relic);
  expect(index).toBeGreaterThanOrEqual(0);
  expect(more).toEqual([]);
  use(index);
  expect(places(relic)).toEqual([]);
  expect(duel.errors).toEqual([]);
});

test("Fallen Star clears the opponent's field and stops your attacks", () => {
  use(offered("fallen_star")[0]);
  expect(count(0, L.MZONE)).toBe(1);
  expect(count(1, L.MZONE)).toBe(0);
});

test("Master's Exchange keeps the hand as large as it was", () => {
  const [index] = offered("masters_exchange");
  const before = count(0, L.HAND);
  use(index);
  expect(count(0, L.HAND)).toBe(before);
});

test("the Creed of the Dogmatika swaps a card for one of the archetype, which it strengthens", () => {
  const [index] = offered("dogmatika_creed");
  const before = count(0, L.HAND);
  use(index);
  expect(count(0, L.HAND)).toBe(before);
  const held = duel.query(0, L.HAND).filter((card) => card?.code === ECCLESIA);
  expect(held).not.toEqual([]);
  const { attack: printed } = json("all-cards.json").cards.find(
    (card) => card.id === ECCLESIA,
  ).data;
  const call = `Duel.SpecialSummon(Duel.CreateToken(0,${ECCLESIA}),0,0,0,false,false,POS_FACEUP_ATTACK)`;
  duel.start(
    deck,
    deck,
    START_LP,
    START_LP,
    HAND,
    7,
    [],
    [],
    `${first(call)}\n${scripts.dogmatika_creed}`,
  );
  while (duel.pending.type !== M.SELECT_IDLECMD) duel.respond(duel.auto());
  expect(attack()).toBe(printed + 400);
});

test("Wheel of Fate empties one side of the field", () => {
  use(offered("wheel_of_fate")[0]);
  expect([count(0, L.MZONE), count(1, L.MZONE)].sort()).toEqual([0, 1]);
});

test("Rod of Command and Stolen Soul bring a monster to your side", () => {
  for (const relic of ["rod_of_command", "stolen_soul"]) {
    use(offered(relic)[0]);
    expect(count(0, L.MZONE), relic).toBe(2);
  }
});

// Plays the setup with a relic that works on its own up to your first Main Phase.
function played(relic, setup) {
  duel.start(
    deck,
    deck,
    START_LP,
    START_LP,
    HAND,
    7,
    [],
    [],
    `${setup}\n${passives[relic]}`,
  );
  while (
    !(duel.pending.type === M.SELECT_IDLECMD && duel.pending.player === 0) &&
    duel.turn <= LAST_TURN
  )
    duel.respond(duel.auto());
  expect(duel.errors).toEqual([]);
}
const summon = `Duel.SpecialSummon(Duel.CreateToken(0,${GEMINI_ELF}),0,0,0,false,false,POS_FACEUP_ATTACK)`;
const attack = () => duel.query(0, L.MZONE).find((card) => card)?.attack;
const cardsHeld = () => count(0, L.HAND);

test("Collector's Pride and Dragon's Hoard count the run's relics and coins", () => {
  const { attack: printed } = json("content.json").cards.find(
    (card) => card.id === GEMINI_ELF,
  ).data;
  played("collectors_pride", first(summon));
  expect(attack()).toBe(printed + 50);
  played("dragons_hoard", first(summon));
  expect(attack()).toBe(printed + 300); // 170 coins: three times 50
});

test("Guardian Angel and Crowd Pleaser draw", () => {
  played("guardian_angel", first(""));
  const usual = cardsHeld();
  played("guardian_angel", first("Duel.SetLP(0,3000)"));
  expect(cardsHeld()).toBe(usual + 2);
  played("crowd_pleaser", first(`${summon} ${summon}`));
  expect(cardsHeld()).toBe(usual);
  played("crowd_pleaser", first(`${summon} ${summon} ${summon}`));
  expect(cardsHeld()).toBe(usual + 1);
});

test("The Third Link draws after a Chain of three", () => {
  const event = "e,0,0,0"; // reason effect, reason, reason player, player
  const raise = (links) =>
    first(
      `Duel.RaiseEvent(Group.CreateGroup(),EVENT_CHAINING,${event},${links}) Duel.RaiseEvent(Group.CreateGroup(),EVENT_CHAIN_END,${event},0)`,
    );
  played("third_link", raise(2));
  const usual = cardsHeld();
  played("third_link", raise(3));
  expect(cardsHeld()).toBe(usual + 1);
});

test("the Dark Orb's ability draws once a turn for a DARK monster lost", () => {
  const SUMMONED_SKULL = 70781052;
  const lose = `local c=Duel.CreateToken(0,${SUMMONED_SKULL}) Duel.SpecialSummon(c,0,0,0,false,false,POS_FACEUP_ATTACK) Duel.Destroy(c,REASON_EFFECT)`;
  played("dark", first(""));
  const usual = cardsHeld();
  played("dark", first(`do ${lose} end do ${lose} end`));
  expect(cardsHeld()).toBe(usual + 1);
});
