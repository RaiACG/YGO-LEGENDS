// Follows a duel for one seat: keeps the PilotCards of both fields, so a card stays the same object as it moves, and the
// chain, targets and summons the deck pilots ask about.
import { PilotCard, PilotField } from "./cards.js";
import { CardLocation } from "./constants.js";
import { OcgMessageType as M } from "../../../vendor/package/dist/index.js";

const { Deck, Hand, MonsterZone, SpellZone, Grave, Removed, Extra } =
  CardLocation;
const LISTS = {
  [Hand]: "hand",
  [Grave]: "graveyard",
  [Removed]: "banished",
  [Extra]: "extraDeck",
};
const NOBODY = -1;

export class DuelView {
  fields = [new PilotField(), new PilotField()];
  turn = 0;
  phase = 0;
  player = 0;
  isNewRule = true;
  constructor(engine, seat) {
    this.engine = engine;
    this.seat = seat;
    this.endChain();
    this.lastSummonPlayer = NOBODY;
    this.lastSummonedCards = [];
    this.summoningCards = [];
  }
  side(player) {
    return player === this.seat ? 0 : 1;
  }
  endChain() {
    this.currentChain = [];
    this.lastChainPlayer = NOBODY;
    this.chainTargets = [];
    this.chainTargetOnly = [];
  }
  // The object of a card the engine names; a new one when it is not on a list yet.
  card(info) {
    const side = this.side(info.controller),
      found = this.at(info);
    if (found && (!info.code || !found.id || found.id === info.code)) {
      if (info.code) found.id = info.code;
      return found;
    }
    return new PilotCard(info, this.engine.data, side);
  }
  at({ controller, location, sequence }) {
    return this.fields[this.side(controller)].list(location)[sequence] ?? null;
  }
  // Reads both fields again. Cards the seat may not see have no number.
  refresh() {
    const { engine } = this;
    for (const player of [0, 1]) {
      const field = this.fields[this.side(player)];
      field.lifePoints = engine.lp[player];
      field.fill(
        this.read(player, MonsterZone, field.monsterZone),
        this.read(player, SpellZone, field.spellZone),
      );
      for (const [location, name] of Object.entries(LISTS))
        field[name] = this.read(player, Number(location), field[name]).filter(
          Boolean,
        );
      const left = engine.core.duelQueryCount(engine.h, player, Deck);
      field.deck = Array.from(
        { length: left },
        (_, sequence) =>
          field.deck[sequence] ??
          new PilotCard(
            { code: 0, controller: player, location: Deck, sequence },
            engine.data,
            this.side(player),
          ),
      );
    }
    this.phase = engine.phase;
    this.turn = engine.turn;
    this.player = this.side(engine.player);
    this.readEquips();
  }
  read(player, location, before) {
    const { engine, seat } = this,
      side = this.side(player);
    const left = new Set(before.filter(Boolean));
    const seen = engine
      .query(player, location)
      .map(
        (info) =>
          info &&
          (engine.hiddenFrom(seat, info)
            ? { ...info, code: 0, type: 0 }
            : info),
      );
    // First the cards that stayed in place, then those that shifted within the list.
    const known = seen.map((info, i) => {
      const card = info && before[i];
      return card &&
        (card.id === info.code || !card.id || !info.code) &&
        left.delete(card)
        ? card
        : null;
    });
    return seen.map((info, i) => {
      if (!info) return null;
      const card = known[i] ?? [...left].find((one) => one.id === info.code);
      left.delete(card);
      if (!card) return new PilotCard(info, engine.data, side);
      card.update(info, engine.data, side);
      return card;
    });
  }
  readEquips() {
    for (const field of this.fields)
      for (const card of field.getMonsters()) card.equipCards = [];
    for (const field of this.fields)
      for (const card of field.getSpells()) {
        const target = card.equipped && this.at(card.equipped);
        if (target) target.equipCards.push(card);
      }
  }
  move({ card: code, from, to }) {
    const source =
      from.location &&
      this.fields[this.side(from.controller)].list(from.location);
    let card = source?.[from.sequence] ?? null;
    if (source === undefined || !card) card = null;
    else if ([MonsterZone, SpellZone].includes(from.location))
      source[from.sequence] = null;
    else source.splice(from.sequence, 1);
    if (!to.location) return;
    const target = this.fields[this.side(to.controller)].list(to.location);
    card ??= new PilotCard(
      { ...to, code },
      this.engine.data,
      this.side(to.controller),
    );
    if (code) card.id = code;
    card.location = to.location;
    card.controller = this.side(to.controller);
    if ([MonsterZone, SpellZone].includes(to.location))
      target[to.sequence] = card;
    else target.splice(to.sequence, 0, card);
  }
  // Takes an engine message; `pilot` hears of the ones it has hooks for.
  watch(message, pilot) {
    const summon = () => {
      const card = this.card(message);
      this.summoningCards = [card];
      this.lastSummonPlayer = card.controller;
      return card;
    };
    switch (message.type) {
      case M.NEW_TURN:
        this.refresh();
        this.player = this.side(message.player);
        this.turn = this.engine.turn;
        for (const field of this.fields)
          for (const card of field.getMonsters()) card.attacked = false;
        pilot.onNewTurn();
        break;
      case M.NEW_PHASE:
        this.phase = message.phase;
        this.lastSummonPlayer = NOBODY;
        this.lastSummonedCards = [];
        for (const field of this.fields) field.battlingMonster = null;
        pilot.newPhase();
        break;
      case M.MOVE:
        this.move(message);
        break;
      case M.SUMMONING:
      case M.FLIPSUMMONING:
        this.lastSummonedCards = [summon()];
        break;
      case M.SPSUMMONING: {
        const card = summon();
        card.isSpecialSummoned = true;
        this.lastSummonedCards = [...this.lastSummonedCards, card];
        break;
      }
      case M.SUMMONED:
      case M.SPSUMMONED:
      case M.FLIPSUMMONED:
        this.summoningCards = [];
        break;
      case M.CHAINING: {
        const card = this.card(message);
        this.currentChain = [...this.currentChain, card];
        this.lastChainPlayer = this.side(message.triggering_controller);
        this.lastSummonPlayer = NOBODY;
        this.chainTargetOnly = [];
        pilot.executor.onChaining(this.lastChainPlayer, card);
        break;
      }
      case M.BECOME_TARGET:
        this.chainTargetOnly = message.cards.map((card) => this.card(card));
        this.chainTargets = [...this.chainTargets, ...this.chainTargetOnly];
        break;
      case M.CHAIN_SOLVED:
        pilot.executor.onChainSolved(message.chain_size);
        break;
      case M.CHAIN_END:
        this.endChain();
        pilot.executor.onChainEnd();
        break;
      case M.ATTACK: {
        const attacker = this.card(message.card),
          target = message.target && this.at(message.target);
        attacker.attacked = true;
        this.fields[attacker.controller].battlingMonster = attacker;
        this.fields[1 - attacker.controller].battlingMonster = target;
        this.fields[1 - attacker.controller].underAttack = true;
        break;
      }
      case M.DAMAGE_STEP_END:
      case M.ATTACK_DISABLED:
        for (const field of this.fields) field.underAttack = false;
    }
  }
}
