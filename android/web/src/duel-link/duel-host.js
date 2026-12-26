// Runs one duel for a screen that is not this page: the Godot duel screen (android/godot). It owns the rules engine and
// the CPU (engine/duel.js) and talks in plain JSON: what happened, the board as the player may see it, and what the
// player can choose. The transport is socket-link.js; tests call it directly.
//
// Sent:     {t:"step", events, state}   what happened since the last step, then the board after it.
//                                       Moves carry why, chains effect (what the card does), summons arrows and a Pendulum Summon opens with its scales
//           {t:"ask", id, kind, title, options, min, max, cancel, relic}
//                                       relic (also on options): the player's relic behind it, if any
//                                       whyCaption, why, whyFoe, whyCode: what a "chain" answers to, and its
//                                       options' name, what and text: what each effect does (ask-context.js)
//                                       pendulum: why a "command" offers no Pendulum Summon with both scales set
//                                       card: what is chosen for ({code, name, text}); undo: the move can be taken
//                                       back; sheet: all its cards on one sheet; live: every tap is an answer.
//                                       Options are then on (number among the chosen) or off (not now)
//           {t:"over", winner}          0 = player, 1 = CPU, else a draw
// Received: {t:"answer", id, picks}     indices into options, or null to cancel or decline; sure: the player has read
//                                       what the effect does
//           {t:"undo", id}              takes back the move the question belongs to (open-move.js)
//           {t:"chains", mode}          "auto" (chain-windows.js), "on" or "off": when to offer cards that could be activated
import { M, R, I, B, L } from "../engine/duel.js";
import { shuffleCPUDeck } from "../ai/cpu-deck-model.js";
import { extraDeckPlay } from "../ai/pilots/extra-deck-play.js";
import { Pilot } from "../ai/pilots/pilot.js";
import { OcgAttribute, OcgRace } from "../../vendor/package/dist/index.js";
import { AskContext } from "./ask-context.js";
import { CardPicks } from "./card-picks.js";
import { ChainWindows } from "./chain-windows.js";
import { CPU_BEGINS, hiddenTurns } from "./coin-toss.js";
import { OpenMove, needsMaterials, wantedCard } from "./open-move.js";
import { pendulumAdvice } from "./pendulum-advice.js";
import { actingRelic, optionRelic, relicByHand } from "./duel-relics.js";

export const PLAYER = 0;
const CPU = 1;
const START_LP = 8000;
const HAND_SIZE = 5;
const SELECTION_HINT = 3; // HINT_SELECTMSG in constant.lua
const FACE_UP = 5; // OcgPosition.FACEUP
// Why a card left its place, as the screen tells it apart: [the engine's reason, the event's word]. The first that fits.
const MOVE_REASONS = [
  [0x8, "material"],
  [0x2, "tribute"],
  [0x1, "destroyed"],
];
// Overlay units (Xyz materials) carry this bit on top of their monster's location.
const OVERLAY = 0x80;
const TYPE_MONSTER = 0x1;
// The outer Spell & Trap Zones, where the scales lie.
const PENDULUM_ZONES = [0, 4];
const HIDDEN_LOCATIONS = L.HAND | L.DECK | L.EXTRA;

const IDLE_ACTIONS = {
  [I.SELECT_SUMMON]: "summon",
  [I.SELECT_SPECIAL_SUMMON]: "special",
  [I.SELECT_MONSTER_SET]: "set",
  [I.SELECT_SPELL_SET]: "set",
  [I.SELECT_ACTIVATE]: "activate",
  [I.SELECT_POS_CHANGE]: "position",
  [I.TO_BP]: "battle-phase",
  [I.TO_EP]: "end-turn",
};
// The engine's text for placing a Pendulum Monster in a Pendulum Zone.
const PENDULUM_ACTIVATION = 1160;
const BATTLE_ACTIONS = {
  [B.SELECT_BATTLE]: "attack",
  [B.SELECT_CHAIN]: "activate",
  [B.TO_M2]: "main-2",
  [B.TO_EP]: "end-turn",
};
// The lists an idle or battle prompt's response index points into.
const IDLE_LISTS = {
  [I.SELECT_SUMMON]: "summons",
  [I.SELECT_SPECIAL_SUMMON]: "special_summons",
  [I.SELECT_MONSTER_SET]: "monster_sets",
  [I.SELECT_SPELL_SET]: "spell_sets",
  [I.SELECT_ACTIVATE]: "activates",
  [I.SELECT_POS_CHANGE]: "pos_changes",
};
const BATTLE_LISTS = {
  [B.SELECT_BATTLE]: "attacks",
  [B.SELECT_CHAIN]: "chains",
};
// Engine messages with nothing for the screen to show beyond their name.
const PLAIN_EVENTS = {
  [M.CHAIN_END]: "chain-end",
  [M.SUMMONED]: "summoned",
  [M.SPSUMMONED]: "summoned",
  [M.FLIPSUMMONED]: "summoned",
  [M.ATTACK_DISABLED]: "attack-stopped",
};
const LIFE_EVENTS = {
  [M.DAMAGE]: "damage",
  [M.RECOVER]: "recover",
  [M.PAY_LPCOST]: "pay",
};
const SUMMON_EVENTS = {
  [M.SUMMONING]: "normal",
  [M.SPSUMMONING]: "special",
  [M.FLIPSUMMONING]: "flip",
};

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
const cardPlace = (card) => ({
  p: card.controller,
  l: card.location,
  s: card.sequence,
});

