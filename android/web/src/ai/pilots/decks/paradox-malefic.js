// How to play Paradox - Malefic World.
import { CardLocation, DuelPhase, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const World = 27564031;
const Shift = 5125629;
const Truth = 37115575;
const Cyber = 1710476;
const Blue = 9433350;
const Red = 55343236;
const Parallel = 74509280;
const Gear = 48829461;
const Paradox = 8310162;
const Claw = 53063039;
const Divide = 81384993;

export class ParadoxMaleficExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(ExecutorType.Activate, 79571449, () => {
      if (this.bot.deck.length <= 3) {
        return false;
      }
      this.ai.selectCard(Truth, 89631139, 74677422, Parallel, Red, Claw);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      18144506,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      12580477,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      73628505,
      () => !this.worldUp() && !this.bot.hasInHand(World),
    );
    this.addExecutor(ExecutorType.Activate, World, () => this.worldEffect());
    this.addExecutor(ExecutorType.Activate, Shift, () => this.paradigm());
    this.addExecutor(ExecutorType.Activate, 18378992, () => {
      this.ai.selectCard(Gear, Parallel, Red, Blue, Cyber, Paradox);
      this.ai.selectNextCard(
        this.worldUp() ? Cyber : World,
        this.worldUp() ? Blue : Cyber,
        Shift,
        Gear,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Gear, () => this.worldUp());
    this.addExecutor(ExecutorType.Activate, Gear, () => {
      if (
        !this.worldUp() ||
        this.dynamicCard.location !== CardLocation.MonsterZone
      ) {
        return false;
      }
      this.ai.selectCard(Parallel);
      this.ai.selectNextCard(Blue, Cyber, Red);
      return true;
    });
    this.addExecutor(
      ExecutorType.Summon,
      Parallel,
      () => this.worldUp() && this.bot.hasInHand(Blue),
    );
    this.addExecutor(ExecutorType.SpSummon, Paradox, () => this.worldUp());
    this.addExecutor(ExecutorType.Activate, Paradox);
    this.addExecutor(ExecutorType.SpSummon, Cyber, () => this.worldUp());
    this.addExecutor(ExecutorType.SpSummon, Blue, () => this.worldUp());
    this.addExecutor(ExecutorType.SpSummon, Red, () => this.worldUp());
    this.addExecutor(ExecutorType.Activate, Truth);
    this.addExecutor(ExecutorType.Activate, Divide, () => {
      if (
        !this.worldUp() ||
        this.botDuel.player !== 0 ||
        this.botDuel.turn === 1 ||
        this.botDuel.phase !== DuelPhase.Main1
      ) {
        return false;
      }
      this.ai.selectCard(Truth, Cyber, Paradox, Blue, Red);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Claw, () => {
      const enemy = orderBy(
        this.enemy.getMonsters(),
        down((c) => c.attack),
      )[0];
      if (enemy == null) {
        return false;
      }
      this.ai.selectCard(enemy);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Claw, Shift) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      59750328,
      () => this.bot.hand.length <= 4 && this.bot.deck.length > 5,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  worldUp() {
    return this.bot.hasInSpellZone(World, true, true);
  }

  worldEffect() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.worldUp();
    }
    if (this.bot.getMonsterCount() >= 3) {
      return false;
    }
    this.ai.selectCard(Cyber, Blue, Gear, Shift, Red);
    return true;
  }

  paradigm() {
    // The anime dragons check for the original World. Place it before the monster enters play.
    if (
      this.dynamicCard.location === CardLocation.Hand &&
      (this.worldUp() || this.bot.hasInHand(World))
    ) {
      return false;
    }
    if (
      this.dynamicCard.location !== CardLocation.Hand &&
      this.worldUp() &&
      this.enemy.getMonsterCount() === 0 &&
      this.botDuel.player === 1 &&
      this.botDuel.phase !== DuelPhase.End
    ) {
      return false;
    }
    if (this.bot.getMonsterCount() >= 5) {
      return false;
    }
    this.ai.selectCard(World);
    this.ai.selectOption(1);
    this.ai.selectNextCard(Truth, Cyber, Paradox, Blue);
    return true;
  }
}

export default ParadoxMaleficExecutor;
