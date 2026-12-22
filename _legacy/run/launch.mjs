// Runs one archived test by its old path (see old-layout.mjs).
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const [, , file, ...rest] = process.argv;
const at = path.resolve(file);
process.argv = [process.argv[0], at, ...rest];
if (at.endsWith(".cjs")) createRequire(pathToFileURL(at))(at);
else await import(pathToFileURL(at).href);