// The place of an option that belongs to no card on the table.
const NOWHERE = { p: PLAYER, l: 0, s: 0 };

export class DuelHost {
  // engine: an initialised MobileDuel. send: called with every message for the screen.
  constructor(engine, send) {
    this.engine = engine;
    this.send = send;
    this.events = [];
    this.askId = 0;
    this.chains = "auto";
    this.pilot = null;
    this.move = null; // what the player is about to do (open-move.js)
    this.picks = null; // cards chosen one at a time (card-picks.js)
    this.given = []; // every answer of the duel
    this.replaying = false;
    this.windows = new ChainWindows(engine);
    this.context = new AskContext(engine, (card) => {
      const code = this.seenCode({ position: 0, ...card });
      return code ? engine.name(code) : "";
    });
    const read = engine.onMessage.bind(engine);
    engine.onMessage = (message) => {
      if (this.replaying) return read(message);
      this.openPendulum(message);
      const event = this.event(message);
      if (event) this.events.push(event);
      const result = read(message);
      this.context.watch(message);
      this.windows.watch(message);
      if (this.move) this.move.watch(message);
      else this.consult((pilot) => pilot.watch(message));
      return result;
    };
  }

  // Plan: the CPU deck's own plan (ai/pilots/plans.js), or null to leave its duel to the general CPU. first: who begins.
  start(player, cpu, seed = Date.now() >>> 0, Plan = null, first = PLAYER) {
    this.pilot = Plan && new Pilot(Plan, this.engine, CPU, cpu);
    this.engine.humanSeats = [];
    this.open(
      shuffleCPUDeck(player.main, seed, 0),
      shuffleCPUDeck(cpu.main, seed, 1),
      START_LP,
      START_LP,
      HAND_SIZE,
      seed,
      player.extra,
      cpu.extra,
      first === CPU ? CPU_BEGINS : "",
    );
    this.begin();
  }

  // A duel of the roguelike run (mobile_backend.py "begin"): its own decks, Life Points, relics and rules. answers: those
  // given before the app was closed. record(answer) is called with every new one, the CPU's too.
  startRun(duel, answers, record) {
    this.pilot = null;
    this.engine.humanSeats = [PLAYER];
    this.open(
      duel.deck,
      duel.enemy,
      duel.lp,
      duel.enemyLP,
      duel.draw,
      duel.seed,
      duel.extra,
      duel.enemyExtra,
      duel.passives,
      duel.enemyDraw ?? HAND_SIZE,
      null,
      duel.rules ?? null,
    );
    for (const answer of answers) this.engine.respond(answer);
    this.given = [...answers];
    if (answers.length) this.events = [];
    this.begin(record);
  }

  // Starts the engine's duel; the same arguments and answers lead to the same duel again.
  open(...duel) {
    this.duel = duel;
    this.given = [];
    this.events = [];
    this.turns = 0;
    this.pendulumTurn = 0;
    this.move = null;
    this.picks = null;
    this.engine.start(...duel);
  }

  begin(record = null) {
    this.record = record;
    this.engine.replayRecord = null;
    this.advance();
  }

