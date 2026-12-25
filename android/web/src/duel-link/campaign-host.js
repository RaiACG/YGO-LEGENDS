// The roguelike run for the Godot screen. The campaign's own Python (game/core/mobile_backend.py) runs in this page as it
// does in the web client; this passes the player's taps to it, sends the screen that follows (campaign-screens.js), plays
// the run's duels through DuelHost and hands every save to Godot, which keeps it in a file.
//
// Received: {t:"run", action:"open", saves}   start, with the text of the last {t:"saves"}
//           {t:"run", action, value}          an item's or button's `send`
// Sent:     {t:"screen", ...}                 campaign-screens.js
//           {t:"saves", text}                 the save files to keep
//           {t:"note", text}                  why something was refused
//           {t:"run-duel", foe, own, boss}    a duel of the run begins, each side with its relics
//                                             (campaign-items.js); DuelHost's messages follow
//           {t:"look", cards}                 randomized cards: which real card's picture each one borrows
import { isBossRound } from "../campaign/run-shape.js";
import { campaignScreen } from "./campaign-screens.js";
import { relicItem } from "./campaign-items.js";
import { PLAYER } from "./duel-host.js";
import { duelRelics } from "./duel-relics.js";

const CPU = 1;
const START_PYTHON =
  "import sys\nsys.path[:0]=['/game/game','/game']\nimport game_path\ngame_path.install()\nimport mobile_backend, relics_dec25\nrelics_dec25.offers_by_hand=True";
const DISPATCH = "mobile_backend.dispatch(request_json)";
// Actions whose result is a list of cards to look at.
const OPEN_CARDS = {
  "peek-deck": "THEIR DECK",
  "xray-pack": "INSIDE THIS PACK",
};

// Engine answers hold 64-bit numbers, which JSON does not: "123n" stands for them (as in the web client's saves).
const encode = (answer) =>
  JSON.parse(
    JSON.stringify(answer, (_name, value) =>
      typeof value === "bigint" ? `${value}n` : value,
    ),
  );
const decode = (answer) =>
  JSON.parse(JSON.stringify(answer), (_name, value) =>
    typeof value === "string" && /^\d+n$/.test(value)
      ? BigInt(value.slice(0, -1))
      : value,
  );

export class CampaignHost {
  // startPython(): a started python-core.js with the campaign's files. content: content.json. host: the DuelHost.
  constructor({ startPython, content, host, send }) {
    this.startPython = startPython;
    this.content = content;
    this.host = host;
    this.send = send;
    this.dueling = false;
    this.queue = Promise.resolve();
    this.resetPage();
  }

  resetPage() {
    this.page = "";
    this.choice = {};
    this.opened = null;
  }

  receive(message) {
    this.queue = this.queue
      .then(() => this.act(message.action, message.value, message.saves))
      .catch((error) => this.refuse(error));
    return this.queue;
  }

  // Python's last line says what was wrong ("ValueError: Not enough coins.").
  refuse(error) {
    const lines = String(error?.message || error)
      .trim()
      .split("\n");
    this.send({
      t: "note",
      text: lines.at(-1).replace(/^[\w.]*(Error|Exception): /, ""),
    });
    if (this.state) this.show();
  }

  async act(action, value, saves) {
    // A second tap on the same opponent.
    if (this.dueling) return undefined;
    if (action === "open") return this.open(saves);
    if (action === "leave") return this.resetPage();
    if (action === "show") {
      this.page = value;
      this.opened = null;
      return this.show();
    }
    if (action === "choose-start") {
      this.choice = value;
      return this.show();
    }
    if (action === "continue") {
      this.resetPage();
      return this.state.run.stage === "duel" ? this.duel() : this.show();
    }
    if (action === "duel") {
      await this.command("choose", value);
      await this.command("begin");
      await this.save();
      return this.duel();
    }
    await this.perform(action, value);
    return this.show();
  }

