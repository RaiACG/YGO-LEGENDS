// The roguelike run for the Godot screen. The campaign's own Python (game/core/mobile_backend.py) runs in this page as it
// does in the web client; this passes the player's taps to it, sends the screen that follows (campaign-screens.js), plays
// the run's duels through DuelHost and hands every save to Godot, which keeps it in a file.
//
// Received: {t:"run", action:"prepare", saves, duelists}
//                                             the same as "open" but shows nothing: the screen sends it from its menu
//           {t:"run", action:"open", saves, duelists}
//                                             start, with the text of the last {t:"saves"}; duelists: where the
//                                             downloaded duelists are ({texts, pictures}), which open the journey
//                                             through all eras (all-eras.js), or null
//           {t:"run", action, value}          an item's or button's `send`
// Sent:     {t:"screen", ...}                 campaign-screens.js
//           {t:"saves", text}                 the save files to keep
//           {t:"note", text}                  why something was refused
//           {t:"run-duel", foe, own, boss, first, resumed}    a duel of the run begins, each side with its relics,
//                                     the CPU's after its curses on the player;
//                                     first: who begins, 0 or 1; resumed: it goes on where it was left;
//                                     foe.champion: the card with the most ATK of the CPU's deck
//                                             (campaign-items.js); DuelHost's messages follow
//           {t:"legacy", rarities}            the rarities the player gave to legacy cards ({card id: rarity})
//           {t:"look", cards}                 randomized cards: which real card's picture each one borrows
import { isBossRound } from "../campaign/run-shape.js";
import { eraRules, joinEras, showEras } from "./all-eras.js";
import { campaignScreen, NO_ORDER } from "./campaign-screens.js";
import { CardFinder } from "./card-finder.js";
import { curseItem, relicItem } from "./campaign-items.js";
import { afterChange } from "./own-duelist-screens.js";
import { buildsOf, dressOwn } from "./own-duelist.js";
import { PLAYER } from "./duel-host.js";
import { duelRelics } from "./duel-relics.js";
import { isRival } from "./run-marks.js";

const CPU = 1;
const START_PYTHON =
  "import sys\nsys.path[:0]=['/game/game','/game']\nimport game_path\ngame_path.install()\nimport mobile_backend, relics_dec25\nrelics_dec25.offers_by_hand=True";
// What the screens show of the mods' duelists, packs and relics (the web client's mod_hooks.ui_content_json also writes
// every relic's Lua, which takes seconds).
const MOD_CONTENT = `
import json, content, mod_hooks
json.dumps(dict(characters=content.CHARACTERS, playable=mod_hooks.display_order(content), packs=content.PACKS,
    artifacts=content.ARTIFACTS, curses=content.CURSES))`;
const WARM_UP = "import relic_affinity\nrelic_affinity.warm_up()";
const STARTS = { prepare: true, open: true };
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

// The pages about duelists rather than the run, where the player's own one looks as it is now.
const BEFORE_RUN = /^(start|records|own|duelist:)/;
const ORDER_ACTIONS = ["order-find", "order-more", "order-toggle"];

// The order page after a search, after a card went in or out, or with more of the cards found.
function changedOrder(order, action, value) {
  if (action === "order-find")
    return { ...order, find: value, shown: NO_ORDER.shown };
  if (action === "order-more") return { ...order, shown: value };
  const { cards } = order;
  return {
    ...order,
    cards: cards.includes(value)
      ? cards.filter((id) => id !== value)
      : [...cards, value],
  };
}

export class CampaignHost {
  // startPython(files): a started python-core.js with these campaign files. readJson(name): one of the game's data files,
  // or of the player's with its whole path. content: content.json. host: the DuelHost.
  constructor({ startPython, readJson, content, host, send }) {
    this.startPython = startPython;
    this.readJson = readJson;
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
    this.order = NO_ORDER;
    this.opened = null;
  }