  respond(answer) {
    // The engine gives no hint for the choice of an attack's target. Its other hints arrive while it goes on.
    const attacking =
      answer.type === R.SELECT_BATTLECMD && answer.action === B.SELECT_BATTLE;
    this.hint = attacking ? "Choose what to attack" : "";
    if (answer.type === R.SELECT_IDLECMD) this.scales = this.usedScales(answer);
    const { player } = this.engine.pending;
    this.engine.respond(answer);
    this.given.push(answer);
    this.move?.answers(player, answer);
    if (this.move) this.move.unsaved.push(answer);
    else this.record?.(answer);
  }

  // --- taking a move back ---

  // Where the duel stands, for restore().
  mark() {
    const { hint, scales, turns, pendulumTurn, picks } = this;
    return {
      answers: this.given.length,
      events: this.events.length,
      kept: { hint, scales, turns, pendulumTurn, picks },
      cause: this.context.cause,
      windows: { last: this.windows.last, offered: this.windows.offered },
    };
  }

  // Brings the duel back to a mark: the engine cannot go back, so it plays the answers up to there once more.
  restore(mark) {
    this.given.length = mark.answers;
    this.events.length = mark.events;
    Object.assign(this, mark.kept);
    this.context.cause = mark.cause;
    Object.assign(this.windows, mark.windows);
    this.replaying = true;
    try {
      this.engine.destroy();
      this.engine.start(...this.duel);
      this.engine.replayRecord = null;
      for (const answer of this.given) this.engine.respond(answer);
    } finally {
      this.replaying = false;
    }
  }

  takeBack() {
    const { start } = this.move;
    this.move = null;
    this.restore(start);
    this.advance();
  }

  // The move counts from now on: its answers are kept and the screen shows it.
  cast() {
    const { move } = this;
    this.move = null;
    for (const answer of move.unsaved) this.record?.(answer);
    for (const message of move.unheard)
      this.consult((pilot) => pilot.watch(message));
  }

  // Asks about the open move itself where the engine does not: whether the cards it was given are the right ones, and
  // whether to use an effect that left nothing to choose. Returns whether it asked.
  askAboutMove(prompt) {
    const { move, picks } = this;
    if (picks && !(prompt && this.goesOn(prompt))) {
      this.sendOwnAsk(this.pickMessage(picks, true), (chosen) =>
        chosen ? this.changePick(chosen[0]) : this.keepPicks(),
      );
      return true;
    }
    if (move.sure || !this.moveIsOver(prompt)) return false;
    this.sendOwnAsk(
      {
        kind: "chain",
        why: "",
        whyFoe: false,
        options: [move.option],
        cancel: true,
        back: true,
      },
      (chosen) => {
        if (!chosen) return this.takeBack();
        move.sure = true;
        this.advance();
      },
    );
    return true;
  }

  // prompt: what the engine asks now, or null when the duel is over.
  moveIsOver(prompt) {
    if (!prompt) return true;
    const passed = prompt.player === PLAYER && this.declines(prompt);
    return passed ? this.move.known : this.move.isOver(prompt);
  }

  goesOn(prompt) {
    return (
      prompt.type === M.SELECT_UNSELECT_CARD && !!this.picks?.goesOn(prompt)
    );
  }

  keepPicks() {
    this.picks = null;
    this.advance();
  }

  // The last card completed the choice, and the player gives one of the cards back after all.
  changePick(index) {
    const { picks, move } = this;
    if (!picks.chosen.includes(index)) return this.advance();
    const last = picks.chosen.at(-1);
    const { mark, move: before } = picks.before;
    move.goBack(before);
    this.restore(mark);
    picks.toggle(last);
    if (index !== last) {
      picks.read(this.engine.pending);
      const response = this.pickResponse(index);
      if (response) this.respond(response);
    }
    this.advance();
  }

  // The two scales of the Pendulum Summon that an answer to an idle prompt begins, else null.
  usedScales({ action, index }) {
    if (action !== I.SELECT_SPECIAL_SUMMON) return null;
    const entry = this.engine.pending.special_summons[index];
    if (entry?.location !== L.SZONE) return null;
    const { spells } = this.state().sides[entry.controller];
    const cards = PENDULUM_ZONES.map((zone) => spells[zone]?.code);
    if (!cards.every(Boolean)) return null;
    return {
      k: "pendulum",
      p: entry.controller,
      cards,
      scales: cards.map((code) => this.engine.data[code].lscale || 0),
    };
  }

