// Is the moved client the same program? Compares every JS module with its version in another commit as syntax trees, so
// formatting never counts, and lists what is left: import paths, other text, or real code.
//   runtime/ai/node.exe tools/reorganize/same_code.mjs <old commit>
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseAst } from "vite";
const old = process.argv[2] || "1ecf159c";
const git = (...a) => execFileSync("git", a, { maxBuffer: 1 << 30 }).toString("utf8");
const list = git("ls-tree", "-r", "--name-only", old).split("\n");
const now = git("ls-files").split("\n");
const byName = new Map(now.filter((f) => /^android\/web\/(src\/|public\/[^/]+\.js$|mobile\.js|[^/]+\.js$)/.test(f) && f.endsWith(".js")).map((f) => [path.basename(f), f]));
const JUNK = new Set(["start", "end", "loc", "range", "raw", "rawValue"]);
const strip = (node, texts) => {
  if (Array.isArray(node)) return node.map((n) => strip(n, texts));
  if (!node || typeof node !== "object") return typeof node === "bigint" ? String(node) : node;
  if (node instanceof RegExp) return String(node);
  // Prettier drops parentheses and empty statements; neither changes the program.
  if (node.type === "ParenthesizedExpression") return strip(node.expression, texts);
  // a && (b && c) and (a && b) && c are one chain.
  if (node.type === "LogicalExpression") {
    const chain = (n) => (n.type === "ParenthesizedExpression" ? chain(n.expression) : n.type === "LogicalExpression" && n.operator === node.operator ? [...chain(n.left), ...chain(n.right)] : [strip(n, texts)]);
    return { type: "Logical", operator: node.operator, parts: chain(node) };
  }
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (JUNK.has(k)) continue;
    if (Array.isArray(v) && k === "body") out[k] = strip(v.filter((n) => n?.type !== "EmptyStatement"), texts);
    else out[k] = strip(v, texts);
  }
  // {a:1} and {"a":1} are one key.
  if ((node.type === "Property" || node.type === "MethodDefinition") && !node.computed && out.key?.type === "Literal") out.key = { type: "Identifier", name: String(out.key.value) };
  if ((node.type === "Property" || node.type === "MethodDefinition") && !node.computed && out.key?.type === "Identifier") out.key = { k: out.key.name };
  if (/^(Import|Export)/.test(node.type) && out.source) out.source = path.basename(out.source.value || "");
  if (node.type === "ImportExpression" && out.source?.value) out.source = path.basename(out.source.value);
  if (node.type === "IfStatement" || node.type?.startsWith("For") || node.type === "WhileStatement") for (const k of ["consequent", "alternate", "body"]) if (out[k]?.type === "BlockStatement" && out[k].body.length === 1 && !/Declaration/.test(out[k].body[0].type)) out[k] = out[k].body[0];
  return out;
};
const diffs = (a, b, at, out) => {
  if (out.length > 20) return;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") {
    if (a !== b) out.push([at, a, b]);
    return;
  }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffs(a[k], b[k], at + "." + k, out);
};
let same = 0, changed = [], gone = [];
for (const f of list.filter((f) => /^android\/web\/[^/]+\.js$/.test(f))) {
  const to = byName.get(path.basename(f));
  if (!to) { gone.push(f); continue; }
  const A = strip(parseAst(git("show", `${old}:${f}`).replace(/^\uFEFF/, "")).body), B = strip(parseAst(fs.readFileSync(to, "utf8").replace(/^\uFEFF/, "")).body);
  const out = [];
  diffs(A, B, "", out);
  if (!out.length) same++;
  else changed.push([to, out]);
}
console.log(`${same} modules are the same program, ${changed.length} differ, ${gone.length} gone ${gone.join(" ")}`);
const show = (v) => (v === undefined ? "-" : JSON.stringify(v)).slice(0, 160);
for (const [f, out] of changed) {
  console.log(f + (out.length > 20 ? " (many)" : ""));
  for (const [at, a, b] of out.slice(0, 6)) console.log(`   ${at.slice(-50)}: ${show(a)} -> ${show(b)}`);
}
