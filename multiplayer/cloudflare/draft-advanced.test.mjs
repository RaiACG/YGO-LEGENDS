// Draft Duels, 2026-12-23 (user): (1) spectators see the draft — the Draft Screen's offer and picks reach spectators,
// each pick as a small hub event; (2) the Host window's Advanced settings, which the Worker validates and enforces for
// protocol 9 clients only; (3) no shadow relics (cursed_* ids, not curses) anywhere in the Draft relic pool.
import test from "node:test";
import assert from "node:assert/strict";
import { DraftRegistry } from "./collector.mjs";
import cards from "./collector-cards.json" with { type: "json" };
import draftRelicsJson from "./draft-relics.json" with { type: "json" };
import draftFusionsJson from "./draft-fusions.json" with { type: "json" };
import { FakeContext } from "../../android/net_test_harness.mjs";
import {
  DRAFT_RELICS,
  DRAFT_FUSIONS,
  draftOffer,
  fuseDraftRelics,
  isShadowRelic,
} from "./draft-pool.mjs";
import {
  advancedRules,
  hasAdvancedRules,
  offerCounts,
  offerColumns,
  relicRound,
  PICK_TIME_GRACE,
} from "../../android/web/src/collector/collector-rules.js";
const { MatchHub } = await import("./hub.mjs");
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
function caller(reg, draft = 9) {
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
async function room(reg, call, host = {}) {
  for (const [i, character] of [0, 23].entries())
    await call(i, "register", {
      duelist: { id: "p" + i, name: "Player " + i, character },
    });
  const made = await call(0, "host", host);
  await call(1, "join", { code: made.room.code });
  for (let i = 0; i < 2; i++) await call(i, "open-ready");
  return reg.data.rooms[made.room.code];
}
// The first duel, then its Draft Screen (seat 0 wins, so seat 1 picks first).
async function toPicking(reg, call, r) {
  for (let i = 0; i < 2; i++) {
    await call(i, "deck", { deck: deckOf(reg.data.players["p" + i].pool, 20) });
    await call(i, "ready");
  }
  assert.equal(r.phase, "duel");
  await call(0, "result", { number: 0, winner: 0 });
  await call(1, "result", { number: 0, winner: 0 });
  assert.equal(r.phase, "picking");
}

// ---- 3. No shadow relics ----
test("no shadow relic is offered, fused into or listed; curses are a separate thing", () => {
  assert(DRAFT_RELICS.length > 50, "the Draft pool keeps its other relics");
  assert(!DRAFT_RELICS.some(isShadowRelic), "offer list");
  assert(!draftRelicsJson.some((r) => isShadowRelic(r.key)), "draft-relics.json");
  for (const rows of [DRAFT_FUSIONS, draftFusionsJson])
    for (const r of rows) {
      assert(!isShadowRelic(r.key), r.key);
      assert(!r.pieces.some(isShadowRelic), r.key + " needs a shadow relic");
    }
  // Many Draft Screens, 1v1 and the biggest advanced offer: never a shadow relic.
  for (let i = 0; i < 400; i++) {
    const o = draftOffer(undefined, { relicCount: 8, version: "0.2.66" });
    assert.equal(o.relics.length, 8);
    assert(!o.relics.some(isShadowRelic), o.relics.join());
  }
  // A player holding every non-shadow piece of a set that used to take a shadow piece gets no fusion.
  assert.deepEqual(fuseDraftRelics(["buckler"], "0.2.66"), []);
  assert.deepEqual(fuseDraftRelics(["blade", "sword"], "0.2.66"), []);
});

test("the room tool cannot add a shadow relic to a Draft room", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  const res = await reg.admin(
    new Request("https://internal/admin", {
      method: "POST",
      body: JSON.stringify({
        code: r.code,
        action: { kind: "relic-add", side: 0, key: "cursed_blood_crown" },
      }),
    }),
  );
  assert.equal(res.status, 400);
  assert.equal(r.relics[0].includes("cursed_blood_crown"), false);
});

// ---- 2. Advanced settings ----
test("advancedRules: only known values pass, defaults add nothing, offer sizes follow the room size", () => {
  assert.deepEqual(
    advancedRules({
      wins: 3,
      relicOffer: 3,
      packOffer: 0,
      boosters: 3,
      pickTime: 0,
      lp: 8000,
      noFusions: false,
      relicRounds: 0,
    }),
    {},
  );
  const all = {
    wins: 2,
    relicOffer: 5,
    packOffer: 4,
    boosters: 5,
    pickTime: 60000,
    lp: 4000,
    noFusions: true,
    relicRounds: 2,
  };
  assert.deepEqual(advancedRules(all), all);
  assert.deepEqual(
    advancedRules({
      wins: 99,
      relicOffer: 2,
      packOffer: 9,
      boosters: 30,
      pickTime: 5,
      lp: 1,
      noFusions: "yes",
      relicRounds: 4,
    }),
    {},
  );
  assert.deepEqual(advancedRules(null), {});
  assert.deepEqual(offerCounts(2), [3, 4, 5, 6]);
  assert.deepEqual(offerCounts(4), [5, 6, 7, 8]);
  // 2v2: 4 is too few for four players; 5 is the default.
  assert.deepEqual(advancedRules({ relicOffer: 4 }, 4), {});
  assert.deepEqual(advancedRules({ relicOffer: 5 }, 4), {});
  assert.deepEqual(advancedRules({ relicOffer: 8 }, 4), { relicOffer: 8 });
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(offerColumns), [3, 4, 3, 3, 4, 4]);
  assert.equal(relicRound({ relicRounds: 2 }, 2), true);
  assert.equal(relicRound({ relicRounds: 2 }, 3), false);
  assert.equal(relicRound({ noRelics: true }, 1), false);
  assert.equal(relicRound({}, 9), true);
});