  // A Pendulum Summon is told right before its first monster moves: until then its choice can still be taken back.
  openPendulum(message) {
    if (!this.scales || message.type !== M.MOVE) return;
    if (message.to.location !== L.MZONE) return;
    this.events.push(this.scales);
    this.pendulumTurn = this.engine.turn;
    this.scales = null;
  }

  receive(message) {
    if (message.t === "chains") this.chains = message.mode;
    if (message.id !== this.askId || !this.ask) return;
    if (message.t === "undo" && this.move) {
      this.ask = null;
      return this.takeBack();
    }
    if (message.t !== "answer") return;
    if (this.ask.act) {
      const { act } = this.ask;
      this.ask = null;
      return act(message.picks);
    }
    const response = this.response(message.picks);
    if (!response) return this.send(this.ask.message);
    const { move } = this;
    if (!move && OpenMove.begins(response)) this.move = this.openMove(message);
    try {
      this.respond(response);
    } catch {
      this.move = move;
      // The engine refused it and still waits on the same prompt.
      return this.send(this.ask.message);
    }
    this.ask = null;
    this.advance();
  }

  // Asks the CPU deck's plan. A plan that fails sits out that one question.
  consult(ask) {
    try {
      return (this.pilot && ask(this.pilot)) ?? null;
    } catch (error) {
      console.warn("Deck plan:", error);
      return null;
    }
  }

  respondForCpu(prompt) {
    const planned = this.pilot
      ? this.consult((pilot) => pilot.answer(prompt))
      : extraDeckPlay(this.engine, prompt);
    if (planned) {
      try {
        return this.respond(planned);
      } catch {
        // The engine refused it and still waits on the same prompt.
      }
    }
    this.respond(this.engine.auto());
  }

  // Lets the CPU play until the player has something to decide or the duel ends.
  advance() {
    for (;;) {
      const { finished, pending } = this.engine;
      if (this.move) {
        const prompt = finished ? null : pending;
        if (this.askAboutMove(prompt)) return;
        if (this.moveIsOver(prompt)) this.cast();
      }
      if (!this.move) this.step();
      if (finished) return this.send({ t: "over", winner: finished.player });
      if (pending.player !== PLAYER) this.respondForCpu(pending);
      else if (this.declines(pending))
        this.respond({ type: R.SELECT_CHAIN, index: null });
      else return this.sendAsk(pending);
    }
  }

  step() {
    this.send({ t: "step", events: this.events, state: this.state() });
    this.events = [];
  }

  // Whether to pass on an optional activation without asking.
  declines(prompt) {
    if (prompt.type !== M.SELECT_CHAIN || prompt.forced) return false;
    if (this.chains === "off") return true;
    if (this.chains !== "auto") return false;
    // The windows offer a card once: they are asked only once about each prompt.
    if (this.judged?.prompt !== prompt)
      this.judged = { prompt, asks: this.windows.asks(prompt) };
    return !this.judged.asks;
  }

  // --- what the player may see ---

  // A card's code, or 0 when the player cannot see it.
  seenCode(card) {
    if (card.controller === PLAYER && card.location !== L.DECK)
      return card.code;
    if (card.location & HIDDEN_LOCATIONS)
      return card.location === L.HAND &&
        (card.isPublic || this.engine.handRevealed?.(PLAYER, card))
        ? card.code
        : 0;
    return card.position & FACE_UP || card.location === L.GRAVE ? card.code : 0;
  }

  cardState(card) {
    if (!card) return null;
    const code = this.seenCode(card);
    const seen = { code, pos: card.position };
    if (!code) return seen;
    return {
      ...seen,
      name: this.engine.name(code),
      atk: card.attack,
      def: card.defense,
      level: card.link?.rating || card.rank || card.level,
      type: card.type,
      attribute: card.attribute,
      materials: card.overlayCards?.map((c) => c.code ?? c) || [],
      counters: sum(Object.values(card.counters || {})),
    };
  }