  receive(message) {
    this.queue = this.queue
      .then(() =>
        message.action in STARTS
          ? this[message.action](message)
          : this.act(message.action, message.value),
      )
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

  async act(action, value) {
    // A second tap on the same opponent.
    if (this.dueling) return undefined;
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
    if (ORDER_ACTIONS.includes(action)) {
      this.order = changedOrder(this.order, action, value);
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
    if (action === "own-name")
      await this.perform("own-duelist", { name: value });
    else await this.perform(action, value);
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
    if (action === "pick-cards") {
      this.opened = {
        title: "NEW CARDS",
        cards: result,
        next: ["show", "shop"],
      };
      this.order = NO_ORDER;
    }
    if (action === "legacy-keep")
      this.opened = {
        title: "NEW LEGACY CARDS",
        cards: result,
        next: this.state.profile.legacy.picks
          ? ["show", "legacy-keep"]
          : ["show", "legacy"],
      };
    if (action === "own-duelist") this.page = afterChange(value);
    if (["new", "champion", "next-loop"].includes(action)) this.resetPage();
    await this.save();
  }

  // Starts the campaign; again when the player has downloaded the duelists since.
  async open(message) {
    await this.prepare(message);
    this.resetPage();
    this.page = "start";
    this.show();
  }

  async prepare({ saves, duelists }) {
    if (!this.python || (duelists && !this.mods)) {
      const files = await this.readJson("campaign-files.json");
      if (duelists) await this.addDuelists(files, duelists);
      this.python = await this.startPython(files);
      if (saves) await this.python.restoreSaves(JSON.parse(saves));
      await this.python.run(START_PYTHON);
      if (duelists) await this.showDuelists(duelists);
      await this.command("init");
      this.finder = new CardFinder(this.content.cards);
      await this.python.run(WARM_UP);
    }
  }

  async addDuelists(files, { texts }) {
    const [library, { cards }] = await Promise.all([
      this.readJson(texts),
      this.readJson("all-cards.json"),
    ]);
    this.mods = joinEras(files, library, cards);
  }

  async showDuelists({ pictures }) {
    const built = JSON.parse(await this.python.run(MOD_CONTENT));
    showEras(this.content, this.mods, built, pictures);
    const { cards, data, scripts } = eraRules(
      this.host.engine,
      this.content,
      this.mods,
    );
    this.learn(cards, data);
    this.runScripts = scripts;
  }

  show() {
    const { run, profile } = this.state;
    const now = BEFORE_RUN.test(this.page) || !run?.own_build;
    dressOwn(this.content, now ? buildsOf(profile).build : run.own_build);
    this.send({
      t: "screen",
      ...campaignScreen(
        {
          ...this.state,
          content: this.content,
          finder: this.finder,
          allEras: !!this.mods,
        },
        this,
      ),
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
    this.tellRarities();
    if (this.state.randomCards !== this.randomCards) await this.learnCards();
    return answer.result;
  }

  // Tells the screen the rarities of the legacy cards when they have changed.
  tellRarities() {
    const chosen = Object.entries(this.state.profile.legacy?.rarities ?? {});
    const text = JSON.stringify(chosen);
    if (text === this.rarities) return;
    this.rarities = text;
    const rarities = chosen.map(([id, { shown }]) => [id, shown]);
    this.send({ t: "legacy", rarities: Object.fromEntries(rarities) });
  }

  // The run's randomized cards join the rules engine and the screen's card list.
  async learnCards() {
    this.randomCards = this.state.randomCards;
    const { cards } = await this.command("random-cards");
    const { engine } = this.host;
    const look = {};
    this.learn(
      cards.map(({ card }) => card),
      Object.fromEntries(cards.map(({ card }) => [card.id, card.data])),
    );
    for (const { card, script } of cards) {
      engine.scripts[`c${card.id}.lua`] = script;
      look[card.id] = card.randomized?.art_from ?? 0;
    }
    if (cards.length) this.send({ t: "look", cards: look });
  }

  // Cards new to the rules engine. data: {card id: its numbers}.
  learn(cards, data) {
    const { engine } = this.host;
    for (const card of cards) engine.cards.set(card.id, card);
    for (const [id, numbers] of Object.entries(data))
      engine.data[id] = { ...numbers, race: BigInt(numbers.race) };
  }

  // --- duels ---

  // The downloaded duelists' rules count in the run's duels only.
  useScripts(scripts) {
    if (!scripts) return;
    const { engine } = this.host;
    this.usualScripts ??= Object.fromEntries(
      Object.keys(scripts).map((name) => [name, engine.scripts[name]]),
    );
    Object.assign(engine.scripts, scripts);
  }

  // Begins the run's duel, or picks a saved one up where it stopped.
  duel() {
    const { run } = this.state;
    const duel = run.mobile_duel;
    const relicsOf = duelRelics(duel.passives);
    if (run.own_build) dressOwn(this.content, run.own_build);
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
    const curses = (run.curses || []).map((key) =>
      curseItem(this.content, key, run.challenge_level || 0),
    );
    const foe = person(run.opponent, duel.enemyLP, CPU);
    const own = person(run.character, duel.lp, PLAYER);
    const { title } = run.own_build ?? {};
    this.dueling = true;
    this.useScripts(this.runScripts);
    this.send({
      t: "run-duel",
      boss: isBossRound(run) && !run.encore_active,
      first: run.first_player ?? PLAYER,
      resumed: !!duel.responses?.length,
      own: {
        ...own,
        ...(title && { subtitle: `${title} · ${own.subtitle}` }),
        all: [...duel.deck, ...duel.extra],
      },
      foe: {
        ...foe,
        subtitle: [
          ...(isRival(run, run.opponent) ? ["YOUR RIVAL"] : []),
          foe.subtitle,
          ...curses.map(({ name }) => name),
        ].join(" · "),
        relics: [...curses, ...foe.relics],
        champion: this.strongest([...duel.enemy, ...duel.enemyExtra]),
        all: [],
      },
    });
    this.host.startRun(duel, (duel.responses || []).map(decode), (answer) =>
      this.record(answer),
    );
  }

  // The card with the most ATK of a deck: it looms behind a boss who steps up.
  strongest(deck) {
    const attack = (id) => this.host.engine.data[id]?.attack ?? 0;
    return deck.reduce(
      (best, id) => (attack(id) > attack(best) ? id : best),
      0,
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
    this.useScripts(this.usualScripts);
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
    this.useScripts(this.usualScripts);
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
