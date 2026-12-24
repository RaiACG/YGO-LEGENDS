// How to play Queen - Allure Queen.
import { firstChoice } from "./anime-duelist.js";
import { CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { AnimeDuelistExecutor } from "./anime-duelist.js";
const Palace = 31322640;
const Dance = 68316358;
const Chaos = 29925614;
const Golden = 95937545;
const Level3 = 87257460;
const Level5 = 23756165;
const Level7 = 50140163;
const Monk = 423585;
const Clown = 67696066;
const Juggler = 68819554;

export class QueenExecutor extends AnimeDuelistExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 73628505, () => !this.have(Palace));
    this.addExecutor(ExecutorType.Activate, Dance, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInSpellZone(Dance)
        : this.bot.getMonsterCount() < 5,
    );
    this.addExecutor(ExecutorType.Activate, Palace, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInSpellZone(Palace)
        : this.bot.hand.length > 1 &&
          !this.bot.hasInHand(Level3) &&
          !this.bot.hasInHand(Chaos),
    );
    this.addExecutor(ExecutorType.Activate, Golden);
    this.addExecutor(ExecutorType.Activate, Chaos);
    this.addExecutor(ExecutorType.Activate, Juggler);
    this.addExecutor(
      ExecutorType.Activate,
      Clown,
      () => this.bot.lifePoints > 1000,
    );
    this.addExecutor(ExecutorType.Summon, Monk, () =>
      this.bot.hand.some((c) => c.isSpell()),
    );
    this.addExecutor(ExecutorType.Activate, Monk);
    this.addExecutor(ExecutorType.Summon, Chaos);
    this.addExecutor(ExecutorType.Summon, Level3);
    for (const id of [Level7, Level5, Level3]) {
      this.addExecutor(ExecutorType.Activate, id);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Golden,
      () => !this.bot.hasInMonstersZone(Golden),
    );
    this.addExecutor(ExecutorType.Summon, Clown);
    this.addExecutor(ExecutorType.Summon, Juggler);
    this.addExecutor(
      ExecutorType.SpSummon,
      16195942,
      () =>
        this.enemy.getMonsterCount() > 0 && this.bot.getMonsterCount() === 2,
    );
    this.addExecutor(ExecutorType.Activate, 16195942);
    this.finishPlays();
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length > 0 && cards.every((c) => c != null)) {
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        return firstChoice(
          cards,
          min,
          this.actor === Golden ? Level7 : !this.have(Palace) ? Palace : Chaos,
          this.have(Chaos) ? Level3 : Chaos,
          Clown,
          Level7,
          Level5,
        );
      }
      if (cards.every((c) => c.location === CardLocation.Hand)) {
        return firstChoice(cards, min, Clown, Juggler, Level7, Level5);
      }
      if (
        cards.every((c) => c.location === CardLocation.Grave) &&
        this.actor === Chaos
      ) {
        return orderBy(
          cards,
          down((c) => c.attack),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default QueenExecutor;