test("a protocol 9 host gets the settings: wins target, offer sizes, boosters, LP, spectators see them", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call, {
      wins: 2,
      relicOffer: 5,
      packOffer: 4,
      boosters: 4,
      lp: 12000,
    });
  assert(hasAdvancedRules(r));
  assert.equal(r.target, 2, "first to 2");
  const polled = await call(1, "poll");
  assert.equal(polled.room.lp, 12000, "both clients read the starting LP");
  assert.equal(reg.watchRoom(r).lp, 12000, "and spectators");
  await toPicking(reg, call, r);
  assert.equal(r.offer.relics.length, 5);
  assert.equal(r.offer.packs.length, 4);
  const before = reg.data.players.p1.pool.length;
  await call(1, "pick", { relic: 4, pack: 3 });
  await call(0, "pick", { relic: 0, pack: 0 });
  assert.equal(r.phase, "drafting");
  const p1 = reg.data.players.p1;
  assert.equal(p1.packs.length, 4, "four boosters of the picked pack");
  assert(p1.pool.length >= before + 36);
  // Playing on adds the room's own wins: 2 → 4.
  r.phase = "decided";
  r.continueVotes = [null, null];
  r.games = [{ game: 1, winner: 0 }];
  await call(0, "continue", { value: true });
  await call(1, "continue", { value: true });
  assert.equal(r.target, 4);
});

test("defaults: a room without advanced settings plays exactly as before", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  assert.equal(hasAdvancedRules(r), false);
  assert.equal(r.target, 3);
  for (const k of ["wins", "relicOffer", "packOffer", "boosters", "pickTime", "lp", "noFusions", "relicRounds"])
    assert.equal(r[k], undefined, k);
  await toPicking(reg, call, r);
  assert.equal(r.offer.relics.length, 3);
  assert.equal(r.offer.packs.length, 3);
  assert.equal(r.pickUntil, undefined, "no pick timer");
  await call(1, "pick", { relic: 0, pack: 0 });
  await call(0, "pick", { relic: 1, pack: 1 });
  assert.equal(reg.data.players.p0.packs.length, 3, "three boosters");
});

test("old clients: a host below protocol 9 gets no advanced settings and cannot join a room that has them", async () => {
  const reg = await registry(),
    old = caller(reg, 8);
  await old(0, "register", { duelist: { id: "p0", name: "A", character: 0 } });
  const made = await old(0, "host", { wins: 1, lp: 4000 });
  assert.equal(hasAdvancedRules(reg.data.rooms[made.room.code]), false);
  const reg2 = await registry(),
    call2 = caller(reg2),
    old2 = caller(reg2, 8);
  await call2(0, "register", { duelist: { id: "p0", name: "A", character: 0 } });
  await old2(1, "register", { duelist: { id: "p1", name: "B", character: 2 } });
  const host = await call2(0, "host", { boosters: 2 });
  assert.match(
    (await old2(1, "join", { code: host.room.code }, 400)).error,
    /advanced settings\. Update/,
  );
});

test("relic rounds: later Draft Screens offer packs only, and a pack-only pick needs no relic", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call, { relicRounds: 1 });
  await toPicking(reg, call, r);
  assert.equal(r.round, 1);
  assert.equal(r.offer.relics.length, 3, "round 1 has relics");
  await call(1, "pick", { relic: 0, pack: 0 });
  await call(0, "pick", { relic: 1, pack: 1 });
  reg.startPicking(r, 0);
  assert.equal(r.round, 2);
  assert.deepEqual(r.offer.relics, [], "round 2 has none");
  const held = r.relics.map((x) => x.length);
  await call(1, "pick", { pack: 0 });
  await call(0, "pick", { pack: 1, relic: 0 });
  assert.equal(r.phase, "drafting");
  assert.deepEqual(
    r.relics.map((x) => x.length),
    held,
    "no relic added on a packs-only screen",
  );
});

