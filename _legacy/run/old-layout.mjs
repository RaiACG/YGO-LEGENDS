// Lets the archived tests run unchanged in the new folder layout. They were written for the old one (android/test_x.mjs
// beside android/web/duel.js, data/ and assets/ at the root), so every old path they import, read, list or run is sent
// to the file's place today. A path that exists as written is never touched.
//
//   node --import ./_legacy/run/old-layout.mjs _legacy/run/launch.mjs android/test_blindfold_dec21.mjs
import fs from "node:fs";
import path from "node:path";
import childProcess from "node:child_process";
import { registerHooks, syncBuiltinESMExports } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "../..");
// campaign-files.json names the campaign's modules by their folder now ("game/run/campaign.py"). The tests ask for the flat
// name: it answers too, without being listed (a listed copy would be written out as a second module). Tests that put the
// source's current text there change nothing: the campaign files already hold it.
const parse = JSON.parse;
JSON.parse = (text, reviver) => {
  const value = parse(text, reviver);
  if (value?.["game/game_path.py"])
    for (const key of Object.keys(value))
      if (/^game\/.+\.py$/.test(key) && !(path.posix.basename(key) in value))
        Object.defineProperty(value, path.posix.basename(key), { get: () => value[key], set() {}, enumerable: false });
  return value;
};
const real = { exists: fs.existsSync, stat: fs.statSync, read: fs.readFileSync, readdir: fs.readdirSync };
const slash = (p) => p.replaceAll("\\", "/");

const files = new Map();
for (const line of real.read(path.join(HERE, "old-paths.tsv"), "utf8").split(/\r?\n/)) {
  const [from, to] = line.split("\t");
  if (to) files.set(from, to);
}
// Folders, longest first: [old, new].
const folders = JSON.parse(real.read(path.join(HERE, "old-folders.json"), "utf8"));

// The current place of an old path relative to the project, or null.
export function moved(rel) {
  const out = [files.get(rel)];
  for (const [from, to] of folders)
    if (rel === from || rel.startsWith(from + "/")) out.push(to + rel.slice(from.length));
  return out.find((p) => p && real.exists(path.join(ROOT, p))) || null;
}
export function locate(target) {
  let p = target;
  if (p instanceof URL) {
    if (p.protocol !== "file:") return target;
    p = fileURLToPath(p);
  }
  if (typeof p !== "string") return target;
  const full = path.resolve(p);
  const rel = slash(path.relative(ROOT, full));
  if (rel.startsWith("..") || path.isAbsolute(rel) || real.exists(full)) return target;
  const to = moved(rel);
  return to ? path.join(ROOT, to) : target;
}

// ---- Files --------------------------------------------------------------------------------------------------------------
const wrap = (object, names) => {
  for (const name of names) {
    const original = object[name];
    if (typeof original === "function") object[name] = (p, ...rest) => original.call(object, locate(p), ...rest);
  }
};
const NAMES = ["readFile", "stat", "lstat", "access", "open", "realpath", "copyFile", "createReadStream"];
wrap(fs, [...NAMES, ...NAMES.map((n) => n + "Sync"), "existsSync"]);
wrap(fs.promises, NAMES);
// With LEGACY_TEXT naming a checkout of the old layout, source files read as text come from there: for tests that match the
// source's formatting (run.py's second pass; tools/reorganize/same_code.* shows both texts are the same program).
const TEXT = process.env.LEGACY_TEXT;
if (TEXT) {
  const oldText = (p) => {
    let at = p;
    if (p instanceof URL && p.protocol === "file:") at = fileURLToPath(p);
    if (typeof at !== "string" || !/\.(js|mjs|cjs|css|py|html)$/.test(at)) return p;
    const place = path.relative(ROOT, path.resolve(at));
    const old = path.join(TEXT, place);
    return !place.startsWith("..") && !path.isAbsolute(place) && real.exists(old) ? old : p;
  };
  for (const [object, name] of [[fs, "readFileSync"], [fs, "readFile"], [fs.promises, "readFile"]]) {
    const mapped = object[name];
    object[name] = (p, ...rest) => mapped(oldText(p), ...rest);
  }
}

