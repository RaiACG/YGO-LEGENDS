// How to play Don Thousand - Numeron Network.
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardPosition,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, groups, orderBy, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Network = 41418852;
const Wall = 42352091;
const Calling = 77402960;
const Contract = 56673480;
const Map = 33907039;
const Memories = 84731222;
const Pathfinder = 97526666;
const Gameciel = 55063751;
const Limiter = 23171610;
const Exiled = 74131780;
const Ritual = 41850466;
const Numeronius = 89477759;
const Ekam = 15232745;
const Dve = 42230449;
const Trini = 78625448;
const Catvari = 4019153;
const Sunya = 79747096;

export class DonThousandNumeronExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Map,
      () => !this.has(Wall) && !this.has(Network),
    );
    this.addExecutor(ExecutorType.Activate, Wall, () =>
      this.activateDescription === stringId(Wall, 1)
        ? this.enemy.battlingMonster != null
        : !this.online && this.botDuel.player === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      73628505,
      () => !this.has(Network) || this.bot.hasInMonstersZone(Sunya),
    );
    this.addExecutor(ExecutorType.Summon, Pathfinder, () => !this.has(Network));
    this.addExecutor(ExecutorType.Activate, Pathfinder);
    this.addExecutor(ExecutorType.SpSummon, Gameciel, () =>
      this.enemy.getMonsters().some((c) => c.attack >= 2500),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Contract,
      () => this.enemy.lifePoints >= 2000 && this.bot.deck.length > 2,
    );
    this.addExecutor(ExecutorType.Activate, Sunya);
    this.addExecutor(
      ExecutorType.Activate,
      Numeronius,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Network, () => this.networkLine());
    this.addExecutor(
      ExecutorType.Summon,
      Exiled,
      () =>
        this.bot.hasInMonstersZone(Sunya) && this.bot.hasInGraveyard(Network),
    );
    this.addExecutor(ExecutorType.Activate, Exiled, () => {
      if (!this.bot.hasInMonstersZone(Sunya)) {
        return false;
      }
      this.ai.selectCard(Sunya);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Ritual);
    this.addExecutor(
      ExecutorType.Activate,
      Calling,
      () => this.online && this.gates === 0,
    );
    for (const gate of [Ekam, Dve, Trini, Catvari]) {
      this.addExecutor(ExecutorType.Activate, gate);
    }
    this.addExecutor(
      ExecutorType.Activate,
      Memories,
      () =>
        this.gates >= 2 &&
        this.bot.deck.length > this.bot.getMonsterCount() + 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Limiter,
      () => this.attackingTurn && this.gates > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Sunya,
      () => !this.attackingTurn && !this.bot.hasInMonstersZone(Numeronius),
    );
    this.support();
  }

  get online() {
    return (
      this.bot.spellZone[5]?.id === Network &&
      !this.bot.spellZone[5].isDisabled()
    );
  }

  get gates() {
    return this.bot
      .getMonsters()
      .filter((c) => c.isCode(Ekam, Dve, Trini, Catvari)).length;
  }

  onSelectHand() {
    return false;
  }

  networkLine() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return (
        !this.online ||
        (this.bot.hasInMonstersZone(Sunya) &&
          this.has(Exiled) &&
          !this.bot.hasInGraveyard(Network))
      );
    }
    if (
      this.bot.hasInMonstersZone(Sunya) &&
      this.has(Exiled) &&
      this.bot.hasInGraveyard(Network)
    ) {
      return false;
    }
    return this.gates === 0 && !this.bot.hasInMonstersZone(Numeronius);
  }

  onSelectYesNo(desc) {
    return desc === stringId(Network, 1) || super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        this.actor === Network &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        return prefer(cards, min, Ritual, Calling);
      }
      if (
        (this.actor === Network || this.actor === Calling) &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        const gates = groups(
          cards.filter((c) => c.isCode(Ekam, Dve, Trini, Catvari)),
          (c) => c.id,
        )
          .map((g) => g[0])
          .slice(0, 4);
        if (min === 4 && gates.length === 4) {
          return gates;
        }
      }
      if (
        this.dynamicCard?.id === Gameciel &&
        cards.every((c) => c.controller === 1)
      ) {
        return orderBy(
          cards,
          down((c) => c.getDefensePower()),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  onSelectPosition(cardId, positions) {
    if (
      (cardId === Ekam ||
        cardId === Dve ||
        cardId === Trini ||
        cardId === Catvari) &&
      positions.includes(CardPosition.FaceUpAttack)
    ) {
      return CardPosition.FaceUpAttack;
    }
    return super.onSelectPosition(cardId, positions);
  }

  onSelectAttackTarget(attacker, defenders) {
    if (
      attacker.isCode(Ekam, Dve, Trini, Catvari) &&
      this.online &&
      !attacker.isDisabled()
    ) {
      const target = orderBy(
        defenders.filter(
          (c) =>
            c.isFaceup() &&
            c.getDefensePower() - attacker.attack < this.bot.lifePoints,
        ),
        up((c) => c.getDefensePower()),
      )[0];
      if (target != null) {
        return this.ai.attack(attacker, target);
      }
    }
    return super.onSelectAttackTarget(attacker, defenders);
  }
}

export default DonThousandNumeronExecutor;
