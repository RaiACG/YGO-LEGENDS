// The Windows app keeps each duel as a file: storeReplay() hands the duel to the launcher (ShadowDesktop.storeReplay).
import { afterEach, expect, test, vi } from "vitest";
import {
  storeReplay,
  unpackReplay,
} from "../../android/web/src/replays/replays.js";

// Just enough IndexedDB for storeReplay: one "duels" store with get, put and an empty "at" index.
function fakeIndexedDB(rows) {
  const later = (r, name) => queueMicrotask(() => r[name]?.());
  return {
    open() {
      const store = {
        get(id) {
          const q = { result: rows.get(id) };
          later(q, "onsuccess");
          return q;
        },
        put: (row) => void rows.set(row.id, row),
        index: () => ({
          openKeyCursor() {
            const q = { result: null };
            later(q, "onsuccess");
            return q;
          },
        }),
      };
      const r = {
        result: {
          transaction() {
            const tx = { objectStore: () => store };
            setTimeout(() => tx.oncomplete(), 5);
            return tx;
          },
        },
      };
      later(r, "onsuccess");
      return r;
    },
  };
}
const duel = (responses) => ({
  format: "ygo-replay",
  start: { seed: 7 },
  responses,
  ended: false,
  at: 1,
});

afterEach(() => vi.unstubAllGlobals());

test("each kept duel goes to the launcher, an older copy and other platforms do not", async () => {
  const rows = new Map(),
    files = [];
  vi.stubGlobal("indexedDB", fakeIndexedDB(rows));
  vi.stubGlobal("ShadowDesktop", {
    storeReplay: (id, json) => (
      files.push([id, JSON.parse(json)]),
      Promise.resolve(true)
    ),
  });
  await storeReplay(duel([1, 2]));
  expect(files.length).toBe(1);
  const [id, sent] = files[0];
  expect(id).toMatch(/^[a-f0-9]{64}$/);
  expect(sent.format).toBe("ygo-replay");
  expect(sent.responses).toEqual([1, 2]);
  expect((await unpackReplay(rows.get(id).bytes)).responses).toEqual([1, 2]);

  await storeReplay(duel([1]));
  expect(files.length).toBe(1);

  // A launcher error must not lose the duel in the game; an old launcher or a browser has no storeReplay.
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("ShadowDesktop", {
    storeReplay: () => Promise.reject(Error("disk full")),
  });
  await storeReplay(duel([1, 2, 3]));
  expect(rows.get(id).steps).toBe(3);
  expect(warn).toHaveBeenCalledWith("Replay file:", "disk full");
  vi.stubGlobal("ShadowDesktop", {});
  await storeReplay(duel([1, 2, 3, 4]));
  vi.stubGlobal("ShadowDesktop", undefined);
  await storeReplay(duel([1, 2, 3, 4, 5]));
  expect(rows.get(id).steps).toBe(5);
});

test("the Android app gets the packed duel, and a refusal does not lose it in the game", async () => {
  vi.resetModules(); // replays.js keeps the first test's database open
  const { storeReplay, unpackReplay } =
    await import("../../android/web/src/replays/replays.js");
  const rows = new Map(),
    files = [];
  vi.stubGlobal("indexedDB", fakeIndexedDB(rows));
  vi.stubGlobal("ShadowNative", {
    storeReplay: (id, text) => files.push([id, text]) > 0,
  });
  await storeReplay(duel([1, 2]));
  expect(files.length).toBe(1);
  const [id, text] = files[0];
  expect(id).toMatch(/^[a-f0-9]{64}$/);
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  expect((await unpackReplay(bytes)).responses).toEqual([1, 2]);

  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("ShadowNative", { storeReplay: () => false });
  await storeReplay(duel([1, 2, 3]));
  expect(rows.get(id).steps).toBe(3);
  expect(warn).toHaveBeenCalled();
  vi.stubGlobal("ShadowNative", {
    storeReplay() {
      throw Error("bridge gone");
    },
  });
  await storeReplay(duel([1, 2, 3, 4]));
  expect(rows.get(id).steps).toBe(4);
});