// A listing of an old folder: what is in it today plus what used to be there.
const listed = (dir) => {
  const rel = slash(path.relative(ROOT, path.resolve(dir instanceof URL ? fileURLToPath(dir) : String(dir))));
  const names = new Map();
  const prefix = rel ? rel + "/" : "";
  if (!rel.startsWith(".."))
    for (const [from, to] of files)
      if (from.startsWith(prefix) && !from.slice(prefix.length).includes("/")) names.set(from.slice(prefix.length), to);
  return names;
};
const list = (dir, options) => {
  const place = locate(dir);
  let now = [];
  if (real.exists(place)) now = real.readdir(place, options);
  else if (!listed(dir).size) return real.readdir(place, options);
  if (options?.recursive) return now;
  const extra = listed(dir);
  if (rel(dir) === "android/web") for (const n of real.readdir(path.join(ROOT, "android/web/public"))) extra.set(n, "android/web/public/" + n);
  const have = new Set(now.map((e) => e.name ?? e));
  for (const [name, to] of extra) {
    if (have.has(name)) continue;
    if (!options?.withFileTypes) now.push(name);
    else {
      const at = path.join(ROOT, to);
      const entry = real.readdir(path.dirname(at), { withFileTypes: true }).find((e) => e.name === path.basename(at));
      if (entry) now.push(entry);
    }
  }
  return now;
};
const rel = (dir) => slash(path.relative(ROOT, path.resolve(dir instanceof URL ? fileURLToPath(dir) : String(dir))));
fs.readdirSync = list;
fs.promises.readdir = async (dir, options) => list(dir, options);

// ---- Programs the tests start: node and python scripts named by their old path go through the same layer. ----------------
const program = (command, args = [], options) => {
  if (!Array.isArray(args)) return [command, args, options];
  command = locate(command);
  const name = path.basename(String(command)).toLowerCase();
  const at = args.findIndex((a) => !String(a).startsWith("-"));
  const cwd = options?.cwd ? (options.cwd instanceof URL ? fileURLToPath(options.cwd) : options.cwd) : process.cwd();
  if (/^node(\.exe)?$/.test(name))
    args = ["--import", pathToFileURL(path.join(HERE, "old-layout.mjs")).href, ...(at >= 0 && /\.[mc]?js$/.test(args[at]) ? [...args.slice(0, at), path.join(HERE, "launch.mjs"), path.resolve(cwd, args[at]), ...args.slice(at + 1)] : args)];
  else if (/^python(\d*)(\.exe)?$/.test(name) || /^py(\.exe)?$/.test(name)) {
    if (!real.exists(command) && process.env.LEGACY_PYTHON) command = process.env.LEGACY_PYTHON;
    args = [...args.filter((a, i) => i < at || (at < 0 && a !== "-")), path.join(HERE, "old_layout.py"), ...(at >= 0 ? [args[at] === "-c" ? "-c" : args[at], ...args.slice(at + 1)] : args.includes("-") ? ["-"] : [])];
    const c = args.indexOf("-c");
    if (c >= 0 && c < args.indexOf(path.join(HERE, "old_layout.py"))) {
      args.splice(c, 1);
      args.splice(args.indexOf(path.join(HERE, "old_layout.py")) + 1, 0, "-c");
    }
  }
  return [command, args, options];
};
for (const name of ["spawnSync", "execFileSync", "spawn", "execFile"]) {
  const original = childProcess[name];
  childProcess[name] = (command, args, ...rest) => {
    const [c, a, o] = program(command, args, rest[0]);
    return original(c, a, ...(rest.length ? [o, ...rest.slice(1)] : []));
  };
}
syncBuiltinESMExports();

// ---- Modules --------------------------------------------------------------------------------------------------------------
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      let url;
      try {
        url = /^[a-zA-Z]:[\\/]/.test(specifier) ? pathToFileURL(specifier) : new URL(specifier, context.parentURL);
      } catch {
        throw error;
      }
      if (url.protocol !== "file:") throw error;
      const clean = new URL(url);
      clean.search = clean.hash = "";
      const at = fileURLToPath(clean);
      const place = slash(path.relative(ROOT, at));
      const to = moved(place);
      if (!to) throw error;
      // A test (or its helper) keeps its old address, so its own relative paths mean what they meant.
      if (to.startsWith("_legacy/")) return { url: url.href, shortCircuit: true, format: format(at) };
      const now = pathToFileURL(path.join(ROOT, to));
      now.search = url.search;
      return { url: now.href, shortCircuit: true, format: format(at) };
    }
  },
  load(url, context, next) {
    if (url.startsWith("file:")) {
      const clean = new URL(url);
      clean.search = clean.hash = "";
      const at = fileURLToPath(clean);
      if (!real.exists(at)) {
        const to = moved(slash(path.relative(ROOT, at)));
        if (to) return { format: context.format || format(at), source: real.read(path.join(ROOT, to), "utf8"), shortCircuit: true };
      }
    }
    return next(url, context);
  },
});
const format = (file) => (file.endsWith(".cjs") ? "commonjs" : file.endsWith(".json") ? "json" : "module");
