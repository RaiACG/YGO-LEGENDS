// How to play Zuzu Boyle - Melodious.
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, largest, orderBy, smallest, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Ostinato = 9113513;
const Solo = 44256816;
const Refrain = 64881644;
const Couplet = 90276649;
const Soprano = 62895219;
const Concerto = 31458630;
const Aria = 40502912;
const Elegy = 79514956;
const Sonata = 76990617;
const Score = 41767843;
const Mozarta = 3395226;
const Illusion = 63804637;
const Poly = 24094653;
const Bacha = 56208713;
const Etoile = 83793721;
const Diva = 84988419;
const Prima = 24672164;
const Harmonist = 34974462;

export class ZuzuBoyleExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Illusion, () => this.opposingChain);
    this.addExecutor(
      ExecutorType.Activate,
      Score,
      () =>
        this.bot.battlingMonster != null &&
        this.bot.battlingMonster.id !== Diva &&
        this.enemy.battlingMonster != null &&
        this.enemy.battlingMonster.getDefensePower() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Diva);
    this.addExecutor(ExecutorType.Activate, Prima);
    this.addExecutor(
      ExecutorType.Activate,
      Etoile,
      () =>
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        (this.enemy.getMonsterCount() > 0 &&
          (this.opposingChain ||
            this.enemy.battlingMonster != null ||
            this.attackingTurn)),
    );
    this.addExecutor(ExecutorType.Activate, Ostinato);
    this.addExecutor(ExecutorType.Activate, Solo);
    this.addExecutor(ExecutorType.Summon, Refrain);
    this.addExecutor(
      ExecutorType.Activate,
      Refrain,
      () => this.dynamicCard.location !== CardLocation.Hand,
    );
    this.addExecutor(ExecutorType.Activate, Couplet);
    this.addExecutor(ExecutorType.Activate, Bacha);
    this.addExecutor(ExecutorType.Activate, Mozarta);
    this.addExecutor(ExecutorType.SpSummon, Sonata);
    this.addExecutor(ExecutorType.Activate, Concerto);
    this.addExecutor(ExecutorType.Activate, Poly);
    this.addExecutor(ExecutorType.Summon, Soprano);
    this.addExecutor(ExecutorType.Activate, Soprano);
    this.addExecutor(ExecutorType.Summon, Aria);
    this.addExecutor(ExecutorType.Summon, Sonata);
    this.addExecutor(
      ExecutorType.SpSummon,
      Harmonist,
      () =>
        this.bot.hand.length > 0 &&
        !this.bot
          .getMonsters()
          .some(
            (c) =>
              c.hasType(CardType.Fusion) ||
              c.isCode(Harmonist) ||
              (c.id === Aria && c.isSpecialSummoned),
          ),
    );
    this.addExecutor(ExecutorType.Activate, Harmonist);
    this.support(Illusion);
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(Etoile, 0) ||
      desc === stringId(Ostinato, 0) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (this.actor === Etoile) {
        if (cards.every((c) => c.controller === 1)) {
          return orderBy(
            cards,
            down((c) => c.getDefensePower()),
          ).slice(0, max);
        }
        if (cards.every((c) => c.location === CardLocation.MonsterZone)) {
          const count = largest(
            Math,
            min,
            smallest(Math, max, this.enemy.getMonsterCount()),
          );
          return orderBy(
            cards,
            up((c) => c.attack),
          ).slice(0, count);
        }
        return prefer(cards, min, Diva, Bacha);
      }
      if (cards.every((c) => c.location === CardLocation.Extra)) {
        if (this.actor === Ostinato) {
          return prefer(cards, min, Bacha, Diva);
        }
        if (
          this.actor === Concerto ||
          this.actor === Poly ||
          this.actor === Soprano
        ) {
          return prefer(
            cards,
            min,
            Etoile,
            this.enemy.getMonsterCount() > 0 ? Diva : Prima,
            Bacha,
            Diva,
          );
        }
      }
      if (this.actor === Solo) {
        return prefer(cards, min, Refrain, Aria, Soprano);
      }
      if (
        this.actor === Harmonist &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        return prefer(cards, min, Aria, Elegy, Soprano);
      }
      if (
        this.actor === Refrain &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        return prefer(
          cards,
          min,
          this.has(Couplet) ? Soprano : Couplet,
          Sonata,
          Score,
        );
      }
      if (this.actor === Couplet) {
        return prefer(cards, min, Concerto, Refrain, Soprano, Aria);
      }
      if (this.actor === Bacha) {
        return prefer(
          cards,
          min,
          this.has(Refrain) ? Soprano : Refrain,
          Aria,
          Elegy,
          Sonata,
        );
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  onSelectAttackTarget(attacker, defenders) {
    if (attacker.id === Diva && !attacker.isDisabled()) {
      const target = orderBy(
        defenders.filter((c) => c.isFaceup() && c.isSpecialSummoned),
        down((c) => Math.abs(c.attack - attacker.attack)),
      )[0];
      if (target != null) {
        return this.ai.attack(attacker, target);
      }
    }
    return super.onSelectAttackTarget(attacker, defenders);
  }
}

export default ZuzuBoyleExecutor;
