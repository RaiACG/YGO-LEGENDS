// How to play Anna Kaboom - Gustav Max.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Express = 51126152;
const Pegasus = 88875132;
const Bullet = 52481437;
const Crane = 13647631;
const Railcar = 24919805;
const Traveler = 81101309;
const Yard = 76136345;
const Schedule = 25274141;
const Max = 56910167;
const Rocket = 92359409;
const Liebe = 26096328;
const Launcher = 38354018;
const Dora = 49032236;

export class AnnaGustavExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 73628505, () => !this.has(Yard));
    this.addExecutor(ExecutorType.Activate, Traveler, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        if (this.has(Yard) && !this.bot.hasInHand(Pegasus)) {
          return false;
        }
        this.ai.selectCard(Yard);
      } else {
        if (
          !this.bot.graveyard.some((c) =>
            c.isCode(Crane, Bullet, Express, Pegasus),
          )
        ) {
          return false;
        }
        this.ai.selectCard(Crane, Bullet, Express, Pegasus);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Schedule, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Express, Traveler, Crane);
      } else {
        this.ai.selectCard(Traveler, Railcar, Crane, Pegasus, Bullet);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Yard, () => this.switchyard());
    this.addExecutor(ExecutorType.Activate, Crane, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return true;
      }
      const target =
        orderBy(
          this.enemy.getMonsters(),
          down((c) => c.attack),
        )[0] ?? this.enemy.getSpells()[0];
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Pegasus, () => this.stampede());
    this.addExecutor(ExecutorType.Activate, Bullet, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Pegasus, Traveler, Crane, Express);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Railcar, () => {
      if (this.dynamicCard.location !== CardLocation.Grave) {
        return this.enemy.lifePoints <= 500;
      }
      this.ai.selectCard(Traveler, Crane, Bullet, Express);
      return true;
    });
    // Signal Red stays in hand until resolution and can chain to its own activation.
    this.addExecutor(
      ExecutorType.Activate,
      34475451,
      () =>
        this.botDuel.player === 1 &&
        !this.botDuel.currentChain.some((c) => c.isCode(34475451)),
    );
    this.addExecutor(ExecutorType.Summon, Pegasus, () =>
      this.bot.graveyard.some((c) => c.level === 10),
    );
    this.addExecutor(ExecutorType.Summon, Express);
    this.addExecutor(ExecutorType.Summon, Pegasus);
    this.addExecutor(ExecutorType.Summon, Railcar);
    this.addExecutor(
      ExecutorType.SpSummon,
      Launcher,
      () => this.enemy.getSpellCount() >= 2 && !this.has(Launcher),
    );
    this.addExecutor(ExecutorType.Activate, Launcher, () => {
      if (this.activateDescription === stringId(Launcher, 0)) {
        this.ai.selectCard(Pegasus, Bullet, Crane);
      } else {
        const targets = this.enemy.getSpells();
        if (targets.length === 0) {
          return false;
        }
        this.ai.selectCard(Crane);
        this.ai.selectNextCard(targets);
      }
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Max);
    this.addExecutor(ExecutorType.Activate, Max, () => {
      this.ai.selectCard(Crane, Traveler, Bullet, Railcar);
      return true;
    });
    // Spend the burn first. 2000 plus a clear 6000-ATK Liebe attack is lethal.
    this.addExecutor(
      ExecutorType.SpSummon,
      Liebe,
      () => this.attackingTurn && this.bot.hasInMonstersZone(Max),
    );
    this.addExecutor(ExecutorType.Activate, Liebe, () => {
      if (!this.attackingTurn) {
        return false;
      }
      this.ai.selectCard(Crane, Traveler, Bullet, Max);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Rocket,
      () => this.bot.hasInMonstersZone(Max) && this.bot.hand.length > 0,
    );
    this.addExecutor(ExecutorType.Activate, Rocket, () => {
      if (this.activateDescription === stringId(Rocket, 1)) {
        return this.opposingChain;
      }
      this.ai.selectYesNo(true);
      this.ai.selectCard(Crane, Traveler, Bullet);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Dora);
    this.addExecutor(ExecutorType.Activate, Dora, () => {
      if (!this.opposingChain) {
        return false;
      }
      this.ai.selectCard(Crane, Traveler, Bullet);
      this.ai.selectNextCard(Liebe, Rocket, Dora);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      49121795,
      () => this.bodies(4) >= 2,
    );
    this.addExecutor(ExecutorType.Activate, 49121795, () => {
      if (!this.attackingTurn || this.enemy.getMonsterCount() === 0) {
        return false;
      }
      this.ai.selectNextCard(Liebe, Rocket, Max, 49121795);
      return true;
    });
    this.support(Schedule);
  }

  switchyard() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.bot.hasInSpellZone(Yard);
    }
    if (this.activateDescription === stringId(Yard, 0)) {
      if (
        this.attackingTurn &&
        (this.bodies(10) >= 2 ||
          this.bot.hasInHand(Bullet) ||
          this.bot.hasInHand(Crane))
      ) {
        return false;
      }
      this.ai.selectCard(Pegasus, Railcar);
    } else {
      this.ai.selectCard(Traveler, Railcar, Yard, 34475451);
      this.ai.selectNextCard(
        this.bodies(10) > 0 ? Bullet : !this.has(Express) ? Express : Crane,
        Traveler,
        Crane,
      );
    }
    return true;
  }

  stampede() {
    if (this.dynamicCard.isDisabled()) {
      return false;
    }
    if (this.activateDescription === stringId(Pegasus, 0)) {
      this.ai.selectCard(Crane, Traveler, Bullet, Express, Railcar);
      return true;
    }
    const train = this.bot
      .getMonsters()
      .find((c) => c.isFaceup() && c.level === 10 && !c.hasType(CardType.Xyz));
    if (train == null) {
      return false;
    }
    this.ai.selectCard(train);
    this.ai.selectNextCard(train);
    return true;
  }
}

export default AnnaGustavExecutor;
