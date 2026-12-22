// Bundles the client's JavaScript for a release: the ~280 modules under src/ become a few files, so the app opens with a
// few requests instead of one per module.
//
//   runtime/ai/node.exe tools/bundle_client.mjs <folder>
//
// The folder is a release as the build scripts lay it out (tools/client_bundle.py calls this last, after their patches to
// mobile.js, engine.js and the rest, which work on the modules). The entry files keep their names (mobile.js, pwa.js,
// web-boot.js...), new files are named client-*.js next to them, and src/ is removed. Nothing else is touched: pictures,
// sounds, stylesheets and data keep the paths mods and the offline worker know. Pyodide and the duel engine stay as they
// are, since they find their own files next to themselves.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "vite";

const folder = path.resolve(process.argv[2] || "");
if (!process.argv[2] || !fs.existsSync(path.join(folder, "mobile.js")))
  throw Error("Name the release folder (it must hold mobile.js).");
const ENTRIES = ["mobile", "pwa", "web-boot", "bundle-boot"];
const VENDORED = ["pyodide", "vendor"];
const input = Object.fromEntries(
  ENTRIES.filter((n) => fs.existsSync(path.join(folder, `${n}.js`))).map((n) => [n, path.join(folder, `${n}.js`)]),
);

const vendored = {
  name: "vendored",
  enforce: "pre",
  resolveId(source, importer) {
    if (!importer || !/^\.\.?\//.test(source)) return null;
    const file = path.resolve(path.dirname(importer.split("?")[0]), source);
    const top = path.relative(folder, file).split(path.sep)[0];
    return VENDORED.includes(top) ? { id: file, external: "relative" } : null;
  },
};
const output = {
  entryFileNames: "[name].js",
  // Beside mobile.js, not in a folder: a module's import.meta.url then still names the app's root.
  chunkFileNames: "client-[name]-[hash].js",
  assetFileNames: "client-[name]-[hash][extname]",
  // Modules run in the order they did unbundled.
  strictExecutionOrder: true,
  // Only whitespace and comments go: function names stay readable in the error reports players send.
  minify: { compress: false, mangle: false, codegen: { removeWhitespace: true } },
};
const out = fs.mkdtempSync(path.join(os.tmpdir(), "ygo-client-"));
try {
  await build({
    configFile: false,
    root: folder,
    base: "./",
    publicDir: false,
    logLevel: "warn",
    plugins: [vendored],
    worker: {
      format: "es",
      plugins: () => [vendored],
      rolldownOptions: { output: { ...output, entryFileNames: "client-[name]-[hash].js" } },
    },
    build: {
      outDir: out,
      emptyOutDir: true,
      // As written: the client already avoids syntax its oldest WebView lacks.
      target: "esnext",
      minify: false,
      modulePreload: false,
      assetsInlineLimit: 0,
      assetsDir: "",
      reportCompressedSize: false,
      rolldownOptions: { input, output, preserveEntrySignatures: "strict", treeshake: { moduleSideEffects: true } },
    },
  });
  const made = fs.readdirSync(out);
  for (const name of Object.keys(input)) if (!made.includes(`${name}.js`)) throw Error(`${name}.js was not built`);
  for (const name of made) fs.copyFileSync(path.join(out, name), path.join(folder, name));
  fs.rmSync(path.join(folder, "src"), { recursive: true });
  const kb = (n) => Math.round(fs.statSync(path.join(folder, n)).size / 1024);
  console.log(`Client bundled: ${made.map((n) => `${n} ${kb(n)} KB`).join(", ")}`);
} finally {
  fs.rmSync(out, { recursive: true, force: true });
}
