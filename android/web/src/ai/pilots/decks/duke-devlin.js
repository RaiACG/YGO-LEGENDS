// How to play Duke Devlin - Dice Dungeon.
import {
  CardLocation,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, largest, orderBy, up } from "../lists.js";
const Orgoth = 15744417;
const Ball = 84813516;
const Ninja = 41006930;
const Hunter = 84290642;
const Rhino = 74289646;
const Fader = 19665973;
const Dungeon = 11808215;
const Dimension = 47292920;
const Diced = 93078761;
const SummonDice = 41139112;
const Dice = 76630812;

export class DukeDevlinExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Fader);
    this.addExecutor(
      ExecutorType.Activate,
      Ninja,
      () =>
        this.botDuel.chainTargets.includes(this.dynamicCard) ||
        (this.bot.battlingMonster === this.dynamicCard &&
          this.enemy.battlingMonster != null &&
          this.enemy.battlingMonster.attack >= this.dynamicCard.attack),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rhino,
      () =>
        this.botDuel.currentChain.length >= 2 ||
        this.botDuel.player === 0 ||
        this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      79571449,
      () => this.bot.deck.length > 3,
    );
    this.addExecutor(
      ExecutorType.Activate,
      18144506,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      12580477,
      () =>
        this.enemy.getMonsterCount() >= 2 ||
        this.enemy.getMonsters().some((c) => c.isFaceup() && c.attack >= 2300),
    );
    this.addExecutor(
      ExecutorType.Activate,
      73628505,
      () => !this.bot.hasInHand(Dungeon) && !this.bot.hasInSpellZone(Dungeon),
    );
    this.addExecutor(ExecutorType.Activate, Dungeon, () => this.playDungeon());
    this.addExecutor(ExecutorType.Activate, Diced, () => {
      this.ai.selectCard(
        this.bot.hasInSpellZone(Dungeon) ? Dice : Dungeon,
        Dice,
        Rhino,
        Orgoth,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Orgoth,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(ExecutorType.Activate, 83764718, () => {
      this.ai.selectCard(Orgoth, Hunter, Ninja, Rhino, Ball);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, SummonDice, () => {
      if (
        this.bot.lifePoints <= 2000 ||
        (!this.bot.hasInHand(Orgoth) && !this.bot.hasInGraveyard(Orgoth))
      ) {
        return false;
      }
      this.ai.selectCard(Orgoth, Hunter, Ninja, Rhino, Ball);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Ball, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Dungeon, Dimension, Orgoth, Dice);
      }
      return true;
    });
    this.addExecutor(
      ExecutorType.Summon,
      Orgoth,
      () =>
        !this.bot.hasInHand(Dimension) &&
        this.bot
          .getMonsters()
          .filter((c) => c.attack <= 1700 && c.id !== Orgoth).length >= 2,
    );
    this.addExecutor(ExecutorType.Summon, Rhino, () =>
      this.bot.hasInHand(Dimension),
    );
    this.addExecutor(ExecutorType.Summon, Ball, () =>
      this.bot.hasInHand(Dimension),
    );
    this.addExecutor(ExecutorType.Summon, Hunter);
    this.addExecutor(ExecutorType.Summon, Ninja);
    this.addExecutor(ExecutorType.Summon, Rhino);
    this.addExecutor(ExecutorType.Summon, Ball);
    this.addExecutor(ExecutorType.Activate, Dimension, () => this.upgrade());
    this.addExecutor(ExecutorType.Activate, Hunter, () => this.snipe());
    this.addExecutor(
      ExecutorType.Activate,
      Dice,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        (this.enemy.getMonsterCount() > 0 &&
          (this.enemy.battlingMonster != null ||
            (this.botDuel.player === 0 &&
              this.botDuel.phase === DuelPhase.BattleStart))),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Dice,
      () => !this.bot.hasInSpellZone(Dice),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  playDungeon() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return (
        !this.bot.hasInSpellZone(Dungeon) ||
        (!this.bot.hasInHand(Dimension) && !this.bot.hasInMonstersZone(Orgoth))
      );
    }
    // Protect a winning battle from a bad roll. Risk the field roll when currently behind.
    const ours = largest(
      this.bot
        .getMonsters()
        .filter((c) => c.isAttack())
        .map((c) => c.attack).length
        ? this.bot
            .getMonsters()
            .filter((c) => c.isAttack())
            .map((c) => c.attack)
        : [null],
    );
    const theirs = largest(
      this.enemy
        .getMonsters()
        .filter((c) => c.isAttack())
        .map((c) => c.attack).length
        ? this.enemy
            .getMonsters()
            .filter((c) => c.isAttack())
            .map((c) => c.attack)
        : [null],
    );
    return theirs > ours;
  }

  upgrade() {
    const cost = orderBy(
      this.bot.getMonsters().filter((c) => c.id !== Orgoth),
      up((c) => c.attack),
    )[0];
    if (cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(Orgoth, Hunter);
    return true;
  }

  snipe() {
    const target =
      orderBy(
        this.enemy
          .getMonsters()
          .filter((c) => c.isFaceup() && c.attack >= 2000),
        down((c) => c.attack),
      )[0] ?? this.enemy.getSpells()[0];
    const discard = this.bot.hand.find(
      (c) =>
        c.id === Dice || this.bot.hand.filter((x) => x.id === c.id).length > 1,
    );
    if (target == null || discard == null) {
      return false;
    }
    this.ai.selectCard(discard);
    this.ai.selectNextCard(target);
    return true;
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(Dungeon, 0) ||
      desc === stringId(SummonDice, 0) ||
      desc === stringId(SummonDice, 1) ||
      desc === stringId(SummonDice, 2) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (hint === 502 && cards.some((c) => c.controller === 1)) {
      const targets = orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => (c.isFacedown() ? 1300 : c.attack)),
      ).slice(0, max);
      if (targets.length >= min) {
        return targets;
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default DukeDevlinExecutor;
