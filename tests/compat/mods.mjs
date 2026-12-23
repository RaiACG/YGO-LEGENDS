// Do old mods still work? Each mod (a ZIP or a mod folder) is loaded into the reference version of the game (main before
// the move) and into this one with each version's own mod loader code. Everything the mod changes must come out the same:
// data, cards, packs, engine data, card scripts, texts and the mod files the campaign's Python reads. Then the campaign
// is started with the mod installed as in the app (/game) and plays a run in both (play.py), which must also be the same.
//
//   runtime/ai/node.exe tests/compat/mods.mjs <reference checkout> <mod.zip or folder>...
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual, promisify } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [, , reference, ...given] = process.argv;
const WORK = path.join(ROOT, "temp/compat-mods");
const python = process.env.PYTHON || "python";
const run = promisify(execFile);

async function game(root) {
  const web = path.join(root, "android/web");
  const at = (...places) => places.map((p) => path.join(web, p)).find((p) => fs.existsSync(p));
  const load = (name) => import(pathToFileURL(at(`src/mods/${name}`, name)));
  const json = (name) => fs.readFileSync(at(`public/${name}`, name), "utf8");
  return {
    merge: await load("mod-merge.js"),
    format: await load("mod-format.js"),
    zip: await load("mod-zip.js"),
    text: { files: json("campaign-files.json"), content: json("content.json"), engine: json("engine-data.json"), scripts: json("scripts.json"), language: json("i18n/fr.json") },
  };
}
const walk = (dir, at = "") =>
  fs.readdirSync(path.join(dir, at), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(dir, path.posix.join(at, e.name)) : [path.posix.join(at, e.name)],
  );
async function filesOf(g, mod) {
  if (fs.statSync(mod).isDirectory()) return new Map(walk(mod).map((f) => [f, new Uint8Array(fs.readFileSync(path.join(mod, f)))]));
  return g.zip.readZip(new Uint8Array(fs.readFileSync(mod)));
}
async function install(g, mod) {
  const files = await filesOf(g, mod);
  const manifest = g.format.readJSON(files, "mod.json");
  const mods = [{ id: manifest.id, manifest, trusted: true, files }];
  const problems = [];
  const out = Object.fromEntries(Object.entries(g.text).map(([k, v]) => [k, JSON.parse(v)]));
  g.merge.patchCampaign(out.files, mods, problems);
  g.merge.patchContent(out.content, mods, problems);
  g.merge.patchEngineData(out.engine, mods);
  g.merge.patchScripts(out.scripts, mods);
  g.merge.patchLanguage(out.language, "fr", mods);
  return { name: manifest.name, version: manifest.version, out, problems };
}
// What the campaign is started from in the app: /game with the files as campaign-files.json lays them out.
async function play(files, folder) {
  fs.rmSync(folder, { recursive: true, force: true });
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(folder, "game", name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  fs.mkdirSync(path.join(folder, "saves"));
  const out = path.join(folder, "out.json");
  await run(python, ["-B", "-X", "utf8", path.join(ROOT, "tests/compat/play.py"), path.join(folder, "game"), path.join(folder, "saves"), out, "--new", "0", "--duels", "2"], { cwd: folder, maxBuffer: 1 << 26 });
  return JSON.parse(fs.readFileSync(out, "utf8"));
}
const parsed = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};
const code = (name) => name.endsWith(".py") && !name.startsWith("mods/");
let bad = 0;
const check = (label, a, b) => {
  if (isDeepStrictEqual(a, b)) return true;
  bad++;
  const keys = a && b && typeof a === "object" ? [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !isDeepStrictEqual(a[k], b[k])) : [];
  console.log(`   DIFFERS ${label}: ${keys.length ? keys.slice(0, 8).join(", ") : `${String(a).slice(0, 120)} -> ${String(b).slice(0, 120)}`}`);
  return false;
};
const old = await game(path.resolve(reference)), now = await game(ROOT);
// The card scripts and data the mods build on.
for (const k of ["content", "engine", "scripts", "language"]) check(`the game's own ${k}`, JSON.parse(old.text[k]), JSON.parse(now.text[k]));
const cases = [null, ...given];
const one = async (mod, i) => {
  const [a, b] = mod ? await Promise.all([install(old, mod), install(now, mod)]) : [old, now].map((g) => ({ name: "(no mod)", version: "", out: { files: JSON.parse(g.text.files) }, problems: [] }));
  const before = bad;
  const data = (files) => Object.fromEntries(Object.entries(files).filter(([k]) => !code(k)).map(([k, v]) => [k, parsed(v)]));
  const lines = [];
  check(`${a.name}: campaign files`, data(a.out.files), data(b.out.files));
  for (const k of ["content", "engine", "scripts", "language"]) if (mod) check(`${a.name}: ${k}`, a.out[k], b.out[k]);
  check(`${a.name}: problems shown`, a.problems, b.problems);
  const [x, y] = await Promise.all([play(a.out.files, path.join(WORK, `${i}-reference`)), play(b.out.files, path.join(WORK, `${i}-this`))]);
  check(`${a.name}: the run played`, x, y);
  const own = JSON.parse(old.text.files);
  const changed = Object.keys(a.out.files).filter((k) => a.out.files[k] !== own[k]).length;
  const errors = x.log.filter((l) => typeof l[2] === "string" && l[2].startsWith("error")).length;
  console.log(`${bad === before ? "same   " : "DIFFERS"} ${a.name} ${a.version}: changes ${changed} campaign files, ${a.problems.length} problems, ${x.log.length} answers${errors ? `, ${errors} errors in both` : ""}`, ...lines);
};
for (let i = 0; i < cases.length; i += 3) await Promise.all(cases.slice(i, i + 3).map((m, j) => one(m, i + j)));
console.log(bad ? `${bad} differences` : `all ${given.length} mods work the same`);
process.exitCode = bad ? 1 : 0;