  // One of the run's own actions, then the page that follows it.
  async perform(action, value) {
    const result = await this.command(action, value);
    if (OPEN_CARDS[action])
      this.opened = {
        title: OPEN_CARDS[action],
        cards: result.map((card) => card?.id ?? card),
        next: ["show", this.page],
      };
    if (action === "buy" && result?.length > 1)
      this.opened = {
        title: "NEW CARDS",
        cards: result,
        next: ["show", "shop"],
      };
    if (["new", "champion", "next-loop"].includes(action)) this.resetPage();
    await this.save();
  }

  async open(saves) {
    if (!this.python) {
      this.python = await this.startPython();
      if (saves) await this.python.restoreSaves(JSON.parse(saves));
      await this.python.run(START_PYTHON);
      await this.command("init");
    }
    this.resetPage();
    this.page = "start";
    this.show();
  }

  show() {
    this.send({
      t: "screen",
      ...campaignScreen({ ...this.state, content: this.content }, this),
    });
  }

  async save() {
    this.send({ t: "saves", text: await this.python.saves() });
  }

  // Runs an action in Python and keeps what it changed; returns its result.
  async command(action, value = null) {
    const answer = JSON.parse(
      await this.python.run(DISPATCH, {
        request_json: JSON.stringify({ action, value }),
      }),
    );
    if (answer.partial) Object.assign(this.state.run || {}, answer.runPatch);
    else this.state = answer;
    if (this.state.randomCards !== this.randomCards) await this.learnCards();
    return answer.result;
  }

  // The run's randomized cards join the rules engine and the screen's card list.
  async learnCards() {
    this.randomCards = this.state.randomCards;
    const { cards } = await this.command("random-cards");
    const { engine } = this.host;
    const look = {};
    for (const { card, script } of cards) {
      engine.cards.set(card.id, card);
      engine.data[card.id] = { ...card.data, race: BigInt(card.data.race) };
      engine.scripts[`c${card.id}.lua`] = script;
      look[card.id] = card.randomized?.art_from ?? 0;
    }
    if (cards.length) this.send({ t: "look", cards: look });
  }

  // --- duels ---

  // Begins the run's duel, or picks a saved one up where it stopped.
  duel() {
    const { run } = this.state;
    const duel = run.mobile_duel;
    const relicsOf = duelRelics(duel.passives);
    const person = (id, life, side) => {
      const { name, sprite } = this.content.characters[id];
      return {
        title: name,
        subtitle: `${life} LP`,
        life,
        picture: sprite,
        relics: relicsOf[side].map((key) => relicItem(this.content, key)),
      };
    };
    this.dueling = true;
    this.send({
      t: "run-duel",
      boss: isBossRound(run) && !run.encore_active,
      own: {
        ...person(run.character, duel.lp, PLAYER),
        all: [...duel.deck, ...duel.extra],
      },
      foe: { ...person(run.opponent, duel.enemyLP, CPU), all: [] },
    });
    this.host.startRun(duel, (duel.responses || []).map(decode), (answer) =>
      this.record(answer),
    );
  }

  // Every answer is kept, so that a closed app can pick the duel up; the file is written once a turn.
  record(answer) {
    const { turn } = this.host.engine;
    const newTurn = turn !== this.savedTurn;
    this.savedTurn = turn;
    this.queue = this.queue
      .then(async () => {
        await this.command("response", {
          response: encode(answer),
          checkpoint: newTurn,
        });
        if (newTurn) await this.save();
      })
      .catch((error) => console.error("Duel answer not kept:", error));
  }

  // Leaves the duel for later.
  async pause() {
    this.dueling = false;
    await this.queue;
    await this.command("duel-checkpoint");
    await this.save();
  }

  surrender() {
    if (this.dueling) this.finish(CPU);
  }

  // The duel is over: the campaign counts it, and the next screen waits for {action:"show"}.
  finish(winner) {
    this.dueling = false;
    const { engine } = this.host;
    const result = {
      winner,
      lp: engine.lp[PLAYER],
      reason: engine.finished?.reason ?? 0,
      events: engine.summary(),
    };
    this.queue = this.queue
      .then(async () => {
        await this.command("finish", result);
        this.resetPage();
        await this.save();
      })
      .catch((error) => this.refuse(error));
    return this.queue;
  }
}