  state() {
    const snapshot = this.engine.snapshot();
    return {
      lp: [...snapshot.lp],
      turn: snapshot.turn - hiddenTurns(this.engine),
      phase: snapshot.phase,
      player: snapshot.player,
      sides: snapshot.players.map((side, player) => ({
        monsters: side.monsters.map((card) => this.cardState(card)),
        spells: side.spells.map((card) => this.cardState(card)),
        hand: side.hand.map((card) => this.cardState(card)),
        grave: side.grave.filter(Boolean).map((card) => card.code),
        banished: side.banished
          .filter(Boolean)
          .map((card) => this.seenCode(card)),
        deck: side.deck,
        extra: side.extra,
        ...(player === PLAYER && { extraCards: this.ownExtra() }),
      })),
    };
  }

  // The player's Extra Deck, which they may look through at any time.
  ownExtra() {
    return this.engine
      .query(PLAYER, L.EXTRA)
      .filter(Boolean)
      .map((card) => card.code);
  }

  // --- what happened ---

  moved(message) {
    const { from, to, card: code, reason } = message;
    // Face-up at either end, or the player's own card: its picture may be shown.
    const seen = [from, to].some(
      (place) =>
        place?.location &&
        this.seenCode({ ...place, code, location: place.location & ~OVERLAY }),
    );
    return {
      k: "move",
      code: seen ? code : 0,
      why: MOVE_REASONS.find(([bit]) => reason & bit)?.[1] || "",
      from: { ...cardPlace(from), pos: from.position },
      to: { ...cardPlace(to), pos: to.position },
    };
  }

  // Whether the turn is the empty one before a CPU that begins.
  isHidden() {
    return this.turns <= hiddenTurns(this.engine);
  }

  // The screen's event for an engine message, or null for one it does not show.
  event(message) {
    if (PLAIN_EVENTS[message.type]) return { k: PLAIN_EVENTS[message.type] };
    if (LIFE_EVENTS[message.type])
      return {
        k: LIFE_EVENTS[message.type],
        p: message.player,
        amount: message.amount,
      };
    if (SUMMON_EVENTS[message.type])
      return {
        k: "summon",
        how: SUMMON_EVENTS[message.type],
        code: message.code,
        type: this.engine.data[message.code]?.type || 0,
        level: this.engine.data[message.code]?.level || 0,
        attack: this.engine.data[message.code]?.attack || 0,
        defense: this.engine.data[message.code]?.defense || 0,
        attribute: this.engine.data[message.code]?.attribute || 0,
        arrows: this.engine.data[message.code]?.link_marker || 0,
        name: this.engine.name(message.code),
        at: cardPlace(message),
      };
    switch (message.type) {
      case M.HINT:
        // What the next card selection is for ("Select a card to destroy").
        if (message.hint_type === SELECTION_HINT)
          this.hint = this.engine.description(message.hint);
        return this.relicEvent(message);
      case M.NEW_TURN:
        this.turns++;
        return this.isHidden() ? null : { k: "turn", p: message.player };
      case M.NEW_PHASE:
        return this.isHidden() ? null : { k: "phase", phase: message.phase };
      case M.DRAW:
        return {
          k: "draw",
          p: message.player,
          codes: message.drawn.map((card) =>
            message.player === PLAYER ? card.code : 0,
          ),
        };
      case M.MOVE:
        return this.moved(message);
      case M.POS_CHANGE:
        return {
          k: "position",
          code: message.position & FACE_UP ? message.code : 0,
          at: cardPlace(message),
          pos: message.position,
        };
      case M.CHAINING:
        return {
          k: "chain",
          code: message.code,
          type: this.engine.data[message.code]?.type || 0,
          attribute: this.engine.data[message.code]?.attribute || 0,
          name: this.engine.name(message.code),
          effect: this.context.effect(message).text,
          relic: relicByHand(this.engine, message),
          at: cardPlace(message),
          size: message.chain_size,
        };
      case M.CHAIN_SOLVING:
        return { k: "resolve", size: message.chain_size };
      case M.CHAIN_NEGATED:
      case M.CHAIN_DISABLED:
        return { k: "negated", size: message.chain_size };
      case M.BECOME_TARGET:
        return { k: "target", cards: message.cards.map(cardPlace) };
      case M.ATTACK:
        return {
          k: "attack",
          from: cardPlace(message.card),
          to: message.target?.location ? cardPlace(message.target) : null,
        };
      case M.BATTLE:
        return {
          k: "battle",
          from: { ...cardPlace(message.card), lost: message.card.destroyed },
          to: message.target?.location
            ? { ...cardPlace(message.target), lost: message.target.destroyed }
            : null,
        };
      case M.SHUFFLE_DECK:
        return { k: "shuffle", p: message.player };
      case M.TOSS_COIN:
      case M.TOSS_DICE:
        return {
          k: message.type === M.TOSS_COIN ? "coin" : "dice",
          p: message.player,
          results: message.results.map(Number),
        };
    }
    return null;
  }

