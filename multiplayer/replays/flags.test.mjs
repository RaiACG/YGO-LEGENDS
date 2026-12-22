// Behaviour flags get their own list (user, Dec 20): a flagged upload is also written to the "flags" object, so a review
// reads GET /v1/flags and downloads only those replays instead of every replay since the last review.
import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import worker, { ReplayBucket, validate } from "./worker.mjs";

function makeEnv() {
  const objects = new Map(),
    counts = {};
  const store = () => {
    const rows = new Map();
    return {
      rows,
      get: async (k) => rows.get(k),
      put: async (k, v) => {
        rows.set(k, v);
      },
      list: async ({ prefix = "", limit = 1000, startAfter } = {}) => {
        const keys = [...rows.keys()]
          .filter(
            (k) => k.startsWith(prefix) && (!startAfter || k > startAfter),
          )
          .sort()
          .slice(0, limit);
        return new Map(keys.map((k) => [k, rows.get(k)]));
      },
    };
  };
  const REPLAYS = {
    idFromName: (name) => name,
    get(name) {
      if (!objects.has(name))
        objects.set(name, new ReplayBucket({ storage: store() }, {}));
      const b = objects.get(name);
      return {
        fetch: (req) => {
          counts[name] = (counts[name] || 0) + 1;
          if (REPLAYS.failFlags && name === "flags") throw Error("offline");
          return b.fetch(req);
        },
      };
    },
  };
  return {
    env: { REPLAYS, REPLAY_ADMIN_TOKEN: "secret" },
    objects,
    counts,
    REPLAYS,
  };
}
const replay = (extra = {}) =>
  gzipSync(
    Buffer.from(
      JSON.stringify({
        format: "ygo-replay",
        version: 1,
        core: "ocgcore-wasm-0.1.2",
        build: "0.2.65",
        start: [[1, 2], [3], 0, 0, 0, 0, [], [], "", 0, 0],
        responses: [1, 2, 3],
        ended: true,
        ...extra,
      }),
    ),
  );
const flagged = () =>
  replay({
    behaviourReport: {
      version: 1,
      description: "The CPU attacked twice",
      at: 123,
      step: 2,
    },
  });
// The public upload path, past the official-build gate (a signed build is checked elsewhere: official-build.test.mjs).
const ctx = { waitUntil() {} };
async function upload(env, bytes) {
  const body = JSON.stringify({
    replays: [Buffer.from(bytes).toString("base64")],
  });
  const { uploadBatch } = await import("./worker.mjs");
  return (
    await uploadBatch(
      new Request("https://x/v1/replays/batch", { method: "POST", body }),
      env,
    )
  ).json();
}
const listFlags = async (env, after = 0, token = "secret") =>
  worker.fetch(
    new Request("https://x/v1/flags?after=" + after, {
      headers: { Authorization: "Bearer " + token },
    }),
    env,
    ctx,
  );

test("validate reads the flag text only from flagged replays", async () => {
  assert.equal((await validate(replay())).flag, undefined);
  const meta = await validate(flagged());
  assert.deepEqual(meta.flag, {
    description: "The CPU attacked twice",
    at: 123,
    step: 2,
  });
  const long = await validate(
    replay({ behaviourReport: { description: "x".repeat(5000) } }),
  );
  assert.equal(long.flag.description.length, 600);
});
test("a flagged upload is listed in the flags object; an ordinary one costs nothing extra", async () => {
  const h = makeEnv();
  const plain = await upload(h.env, replay());
  assert.equal(plain.results[0].ok, true);
  assert.equal(
    h.counts.flags,
    undefined,
    "ordinary replays never touch the flags object",
  );
  const res = await upload(h.env, flagged());
  assert.equal(res.results[0].ok, true);
  const list = await (await listFlags(h.env)).json();
  assert.equal(list.flags.length, 1);
  const [f] = list.flags;
  assert.equal(f.id, res.results[0].id);
  assert.equal(f.description, "The CPU attacked twice");
  assert.equal(f.build, "0.2.65");
  assert(f.received > 0);
  // The replay itself is stored as before (with a small marker), downloadable by its id.
  const row = h.objects.get(f.id.slice(0, 2));
  assert(row, "stored in its replay bucket");
  const again = await upload(h.env, flagged());
  assert.equal(again.results[0].duplicate, true);
  assert.equal(
    (await (await listFlags(h.env)).json()).flags.length,
    1,
    "a retry does not list it twice",
  );
  assert.equal(
    (await (await listFlags(h.env, f.received)).json()).flags.length,
    0,
    "after= skips flags already reviewed",
  );
});
test("the flags list is private and a failed list write fails the upload (the client outbox retries)", async () => {
  const h = makeEnv();
  assert.equal((await listFlags(h.env, 0, "wrong")).status, 401);
  h.REPLAYS.failFlags = true;
  const res = await upload(h.env, flagged());
  assert.equal(res.results[0].status, 503);
  assert.equal(
    h.objects.has(res.results[0].id?.slice(0, 2) || "none"),
    false,
    "nothing half-stored",
  );
  h.REPLAYS.failFlags = false;
  const retry = await upload(h.env, flagged());
  assert.equal(retry.results[0].ok, true);
  assert.equal((await (await listFlags(h.env)).json()).flags.length, 1);
});
