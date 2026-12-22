import test from "node:test";
import assert from "node:assert/strict";
import { DraftRegistry, shinyOf } from "./collector.mjs";
import cards from "./collector-cards.json" with { type: "json" };
// Shiny cards (2026-12-19): each player's shiny passcodes ride their collector record and show in the room's players,
// so the opponent's client draws the foil on them (android/web/shiny-cards.js).
test("shiny cards: kept on the record, shown to the opponent, cleared by an empty list, cleaned when malformed", async () => {
  const values = new Map(),
    storage = {
      list: async () => values,
      put: async (k, v) => values.set(k, v),
      delete: async (k) => values.delete(k),
      setAlarm: async () => {},
    };
  storage.transaction = (fn) => fn(storage);
  let ready;
  const registry = new DraftRegistry({
    storage,
    blockConcurrencyWhile: (fn) => (ready = fn()),
  });
  await ready;
  const deck = {
    main: cards
      .filter((c) => c.data.type === 17)
      .slice(0, 40)
      .map((c) => c.id),
    side: [],
    extra: [],
  };
  for (let i = 0; i < 2; i++)
    registry.data.players["p" + i] = {
      id: "p" + i,
      token: "t" + i,
      name: "Player",
      character: i,
      pool: deck.main,
      deck: structuredClone(deck),
      wins: 0,
      status: "alive",
      history: [],
      room: null,
    };
  const call = async (i, op, body = {}) => {
    const r = await registry.fetch(
      new Request("https://test/draft/" + op, {
        method: "POST",
        body: JSON.stringify({ id: "p" + i, token: "t" + i, ...body }),
      }),
    );
    const data = await r.json();
    assert.equal(r.status, 200, JSON.stringify(data));
    return data;
  };
  const hosted = await call(0, "host", {
    shiny: [89631139, 89631139, "x", -4, 46986414],
  });
  const joined = await call(1, "join", { code: hosted.room.code });
  assert.deepEqual(registry.data.players.p0.shiny, [89631139, 46986414]);
  assert.equal("shiny" in registry.data.players.p1, false);
  assert.deepEqual(joined.room.players[0].shiny, [89631139, 46986414]);
  assert.equal("shiny" in joined.room.players[1], false);
  await call(0, "poll", { shiny: [] });
  assert.equal("shiny" in registry.data.players.p0, false);
  assert.equal(
    shinyOf(Array.from({ length: 500 }, (_, i) => i + 1)).length,
    300,
  );
  assert.deepEqual(shinyOf("89631139"), []);
});