  relicEvent(message) {
    const id = actingRelic(this.engine, message);
    return id ? { k: "relic", id, p: message.player } : null;
  }

  // --- what the player can choose ---

  // An option that is a card: where it is, and its picture if the player may see it.
  cardOption(card, extra = {}) {
    // The player's own cards show even in the Deck: choosing there means looking through it.
    const code =
      card.controller === PLAYER
        ? card.code
        : this.seenCode({ position: 0, ...card });
    return {
      label: code ? this.engine.name(code) : "Face-down card",
      code,
      at: cardPlace(card),
      ...extra,
    };
  }

  // What the player has just chosen to do.
  openMove({ picks, sure }) {
    const option = this.ask.message.options[picks[0]];
    this.picks = null;
    const move = new OpenMove(option, sure, this.mark());
    const { code, text, at } = option;
    move.card = wantedCard(this.engine, { code }, at.l === L.EXTRA ? "" : text);
    return move;
  }

  sendAsk(prompt) {
    if (!this.goesOn(prompt)) this.picks = null;
    const built = this.build(prompt);
    // Reading the choices is as good as reading the effect.
    if (this.move && built.message.kind === "cards") this.move.sure = true;
    this.deliver(built);
  }

  // A question of the host's own, whose answer the engine does not see.
  sendOwnAsk(message, act) {
    this.deliver({ message, act });
  }

  deliver(built) {
    const { move } = this;
    this.ask = {
      ...built,
      message: {
        t: "ask",
        id: ++this.askId,
        kind: "choice",
        title: "",
        min: 1,
        max: 1,
        cancel: false,
        ...built.message,
        ...(move && { undo: true, card: move.card }),
        // The screen does not show yet what the move has changed.
        ...(move?.moved && { sheet: true }),
      },
    };
    this.send(this.ask.message);
  }

  // What the screen calls a command on a card, more exactly than the engine does: "scale" places a Pendulum Monster in a
  // Pendulum Zone, "pendulum" is the Pendulum Summon and "effect" uses a monster's effect. Whatever is activated comes with its text.
  wayToAct(action, entry) {
    // The engine offers a Pendulum Summon as a Special Summon by the card in the left Pendulum Zone.
    if (action === "special" && entry.location === L.SZONE)
      return { action: "pendulum" };
    if (action !== "activate") return { action };
    if (Number(entry.description) === PENDULUM_ACTIVATION)
      return { action: "scale" };
    const isMonster = this.engine.data[entry.code]?.type & TYPE_MONSTER;
    return {
      action: isMonster ? "effect" : action,
      name: this.engine.name(entry.code),
      ...this.context.effect(entry),
    };
  }

