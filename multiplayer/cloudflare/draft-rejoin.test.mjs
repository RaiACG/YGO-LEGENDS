// Leaving a Draft room before its first duel (user, 2026-12-22): "a leaving player should have 5 minutes to reconnect
// before the room closes", and "if this happens before the draft ... it should just make his spot vacant again".
// Rooms hosted by draft protocol 8 clients (room.rejoin): in the lobby a player other than the host frees their seat;
// during the first draft they keep it for the room's reconnect time, then the room closes. Older rooms keep the old
// rule (draft-lifecycle.test.mjs: any leave cancels the room).
import test from "node:test";
import assert from "node:assert/strict";
import { DraftRegistry } from "./collector.mjs";
import { MatchHub, DROP_GRACE, DISCONNECT_ALLOWANCE } from "./hub.mjs";
import { FakeContext } from "../../android/net_test_harness.mjs";
import cards from "./collector-cards.json" with { type: "json" };
const byId = new Map(cards.map((c) => [c.id, c]));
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
    alarms = [],
    storage = {
      list: async () => values,
      put: async (k, v) => values.set(k, v),
      delete: async (k) => values.delete(k),
      setAlarm: async (at) => alarms.push(at),
      getAlarm: async () => null,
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
  r.alarms = alarms;
  return r;
}
function caller(reg, draft = 8) {
  return async (i, op, body = {}, status = 200) => {
    const res = await reg.fetch(
      new Request("https://test/v2/draft/" + op, {
        method: "POST",
        body: JSON.stringify({
          id: "p" + i,
          token: "token-" + i + "-".repeat(40),
          net: 3,
          draft,
          version: "0.2.66",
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
const report = (reg, r, v) =>
  reg.fetch(
    new Request("https://internal/hub-report", {
      method: "POST",
      headers: { "X-Hub-Report": "1" },
      body: JSON.stringify({ code: r.code, game: r.game, turns: 1, ...v }),
    }),
  );
const CHARS = [0, 23, 2, 3, 4];
async function people(call, n) {
  for (let i = 0; i < n; i++)
    await call(i, "register", {
      duelist: { id: "p" + i, name: "Player " + i, character: CHARS[i] },
    });
}
async function room(reg, call, host = {}, draft = true) {
  await people(call, 3);
  const made = await call(0, "host", host);
  await call(1, "join", { code: made.room.code });
  if (draft) for (let i = 0; i < 2; i++) await call(i, "open-ready");
  return reg.data.rooms[made.room.code];
}

test("lobby: a player other than the host who leaves frees the seat; the room stays open and anyone can take it", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call, {}, false);
  assert.equal(r.rejoin, true);
  await call(0, "open-ready");
  const left = await call(1, "leave");
  assert.equal(left.record.room, null);
  assert.equal(r.phase, "waiting");
  assert.equal(r.cancelled, undefined);
  assert.equal(r.players.length, 1);
  assert.deepEqual(r.ready, [true, false]);
  assert.equal(r.left, undefined, "no reconnect timer in the lobby");
  assert.equal(
    (await call(0, "poll")).record.room,
    r.code,
    "the host is still in the room",
  );
  await call(2, "join", { code: r.code });
  assert.deepEqual(r.players, ["p0", "p2"]);
  await call(2, "open-ready");
  assert.equal(r.phase, "drafting");
  // The player who left is free to play elsewhere.
  const other = await call(1, "host");
  assert.notEqual(other.room.code, r.code);
});

test("lobby 2v2: the seats after the one freed move down one, teams follow the slots, and a new player fills it", async () => {
  const reg = await registry(),
    call = caller(reg);
  await people(call, 5);
  const made = await call(0, "host", { size: 4 });
  for (let i = 1; i < 4; i++) await call(i, "join", { code: made.room.code });
  const r = reg.data.rooms[made.room.code];
  assert.deepEqual(r.slots, [0, 1, 2, 3]);
  await call(1, "leave");
  assert.deepEqual(r.players, ["p0", "p2", "p3"]);
  assert.deepEqual(r.slots, [0, null, 1, 2]);
  assert.deepEqual(r.teams.slice(0, 3), [0, 1, 1]);
  assert.equal((await call(2, "poll")).seat, 1, "p2 now sits in seat 1");
  await call(4, "join", { code: r.code });
  assert.deepEqual(r.slots, [0, 3, 1, 2]);
  assert.deepEqual(r.teams, [0, 1, 1, 0]);
});

test("lobby: the host leaving still cancels the room, and a dropped guest whose reconnect time ran out frees the seat", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call, {}, false);
  await report(reg, r, {
    type: "forfeit",
    seat: 1,
    reason: "Disconnect allowance exhausted",
  });
  assert.equal(r.phase, "waiting");
  assert.deepEqual(r.players, ["p0"]);
  assert.equal(reg.data.players.p1.room, null);
  await call(2, "join", { code: r.code });
  await call(0, "leave");
  assert.equal(r.phase, "complete");
  assert.equal(r.cancelled, true);
  for (const i of [0, 2])
    assert.equal((await call(i, "poll")).record.room, null);
});

test("first draft: a player who leaves keeps the seat for the reconnect time and comes back with the same draft", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  assert.equal(r.phase, "drafting");
  const deck = deckOf(reg.data.players.p1.pool, 20),
    pool = [...reg.data.players.p1.pool];
  await call(1, "deck", { deck });
  const before = Date.now();
  await call(1, "leave");
  assert.equal(r.phase, "drafting");
  assert.equal(reg.data.players.p1.room, r.code, "the seat stays theirs");
  assert(
    r.left[1] >= before + DROP_GRACE + DISCONNECT_ALLOWANCE &&
      r.left[1] <= Date.now() + DROP_GRACE + DISCONNECT_ALLOWANCE,
    "five minutes after the hub grace",
  );
  assert(
    reg.alarms.some((at) => at === r.left[1]),
    "an alarm waits for the deadline",
  );
  const seen = await call(0, "poll");
  assert.equal(
    seen.room.left[1],
    r.left[1],
    "the others see who is away and until when",
  );
  // The others can get ready; the duel waits for the player who left.
  await call(0, "deck", { deck: deckOf(reg.data.players.p0.pool, 20) });
  await call(0, "ready");
  assert.equal(r.phase, "drafting");
  const back = await call(1, "poll");
  assert.equal(back.seat, 1);
  assert.equal(r.left, undefined);
  assert.deepEqual(back.record.pool, pool);
  assert.deepEqual(back.record.deck, deck);
  await call(1, "ready");
  assert.equal(r.phase, "duel");
});

test("first draft: a player ready before leaving starts the duel when they come back", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  for (let i = 0; i < 2; i++)
    await call(i, "deck", { deck: deckOf(reg.data.players["p" + i].pool, 20) });
  await call(1, "ready");
  await call(1, "leave");
  await call(0, "ready");
  assert.equal(r.phase, "drafting");
  await call(1, "poll");
  assert.equal(r.phase, "duel");
});

test("first draft: if the player does not come back in time the room closes with no winner, and the others learn who", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  await call(1, "leave");
  r.left[1] = Date.now() - 1;
  await reg.alarm();
  assert.equal(r.phase, "complete");
  assert.equal(r.cancelled, true);
  assert.equal(r.winner, null);
  assert.equal(r.left, undefined);
  const host = await call(0, "poll");
  assert.equal(host.record.room, null);
  assert.deepEqual(host.record.closed, { code: r.code, name: "Player 1" });
  assert.equal(host.record.wins, 0);
  assert.equal((await call(1, "poll")).record.room, null);
});

