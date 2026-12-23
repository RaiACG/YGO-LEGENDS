// Vite: the dev server for the web client in android/web (npm run dev). Release builds still use tools/build_pwa.py
// and tools/build_android.py; run `python -B tools/build_android.py --sync-only` after changing game/ or data/.
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import { STYLES, buildStyles } from "./tools/build_styles.mjs";

// The vendored engine and Pyodide (android/web/vendor, android/web/pyodide) name source maps that were not vendored;
// drop those references so Vite does not log a missing-file error for each one.
export const vendoredSourceMaps = {
  name: "vendored-source-maps",
  enforce: "pre",
  load(id) {
    const file = id.split("?")[0];
    if (!/[\\/]android[\\/]web[\\/](vendor|pyodide)[\\/].*\.m?js$/.test(file))
      return null;
    return fs
      .readFileSync(file, "utf8")
      .replace(/\/\/# sourceMappingURL=\S+\s*$/m, "");
  },
};

// The stylesheets are compiled from android/web/styles: when the server starts, and again on every change there.
const styles = {
  name: "styles",
  apply: "serve",
  configureServer(server) {
    const compile = () => {
      try {
        buildStyles();
      } catch (error) {
        server.config.logger.error(String(error.message || error));
      }
    };
    compile();
    server.watcher.add(STYLES);
    server.watcher.on("change", (file) => {
      if (path.resolve(file).startsWith(STYLES)) compile();
    });
  },
};

export default defineConfig({
  root: "android/web",
  // Not in android/web/node_modules: everything in android/web ships.
  cacheDir: path.resolve("temp/vite"),
  plugins: [vendoredSourceMaps, styles],
  // The client is served as-is: no npm dependencies to pre-bundle, and its vendored files load at runtime.
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { port: 5173, open: false },
});