  // {message, answer(picks)}: the options sent, and how picked indices become the engine's response.
  build(prompt) {
    const { engine } = this;
    const pickResponse = (choices) => (picks) => choices[picks?.[0]]?.response;
    const choices = engine.choices(prompt);
    switch (prompt.type) {
      case M.SELECT_IDLECMD:
      case M.SELECT_BATTLECMD: {
        const idle = prompt.type === M.SELECT_IDLECMD,
          actions = idle ? IDLE_ACTIONS : BATTLE_ACTIONS,
          lists = idle ? IDLE_LISTS : BATTLE_LISTS;
        const options = choices.map(({ label, response }) => {
          const list = prompt[lists[response.action]],
            action = actions[response.action];
          if (!list) return { label, action };
          const entry = list[response.index];
          return this.cardOption(entry, {
            label,
            ...this.wayToAct(action, entry),
            relic: optionRelic(engine, prompt, lists[response.action], entry),
            // Offered on the relic bar, not over the card it hangs on.
            ...(relicByHand(engine, entry) && { at: NOWHERE }),
          });
        });
        return {
          message: {
            kind: "command",
            options,
            pendulum: idle
              ? pendulumAdvice(
                  engine,
                  prompt,
                  this.pendulumTurn === engine.turn,
                )
              : "",
          },
          answer: pickResponse(choices),
        };
      }
      case M.SELECT_CHAIN: {
        const cards = choices.filter(
          (choice) => choice.response.index !== null,
        );
        const options = cards.map(({ label, response }) =>
          this.cardOption(prompt.selects[response.index], {
            label,
            name: engine.name(prompt.selects[response.index].code),
            ...this.context.effect(prompt.selects[response.index]),
            relic: optionRelic(
              engine,
              prompt,
              "selects",
              prompt.selects[response.index],
            ),
          }),
        );
        return {
          message: {
            kind: "chain",
            title: engine.chainDepth ? "Chain a card?" : "Activate a card?",
            ...this.context.why(),
            options,
            cancel: !prompt.forced,
          },
          answer: (picks) =>
            picks
              ? cards[picks[0]]?.response
              : prompt.forced
                ? null
                : { type: R.SELECT_CHAIN, index: null },
        };
      }
      case M.SELECT_PLACE:
      case M.SELECT_DISFIELD:
        return {
          message: {
            kind: "zone",
            title: "Choose a zone",
            min: prompt.count || 1,
            max: prompt.count || 1,
            options: choices.map(({ label, response }) => {
              const [place] = response.places;
              return {
                label,
                at: { p: place.player, l: place.location, s: place.sequence },
              };
            }),
          },
          answer: (picks) =>
            picks && {
              ...choices[picks[0]].response,
              places: picks.map((i) => choices[i].response.places[0]),
            },
        };
      case M.SELECT_CARD:
      case M.SELECT_TRIBUTE:
      case M.SELECT_SUM:
        return this.buildCards(prompt);
      case M.SELECT_UNSELECT_CARD:
        return this.buildPicks(prompt);
      case M.SELECT_EFFECTYN:
        return {
          message: {
            kind: "chain",
            title: "Use this effect?",
            ...this.context.why(),
            options: [
              this.cardOption(prompt, {
                label: "Yes",
                name: engine.name(prompt.code),
                ...this.context.effect({
                  code: prompt.code,
                  location: prompt.location,
                }),
                relic: optionRelic(engine, prompt),
              }),
            ],
            cancel: true,
          },
          answer: (picks) => choices[picks ? 0 : 1].response,
        };
      case M.SELECT_YESNO:
        return {
          message: {
            relic: optionRelic(engine, prompt),
            title: engine.description(prompt.description) || "Use this effect?",
            options: [
              { label: "Yes", code: prompt.code },
              { label: "No", code: 0 },
            ],
          },
          answer: pickResponse(choices),
        };
      case M.SELECT_POSITION:
        return {
          message: {
            kind: "position",
            title: "Choose a position",
            options: choices.map(({ label, response }) => ({
              label,
              code: prompt.code,
              pos: response.position,
            })),
          },
          answer: pickResponse(choices),
        };
      case M.ANNOUNCE_RACE:
        return this.buildBits(
          "Declare a monster Type",
          OcgRace,
          prompt,
          (races) => ({ type: R.ANNOUNCE_RACE, races }),
        );
      case M.ANNOUNCE_ATTRIB:
        return this.buildBits(
          "Declare an Attribute",
          OcgAttribute,
          prompt,
          (attributes) => ({ type: R.ANNOUNCE_ATTRIB, attributes }),
        );
      case M.SELECT_COUNTER:
        // Which counters to remove rarely matters: the engine's own spread.
        return {
          message: {
            title: "Remove counters",
            options: [{ label: "Remove" }],
          },
          answer: () => engine.auto(prompt),
        };
    }
    return {
      message: {
        title: "Choose one",
        options: choices.map(({ label, code }) => ({ label, code: code || 0 })),
      },
      answer: pickResponse(choices),
    };
  }

  // Cards the engine takes one at a time, on one sheet that stays the same until the choice is done.
  buildPicks(prompt) {
    this.picks ??= new CardPicks();
    this.picks.read(prompt);
    // A Synchro Summon first offers only the Tuners: the player sees all their monsters from the start.
    if (this.move?.option.at.l === L.EXTRA)
      this.picks.show(this.engine.query(PLAYER, L.MZONE).filter(Boolean));
    this.picks.title = this.hint || this.picks.title || "Choose a card";
    const { can_finish, can_cancel } = prompt;
    return {
      message: {
        ...this.pickMessage(this.picks, false),
        cancel: can_finish || can_cancel,
        // Giving no card then means "these are all", not "never mind".
        finish: can_finish,
      },
      answer: (picks) => {
        if (picks?.length) return this.pickResponse(picks[0]);
        if (!can_finish && !can_cancel) return null;
        this.picks = null;
        return { type: R.SELECT_UNSELECT_CARD, index: null };
      },
    };
  }

