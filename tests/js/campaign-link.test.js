// The roguelike for the Godot screen (android/web/src/duel-link/campaign-host.js): the campaign's Python runs as it does
// in the app, a run is started, duelled, left and picked up again, and every page offers a way on.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { connectDuel } from "../../android/web/src/duel-link/connect-duel.js";

const WEB = new URL("../../android/web/", import.meta.url);
const START_TIME = 60000;
const nativeFetch = globalThis.fetch;
const readJson = async (name) =>
  JSON.parse(await readFile(new URL(`public/${name}`, WEB), "utf8"));

let screen, saves, duel, question, receive;

function hear(message) {
  if (message.t === "screen") screen = message;
  if (message.t === "saves") saves = message.text;
  if (message.t === "run-duel") duel = message;
  if (message.t === "ask") question = message;
}

const run = (action, value) => receive({ t: "run", action, value });
const until = (done) => vi.waitUntil(done, { timeout: START_TIME });
const press = (label) =>
  run(...screen.buttons.find((one) => one.label.startsWith(label)).send);

beforeAll(async () => {
  // Pyodide reads its files with fetch, which Node only offers for the network.
  globalThis.fetch = async (file) =>
    new Response(await readFile(String(file).split("?")[0]));
  receive = await connectDuel(
    readJson,
    hear,
    fileURLToPath(new URL("pyodide/", WEB)),
  );
  receive({ t: "run", action: "open", saves: null });
  await until(() => screen);
}, START_TIME);

afterAll(() => {
  globalThis.fetch = nativeFetch;
});

test(
  "a run starts, is duelled, left and picked up where it stopped",
  async () => {
    const [yours, others] = screen.sections;
    const [free] = yours.items;
    // Everyone still locked says how to unlock them.
    expect(others.items.length).toBeGreaterThan(0);
    for (const { unlock } of others.items) {
      expect(unlock.text).not.toMatch(/Win runs to meet/);
      expect(unlock.target).toBeGreaterThan(0);
    }
    run(...free.send);
    await until(() => screen.title === free.name.toUpperCase());
    press("START RUN");
    await until(() => screen.page === "deck");
    run("auto");
    run("show", "routes");
    await until(() => screen.title === "NEXT OPPONENT");
    run(...screen.sections[0].items[0].send);
    await until(() => question);
    // The strongest card of their deck stands behind a boss.
    expect(duel.foe.champion).toBeGreaterThan(0);
    const asked = question.title;
    receive({ t: "leave" });
    await until(() => JSON.parse(saves));

    duel = question = null;
    run("open");
    await until(() => screen.title === "CHOOSE YOUR DUELIST");
    press("CONTINUE");
    await until(() => duel && question);
    expect(question.title).toBe(asked);
  },
  START_TIME,
);

test(
  "giving up ends the run",
  async () => {
    receive({ t: "surrender" });
    run("show", "");
    await until(() => screen.title === "RUN OVER");
    expect(screen.buttons.at(-1).label).toBe("NEW RUN");
  },
  START_TIME,
);
