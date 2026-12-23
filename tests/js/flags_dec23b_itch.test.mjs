// Dec 23b itch.io items (itch2): the way out of an unreadable save, and turning off local replay saving.
import { describe, expect, it, vi } from "vitest";
import {
  keepDamagedCopy,
  damagedCopies,
  damagedCopyKept,
  saveRescueMarkup,
  DAMAGED_KEPT,
} from "../../android/web/src/core/save-rescue.js";

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const memoryStorage = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};
// Just enough IndexedDB for save-rescue.js: one object store keyed by "id".
function fakeIndexedDB() {
  const rows = new Map();
  const request = (fn) => {
    const r = {};
    queueMicrotask(() => {
      r.result = fn();
      r.onsuccess?.();
    });
    return r;
  };
  const db = {
    close() {},
    transaction() {
      const tx = {};
      const store = {
        getAll: () => request(() => [...rows.values()].map((r) => ({ ...r }))),
        put: (row) => request(() => rows.set(row.id, { ...row })),
        delete: (id) => request(() => rows.delete(id)),
      };
      tx.objectStore = () => store;
      setTimeout(() => tx.oncomplete?.(), 0);
      return tx;
    },
  };
  return {
    rows,
    open() {
      const r = {};
      setTimeout(() => {
        r.result = db;
        r.onsuccess?.();
      }, 0);
      return r;
    },
  };
}

describe("unreadable save (itch.io, xyncht)", () => {
  it("keeps the damaged text as a copy before anything can replace it, once per text, newest 3", async () => {
    const idb = fakeIndexedDB(),
      storage = memoryStorage();
    expect(await keepDamagedCopy("{broken", { now: 1, idb, storage })).toBe(
      true,
    );
    expect(await keepDamagedCopy("{broken", { now: 2, idb, storage })).toBe(
      true,
    );
    expect(idb.rows.size).toBe(1);
    expect(damagedCopyKept(storage)).toBe(true);
    expect(storage.getItem(DAMAGED_KEPT)).toBe("2");
    for (const [i, t] of ["a{", "b{", "c{"].entries())
      await keepDamagedCopy(t, { now: 10 + i, idb, storage });
    const kept = await damagedCopies(idb);
    expect(kept.map((r) => r.text)).toEqual(["c{", "b{", "a{"]);
  });

  it("says so when no copy can be kept", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      await keepDamagedCopy("{broken", { idb: null, storage: memoryStorage() }),
    ).toBe(false);
  });

  it("offers a cloud save code, a save file, the damaged save and a new save", () => {
    const html = saveRescueMarkup(
      {
        unreadable: true,
        kept: true,
        native: false,
        imports: true,
        hasCode: false,
      },
      esc,
    );
    expect(html).toContain('data-save-rescue="code"');
    expect(html).toContain('id="device-recovery-file"');
    expect(html).toContain("Download the damaged save");
    expect(html).toContain('data-save-rescue="fresh"');
    const own = saveRescueMarkup(
      {
        unreadable: false,
        kept: false,
        native: true,
        imports: false,
        hasCode: true,
      },
      esc,
    );
    expect(own).toContain('data-save-rescue="own-code"');
    expect(own).toContain("Copy the damaged save");
    expect(own).not.toContain("device-recovery-file");
    // Under a failed start the save is never replaced by a new one from here.
    expect(own).not.toContain('data-save-rescue="fresh"');
  });
});

describe("local replay saving (itch.io, Fumiri)", () => {
  it("is on by default, and off keeps new duels off this device", async () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    const opened = vi.fn();
    vi.stubGlobal("indexedDB", { open: opened });
    const replays = await import("../../android/web/src/replays/replays.js");
    expect(replays.localReplaysOn()).toBe(true);
    replays.setLocalReplays(false);
    expect(storage.getItem(replays.LOCAL_REPLAYS_OFF)).toBe("1");
    expect(replays.localReplaysOn()).toBe(false);
    await replays.storeReplay({ start: [], responses: [], at: 1 });
    // (mod-loader.js opens its own database on import)
    expect(opened.mock.calls.map((c) => c[0])).not.toContain(
      "ygo-duel-replays",
    );
    replays.setLocalReplays(true);
    expect(replays.localReplaysOn()).toBe(true);
    vi.unstubAllGlobals();
  });
});
