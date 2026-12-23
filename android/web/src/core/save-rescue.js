// Dec 23b (itch.io, xyncht, 2026-12-22): a save that could not be read stopped every start, and the only way out was the
// web panel's "Import save backup", which takes a JSON file; a player with a cloud save code had no way to use it there.
// The start now offers a way out on that screen (mobile.js saveRescue): restore from a cloud save code, import a save
// file, take the damaged save with you, or start with a new save. Nothing is deleted without a copy: before any of these
// can replace it, the damaged save text is kept in its own database on this device (the newest KEEP different copies), and
// Settings › Saved Data › Other recovery options can hand the newest one out again.
const DB = "ygo-damaged-saves",
  STORE = "copies",
  KEEP = 3;
export const DAMAGED_KEPT = "ygo-damaged-save-kept";

function database(idb = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    if (!idb) return reject(Error("this device cannot keep a save copy"));
    const r = idb.open(DB, 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function run(mode, fn, idb) {
  const d = await database(idb);
  try {
    return await new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, mode),
        q = fn(tx.objectStore(STORE));
      let out;
      if (q)
        q.onsuccess = () => {
          out = q.result;
        };
      tx.oncomplete = () => resolve(out);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || Error("aborted"));
    });
  } finally {
    d.close();
  }
}

// Newest first: [{id, at, text}].
export async function damagedCopies(idb) {
  const rows = (await run("readonly", (s) => s.getAll(), idb)) || [];
  return rows.sort((a, b) => b.at - a.at);
}
// Keeps `text` unless the same text is already kept. True once a copy of it is on this device.
export async function keepDamagedCopy(
  text,
  { now = Date.now(), idb, storage = globalThis.localStorage } = {},
) {
  if (typeof text !== "string" || !text || text === "{}") return true;
  try {
    const rows = await damagedCopies(idb);
    if (!rows.some((r) => r.text === text)) {
      await run(
        "readwrite",
        (s) => s.put({ id: `damaged-${now}`, at: now, text }),
        idb,
      );
      for (const old of rows.slice(KEEP - 1))
        await run("readwrite", (s) => s.delete(old.id), idb);
    }
    try {
      storage?.setItem(DAMAGED_KEPT, String(now));
    } catch {}
    return true;
  } catch (error) {
    console.warn("Damaged save copy:", error?.message || error);
    return false;
  }
}
export function damagedCopyKept(storage = globalThis.localStorage) {
  try {
    return !!storage?.getItem(DAMAGED_KEPT);
  } catch {
    return false;
  }
}
export function downloadText(text, name, doc = globalThis.document) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = doc.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// The way-out block. unreadable: the save text itself could not be read (the game waits for a choice); otherwise the
// start failed later and the block sits under the error. kept: the copy was made. native: the Android app, which cannot
// download a file from the page, so it copies the text instead. imports: a save file can be imported (not while a mod
// plays on its own save, which an import would not reach). hasCode: this device knows its cloud save code.
export function saveRescueMarkup(
  { unreadable, kept, native, imports, hasCode },
  esc,
) {
  const b = (label, id, cls = "") =>
    `<button type="button" class="${cls}" data-save-rescue="${id}">${esc(label)}</button>`;
  return `<div class="save-rescue">${
    unreadable
      ? `<h2>${esc("Your save could not be read")}</h2><p>${esc("The saved progress on this device is damaged, so the game cannot load it. Nothing has been deleted.")}</p>`
      : `<h2>${esc("Restore your save")}</h2><p>${esc("If a damaged save stops the game from starting, you can replace it here.")}</p>`
  }${
    kept
      ? `<p class="muted">${esc("A copy of the save on this device is kept, so you can still send it to us.")}</p>`
      : `<p><strong>${esc("A copy of the save on this device could not be kept. Take it with you before you replace it.")}</strong></p>`
  }<div class="settings-actions">${b(hasCode ? "Restore my cloud save" : "Restore from code", hasCode ? "own-code" : "code")}${
    imports
      ? `<label class="set-file">${esc("Import a save file")} <input id="device-recovery-file" type="file" accept=".json,application/json"></label>`
      : ""
  }${b(native ? "Copy the damaged save" : "Download the damaged save", "take")}${
    unreadable ? b("Start with a new save", "fresh", "danger") : ""
  }</div><p class="save-rescue-status muted" role="status"></p></div>`;
}