test("no fusions: holding a full set fuses nothing in that room", async () => {
  const set = DRAFT_FUSIONS.find((f) => !f.needed && !f.required && f.pieces.length === 2);
  assert(set, "a two-piece set");
  for (const [settings, fused] of [
    [{}, true],
    [{ noFusions: true }, false],
  ]) {
    const reg = await registry(),
      call = caller(reg),
      r = await room(reg, call, settings);
    await toPicking(reg, call, r);
    r.relics[1] = [set.pieces[0]];
    r.offer.relics[0] = set.pieces[1];
    await call(1, "pick", { relic: 0, pack: 0 });
    await call(0, "pick", { relic: 1, pack: 1 });
    assert.equal(r.relics[1].includes(set.key), fused, JSON.stringify(settings));
  }
});

test("pick timer: each pick gets its time; after the grace the Worker picks a free relic and pack for that player", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call, { pickTime: 30000 });
  const t0 = Date.now();
  await toPicking(reg, call, r);
  assert(r.pickUntil >= t0 + 30000 && r.pickUntil <= Date.now() + 30000);
  assert(reg.alarms.some((at) => at >= r.pickUntil + PICK_TIME_GRACE - 5), "an alarm waits for it");
  assert.equal(reg.watchRoom(r).pickUntil, r.pickUntil, "spectators see the clock");
  // Seat 1 (first) never picks.
  reg.expire(r.pickUntil + PICK_TIME_GRACE - 1);
  assert.equal(r.picks[1], null, "nothing before the grace ends");
  reg.expire(r.pickUntil + PICK_TIME_GRACE);
  assert(r.picks[1], "the Worker picked");
  assert.equal(r.picks[1].auto, true);
  assert(Number.isInteger(r.picks[1].relic) && Number.isInteger(r.picks[1].pack));
  assert.equal(r.phase, "picking");
  assert(r.pickUntil >= Date.now(), "seat 0's own time starts");
  // Seat 0 may not take what the timer took.
  await call(0, "pick", { relic: r.picks[1].relic, pack: r.picks[1].pack }, 400);
  reg.expire(r.pickUntil + PICK_TIME_GRACE);
  assert.equal(r.phase, "drafting");
  assert.equal(r.pickUntil, undefined);
  assert.notEqual(r.picks[0].relic, r.picks[1].relic);
  assert.notEqual(r.picks[0].pack, r.picks[1].pack);
});

// ---- 1. Spectators see the draft ----
test("spectators: the watch room carries the offer and the picks, never a pool or a token", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call);
  await toPicking(reg, call, r);
  await call(1, "pick", { relic: 2, pack: 1 });
  const w = reg.watchRoom(r);
  assert.deepEqual(w.offer, r.offer);
  assert.deepEqual(w.pickOrder, r.pickOrder);
  assert.deepEqual(w.picks, [null, { relic: 2, pack: 1 }]);
  const keys = new Set();
  JSON.stringify(w, (k, v) => (keys.add(k), v));
  for (const k of ["token", "pool", "deck", "randomBoosters"])
    assert(!keys.has(k), "nothing private: " + k);
});

test("spectators: each pick rides with the hub nudge once, as a small event", async () => {
  const reg = await registry(),
    call = caller(reg),
    r = await room(reg, call),
    sent = [];
  r.hub = true;
  reg.hubStub = () => ({
    fetch: async (_, init) => {
      sent.push(JSON.parse(init.body));
      return { ok: true };
    },
  });
  await toPicking(reg, call, r);
  sent.length = 0;
  await call(1, "pick", { relic: 2, pack: 1 });
  assert.deepEqual(sent.at(-1).pick, { round: 1, seat: 1, relic: 2, pack: 1 });
  assert(JSON.stringify(sent.at(-1)).length < 600, "a small message");
  // A later nudge without a new pick sends none.
  reg.notifyHub(r);
  assert.equal(sent.at(-1).pick, undefined);
  await call(0, "pick", { relic: 0, pack: 0 });
  assert.deepEqual(sent.at(-1).pick, { round: 1, seat: 0, relic: 0, pack: 0 });
  assert.equal(sent.at(-1).phase, "drafting");
});

test("match hub: the pick goes out with the room message to players and spectators; junk is dropped", async () => {
  const h = new MatchHub(new FakeContext(), {}),
    out = [];
  const base = {
    kind: "draft",
    code: "ROOM1",
    phase: "picking",
    game: 1,
    players: 2,
  };
  await h.apply({ ...base, nudge: "a" });
  h.broadcast = (data) => out.push(data);
  await h.apply({ ...base, nudge: "b", pick: { round: 1, seat: 1, relic: 2, pack: 0, auto: true, extra: "x" } });
  assert.deepEqual(out.at(-1), {
    t: "room",
    phase: "picking",
    game: 1,
    pick: { round: 1, seat: 1, pack: 0, relic: 2, auto: true },
  });
  await h.apply({ ...base, nudge: "c", pick: { round: 1, seat: "1", pack: 0 } });
  assert.deepEqual(out.at(-1), { t: "room", phase: "picking", game: 1 });
  await h.apply({ ...base, nudge: "d", pick: { round: 1, seat: 0, pack: 1 } });
  assert.deepEqual(out.at(-1).pick, { round: 1, seat: 0, pack: 1 });
});