test("first draft: the reconnect time follows the host’s tournament rule", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call, { allowance: 900000 });
  const before = Date.now();
  await call(1, "leave");
  assert(r.left[1] >= before + DROP_GRACE + 900000);
});

test("first draft: Cancel room (close) and the host leaving close the room at once; a dropped player closes it, with no winner", async () => {
  for (const [seat, body] of [
    [1, { close: true }],
    [0, {}],
  ]) {
    const reg = await registry(),
      call = caller(reg),
      r = await room(reg, call);
    await call(seat, "leave", body);
    assert.equal(r.phase, "complete");
    assert.equal(r.cancelled, true);
    assert.equal(r.left, undefined);
  }
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  await report(reg, r, {
    type: "forfeit",
    seat: 1,
    reason: "Disconnect allowance exhausted",
  });
  assert.equal(r.phase, "complete");
  assert.equal(r.cancelled, true);
  assert.equal(r.winner, null);
  assert.equal(reg.data.players.p0.wins, 0);
  assert.deepEqual(reg.data.players.p0.closed, {
    code: r.code,
    name: "Player 1",
  });
});

test("between duels nothing changes: running out of reconnect time forfeits the match, and Leave match forfeits at once", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  for (let i = 0; i < 2; i++) {
    await call(i, "deck", { deck: deckOf(reg.data.players["p" + i].pool, 20) });
    await call(i, "ready");
  }
  await call(0, "result", { number: 0, winner: 0 });
  await call(1, "result", { number: 0, winner: 0 });
  assert.equal(r.phase, "picking");
  await report(reg, r, {
    type: "forfeit",
    seat: 1,
    reason: "Disconnect allowance exhausted",
  });
  assert.equal(r.phase, "complete");
  assert.equal(r.winner, 0);
  assert.equal(r.cancelled, undefined);
  const reg2 = await registry(),
    call2 = caller(reg2),
    r2 = await room(reg2, call2);
  for (let i = 0; i < 2; i++) {
    await call2(i, "deck", {
      deck: deckOf(reg2.data.players["p" + i].pool, 20),
    });
    await call2(i, "ready");
  }
  await call2(0, "result", { number: 0, winner: 0 });
  await call2(1, "result", { number: 0, winner: 0 });
  await call2(1, "leave");
  assert.equal(r2.phase, "complete");
  assert.equal(r2.winner, 0);
  assert.equal(r2.left, undefined);
});

test("older clients (protocol 7) keep the old rule: any leave before the first duel cancels the room", async () => {
  const reg = await registry(),
    call = caller(reg, 7),
    r = await room(reg, call, {}, false);
  assert.equal(r.rejoin, undefined);
  await call(1, "leave");
  assert.equal(r.phase, "complete");
  assert.equal(r.cancelled, true);
});

test("hub: a seat freed in the lobby starts the per-seat reconnect marks over and lets the next report through", async () => {
  const hub = new MatchHub(new FakeContext(), {});
  await new Promise((resolve) => setTimeout(resolve, 0));
  const summary = (players) => ({
    kind: "draft",
    code: "ABCDE",
    phase: "waiting",
    game: 0,
    players,
    size: 4,
    teams: [0, 0, 1, 1],
    allowance: 600000,
  });
  await hub.apply(summary(4));
  const m = hub.meta;
  m.disconnectLeft = [600000, -5, 600000, 600000];
  m.offlineAt = [null, 1, null, null];
  m.reported = { phase: "waiting", game: 0 };
  await hub.apply(summary(3));
  assert.deepEqual(hub.meta.disconnectLeft, [600000, 600000, 600000, 600000]);
  assert.equal(hub.meta.reported, false);
  assert.equal(hub.meta.players, 3);
});