  // done: the choice is complete, and only the chosen cards can still be given back.
  pickMessage(picks, done) {
    return {
      kind: "cards",
      title: picks.title,
      sheet: true,
      live: true,
      options: picks.cards.map((card, i) =>
        this.cardOption(card, picks.marks(i, done)),
      ),
      cancel: done,
      finish: done,
    };
  }

  pickResponse(index) {
    const { picks, move } = this;
    const offer = picks.offer(index);
    if (offer < 0) return null;
    if (move) picks.before = { mark: this.mark(), move: move.mark() };
    picks.toggle(index);
    return { type: R.SELECT_UNSELECT_CARD, index: offer };
  }

  buildCards(prompt) {
    const summing = prompt.type === M.SELECT_SUM,
      tribute = prompt.type === M.SELECT_TRIBUTE;
    const response = (indicies) => ({
      type: summing ? R.SELECT_SUM : tribute ? R.SELECT_TRIBUTE : R.SELECT_CARD,
      indicies,
    });
    const enough = (picks) =>
      summing
        ? this.engine.sumValid(prompt, picks)
        : tribute
          ? sum(picks.map((i) => prompt.selects[i].release_param || 1)) >=
            prompt.min
          : picks.length >= prompt.min;
    const materials = summing || tribute;
    const worthsOf = (card) =>
      tribute ? [card.release_param || 1] : this.engine.sumWorths(card);
    return {
      message: {
        kind: "cards",
        sheet: materials || prompt.max > 1,
        title: tribute
          ? `Choose Tributes (${prompt.min} needed)`
          : summing
            ? `Choose materials (total ${prompt.amount}${prompt.select_max ? " or more" : ""})`
            : this.hint || "Choose a card",
        options: prompt.selects.map((card) =>
          this.cardOption(card, materials ? { worths: worthsOf(card) } : {}),
        ),
        // A Tribute can count as two and materials add up by Level: the answer is checked by worth, not by count.
        ...(materials && { sum: this.sumGoal(prompt, tribute) }),
        min: materials ? 1 : prompt.min,
        max: summing ? prompt.selects.length : prompt.max,
        cancel: !!prompt.can_cancel,
      },
      answer: (picks) =>
        picks
          ? this.choose(prompt, picks, enough) && response(picks)
          : prompt.can_cancel
            ? response(null)
            : null,
    };
  }

  // Whether the picked cards are enough. One that needs materials itself is what the next choices are for.
  choose(prompt, picks, enough) {
    if (!enough(picks)) return false;
    const card = prompt.selects[picks[0]];
    if (this.move && picks.length === 1 && needsMaterials(this.engine, card))
      this.move.card = wantedCard(this.engine, card);
    return true;
  }

  // What materials must add up to; android/godot/scripts/material_sum.gd counts along. `given`: the worths of the cards
  // that are among them in any case.
  sumGoal(prompt, tribute) {
    if (tribute)
      return {
        goal: prompt.min,
        more: true,
        least: 1,
        most: prompt.max,
        given: [],
      };
    return {
      goal: prompt.amount,
      more: !!prompt.select_max,
      least: prompt.min,
      most: prompt.max,
      given: (prompt.selects_must || []).map(this.engine.sumWorths),
    };
  }

  // Types and Attributes: one option per bit of prompt.available.
  buildBits(title, names, prompt, response) {
    const available = Object.entries(names).filter(
      ([, bit]) => (BigInt(bit) & BigInt(prompt.available)) !== 0n,
    );
    return {
      message: {
        title,
        min: prompt.count,
        max: prompt.count,
        options: available.map(([name]) => ({
          label: name.replaceAll("_", " "),
        })),
      },
      answer: (picks) =>
        picks?.length === prompt.count
          ? response(picks.map((i) => available[i][1]))
          : null,
    };
  }

  response(picks) {
    const valid =
      picks === null ||
      (Array.isArray(picks) &&
        new Set(picks).size === picks.length &&
        picks.every((i) => this.ask.message.options[i]));
    return valid ? this.ask.answer(picks) : null;
  }
}
