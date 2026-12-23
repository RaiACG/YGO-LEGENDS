// The relic site's weight calculator worker (user, Dec 23): starts Pyodide, writes the live game's Python files
// (game-files.json, copied from the live webapp's campaign-files.json by tools/build_relic_site.py) and shop_odds.py,
// then answers each {id, spec} with {id, result} (shop_odds.odds JSON) or {id, error}.
import { loadPyodide } from "./pyodide/pyodide.esm.js";

let ready = null;
// A module worker drops messages posted before it finished loading: the page waits for this one.
postMessage({ hello: true });

async function start() {
  const say = (step) => postMessage({ step });
  say("Loading Python");
  const py = await loadPyodide({ indexURL: new URL("./pyodide/", import.meta.url).href });
  say("Loading the game's files");
  const [files, odds] = await Promise.all([
    fetch("game-files.json").then((r) => r.json()),
    fetch("shop_odds.py").then((r) => r.text()),
  ]);
  const write = (path, text) => {
    py.FS.mkdirTree(path.slice(0, path.lastIndexOf("/")));
    py.FS.writeFile(path, text);
  };
  for (const [name, text] of Object.entries(files)) write("/game/" + name, text);
  write("/site/shop_odds.py", odds);
  for (const dir of ["/game/saves", "/game/runtime"]) py.FS.mkdirTree(dir);
  say("Starting the game's code");
  await py.runPythonAsync(`
import os, sys
os.chdir("/game")
if os.path.isfile("/game/game/game_path.py"):
    sys.path.insert(0, "/game/game")
    import game_path
    game_path.install()
else:
    sys.path.insert(0, "/game")
sys.path.insert(0, "/site")
import shop_odds
`);
  say("");
  return py;
}

onmessage = async ({ data: { id, spec } }) => {
  try {
    ready ||= start();
    const py = await ready;
    py.globals.set("spec_json", JSON.stringify(spec));
    const result = await py.runPythonAsync("shop_odds.odds(spec_json)");
    postMessage({ id, result: JSON.parse(result) });
  } catch (error) {
    // A failed start is tried again on the next request; a failed calculation keeps the started Python.
    ready = ready && (await ready.then(() => ready, () => null));
    postMessage({ id, error: String(error?.message || error).split("\n").slice(-3).join("\n") });
  }
};
