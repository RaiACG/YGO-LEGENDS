// How to play Dennis - Performage.
import { firstChoice } from "./anime-duelist.js";
import { CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { AnimeDuelistExecutor } from "./anime-duelist.js";
const Trapeze = 17016362;
const High = 6659193;
const Force = 32044231;
const Clown = 67696066;
const Juggler = 68819554;
const Hat = 31292357;
const Dancer = 7934362;
const Water = 34323367;
const Monk = 423585;

export class DennisExecutor extends AnimeDuelistExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Force);
    this.addExecutor(
      ExecutorType.Activate,
      High,
      () => this.botDuel.player === 0 && !this.util.isTurn1OrMain2(),
    );
    this.addExecutor(ExecutorType.Activate, Trapeze, () => {
      if (this.botDuel.player !== 0 || this.util.isTurn1OrMain2()) {
        return false;
      }
      const target = orderBy(
        this.bot
          .getMonsters()
          .filter(
            (c) => c !== this.dynamicCard && c.isAttack() && c.attack > 0,
          ),
        down((c) => c.attack),
      )[0];
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Clown,
      () => this.bot.lifePoints > 1000 || this.have(Trapeze),
    );
    this.addExecutor(ExecutorType.Activate, Juggler);
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      this.ai.selectCard(Clown, Juggler);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Monk, () =>
      this.bot.hand.some((c) => c.isSpell()),
    );
    this.addExecutor(ExecutorType.Activate, Monk);
    this.addExecutor(ExecutorType.Summon, Dancer);
    this.addExecutor(
      ExecutorType.Activate,
      Dancer,
      () => this.dynamicCard.location === CardLocation.MonsterZone,
    );
    this.addExecutor(ExecutorType.SpSummon, 70417076);
    this.addExecutor(ExecutorType.Activate, Water);
    this.addExecutor(ExecutorType.SpSummon, Water);
    this.addExecutor(ExecutorType.SpSummon, Hat);
    for (const id of [
      Clown,
      Juggler,
      7563579,
      92530005,
      71578874,
      4807253,
      Hat,
    ]) {
      this.addExecutor(ExecutorType.Summon, id);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Trapeze,
      () => !this.bot.hasInMonstersZone(Trapeze),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      16195942,
      () => this.enemy.getMonsterCount() !== 0,
    );
    this.addExecutor(ExecutorType.Activate, 16195942);
    this.addExecutor(ExecutorType.Activate, 7563579);
    this.addExecutor(ExecutorType.Activate, 4807253);
    this.finishPlays();
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length > 0 && min > 0 && cards.every((c) => c != null)) {
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        return firstChoice(
          cards,
          min,
          this.actor === Monk ? Dancer : Hat,
          Water,
          Clown,
          Juggler,
        );
      }
      if (cards.every((c) => c.location === CardLocation.Extra)) {
        return firstChoice(cards, min, High, 6659193, Trapeze);
      }
      if (cards.every((c) => c.location === CardLocation.Overlay)) {
        return firstChoice(cards, min, Clown, Juggler);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default DennisExecutor;
