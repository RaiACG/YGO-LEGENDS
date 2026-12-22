// Relic fusion in Draft Duels (2026-12-19): a player who drafts every piece of a set gets its fused relic, as in solo
// runs (relic_fusions.fuse). The Worker does it at the Draft Screen pick (draft-pool.mjs fuseDraftRelics), only for rooms
// on a version newer than the set's after. android/test_draft_fusion_parity_dec19.mjs compares it with the Python rule.
import test from "node:test";
import assert from "node:assert/strict";
import { DraftRegistry } from "./collector.mjs";
import { fuseDraftRelics, DRAFT_FUSIONS, DRAFT_RELICS } from "./draft-pool.mjs";
import cards from "./collector-cards.json" with { type: "json" };
const byId = new Map(cards.map((c) => [c.id, c]));
const NEW = "0.2.64",
  OLD = "0.2.31";
function deckOf(pool, n) {
  const counts = new Map(),
    main = [];
  for (const id of pool) {
    const c = byId.get(id);
    if (c.data.type & 64) continue;
    const k = counts.get(c.name) || 0;
    if (k < 3 && main.length < n) {
      counts.set(c.name, k + 1);
      main.push(id);
    }
  }
  assert.equal(main.length, n);
  return { main, side: [], extra: [] };
}
async function registry() {
  const values = new Map(),
    storage = {
      list: async () => values,
      put: async (k, v) => values.set(k, v),
      delete: async (k) => values.delete(k),
      setAlarm: async () => {},
    };
  storage.transaction = (fn) => fn(storage);
  let ready;
  const r = new DraftRegistry({
    storage,
    blockConcurrencyWhile: (fn) => {
      ready = fn();
    },
  });
  await ready;
  return r;
}
function caller(reg, version) {
  return async (i, op, body = {}, status = 200) => {
    const res = await reg.fetch(
      new Request("https://test/v2/draft/" + op, {
        method: "POST",
        body: JSON.stringify({
          id: "p" + i,
          token: "token-" + i + "-".repeat(40),
          net: 3,
          draft: 2,
          version,
          ...body,
        }),
      }),
    );
    const data = await res.json();
    assert.equal(
      res.status,
      status,
      op + " " + JSON.stringify(data).slice(0, 300),
    );
    return data;
  };
}
async function toPicking(version) {
  const reg = await registry(),
    call = caller(reg, version);
  for (let i = 0; i < 2; i++)
    await call(i, "register", {
      duelist: { id: "p" + i, name: "Player " + i, character: i === 0 ? 0 : 2 },
    });
  const host = await call(0, "host");
  await call(1, "join", { code: host.room.code });
  await call(0, "open-ready");
  await call(1, "open-ready");
  const room = reg.data.rooms[host.room.code];
  for (let i = 0; i < 2; i++) {
    await call(i, "deck", { deck: deckOf(reg.data.players["p" + i].pool, 20) });
    await call(i, "ready");
  }
  await call(0, "result", { number: room.events.length, winner: 0 });
  await call(1, "result", { number: room.events.length, winner: 0 });
  assert.equal(room.phase, "picking");
  return { reg, call, room };
}

test("fuseDraftRelics: a complete set fuses into its fused relic; spare relics stay", () => {
  const relics = ["dragon", "light", "dark"];
  assert.deepEqual(fuseDraftRelics(relics, NEW), [
    { relic: "chaos_orb", pieces: ["light", "dark"] },
  ]);
  assert.deepEqual(relics, ["dragon", "chaos_orb"]);
  assert.deepEqual(fuseDraftRelics(relics, NEW), [], "nothing fuses twice");
});

test("fuseDraftRelics: a set that fuses by count (3 Surgeries) takes them all; a later Surgery joins quietly", () => {
  const relics = ["attribute_light", "attribute_dark", "attribute_fire"];
  assert.deepEqual(
    fuseDraftRelics(relics, NEW).map((m) => m.relic),
    ["attribute_mutation"],
  );
  assert.deepEqual(relics, ["attribute_mutation"]);
  relics.push("attribute_water");
  assert.deepEqual(fuseDraftRelics(relics, NEW), []);
  assert.deepEqual(relics, ["attribute_mutation"]);
});

test("fuseDraftRelics: rooms of older versions keep their pieces", () => {
  const relics = ["light", "dark"];
  assert.deepEqual(fuseDraftRelics(relics, OLD), []);
  assert.deepEqual(relics, ["light", "dark"]);
  assert.deepEqual(fuseDraftRelics(relics, null), []);
});

test("every Draft-offered fused set is in draft-fusions.json, and fused relics are still never offered", () => {
  const keys = new Set(DRAFT_FUSIONS.map((r) => r.key));
  assert(keys.has("chaos_orb"));
  assert(!DRAFT_RELICS.some((k) => keys.has(k)));
});

test("Draft: the pick that completes a set fuses it for that player only, server-side, with a room.fusions entry", async () => {
  const { call, room } = await toPicking(NEW);
  room.relics = [["light"], ["light"]];
  room.offer.relics = ["dark", "dragon", "mage"];
  await call(1, "pick", { relic: 0, pack: 0 });
  await call(0, "pick", { relic: 1, pack: 1 });
  assert.equal(room.phase, "drafting");
  assert.deepEqual(room.relics, [["light", "dragon"], ["chaos_orb"]]);
  assert.deepEqual(room.fusions, [
    {
      relic: "chaos_orb",
      pieces: ["light", "dark"],
      seat: 1,
      round: room.round,
    },
  ]);
  const seen = await call(1, "poll");
  assert.deepEqual(
    seen.room.fusions,
    room.fusions,
    "the client gets the fusion to show it",
  );
});

test("Draft: an older room version does not fuse", async () => {
  const { call, room } = await toPicking(OLD);
  room.relics = [[], ["light"]];
  room.offer.relics = ["dark", "dragon", "mage"];
  await call(1, "pick", { relic: 0, pack: 0 });
  await call(0, "pick", { relic: 1, pack: 1 });
  assert.deepEqual(room.relics[1], ["light", "dark"]);
  assert.equal(room.fusions, undefined);
});
