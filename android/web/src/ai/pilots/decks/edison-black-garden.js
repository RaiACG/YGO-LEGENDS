// How to play Edison Black Garden - Gleason.
import { CardLocation, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, sum, up } from "../lists.js";
const TestTiger = 92373006;
const ThunderDragon = 31786629;
const Shell = 33365932;
const Rocket = 76459806;
const Accelerator = 69537999;
const Spy = 24317029;
const Descendant = 30213599;
const Trooper = 85087012;
const Dekoichi = 87621407;
const RoseToken = 71645242;
const Garden = 71645242;
const Assailant = 16226786;

export class EdisonBlackGardenExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      ThunderDragon,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Shell,
      () =>
        this.bot.lifePoints > 500 &&
        this.bot.hand.filter((c) => c.isCode(Shell)).length < 2,
    );
    this.addExecutor(ExecutorType.MonsterSet, Spy);
    this.addExecutor(ExecutorType.MonsterSet, Dekoichi);
    this.addExecutor(ExecutorType.MonsterSet, Assailant);
    this.addExecutor(ExecutorType.Activate, Spy, () => {
      this.ai.selectCard(
        this.bot.hasInMonstersZone(Descendant) ? Spy : Descendant,
        Spy,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Dekoichi);
    this.addExecutor(ExecutorType.Activate, Assailant);
    this.addExecutor(ExecutorType.Summon, Rocket);
    this.addExecutor(ExecutorType.Activate, Rocket, () => {
      this.ai.selectCard(Accelerator);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Trooper);
    this.addExecutor(
      ExecutorType.Activate,
      Trooper,
      () =>
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        this.bot.deck.length > 5,
    );
    this.addExecutor(ExecutorType.Summon, Descendant, () =>
      this.bot.hasInMonstersZone(Spy),
    );
    this.addExecutor(ExecutorType.Activate, Descendant, () =>
      this.sacrificeSpy(),
    );
    this.addExecutor(ExecutorType.Activate, Garden, () => this.useGarden());
    this.addExecutor(ExecutorType.Activate, Accelerator, () =>
      this.useAccelerator(),
    );
    this.addExecutor(ExecutorType.Activate, 63356631, () =>
      this.discardRemoval(false),
    );
    this.addExecutor(ExecutorType.Activate, 4178474, () =>
      this.discardRemoval(false),
    );
    this.addExecutor(ExecutorType.Activate, 71587526, () =>
      this.discardRemoval(true),
    );
    this.addExecutor(
      ExecutorType.Activate,
      67169062,
      () => this.bot.graveyard.filter((c) => c.isMonster()).length >= 5,
    );
    this.addExecutor(ExecutorType.Activate, 75500286, () => {
      this.ai.selectCard(
        this.bot.hasInHand(Garden) || this.bot.hasInSpellZone(Garden)
          ? 67169062
          : Garden,
        Rocket,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      72892473,
      () =>
        this.bot.hand.filter((c) => c.isCode(Shell, ThunderDragon, Assailant))
          .length >= 2,
    );
    this.addExecutor(ExecutorType.Activate, 29401950, () =>
      this.defaultUniqueTrap(),
    );
    this.addExecutor(ExecutorType.Activate, 53582587, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      58120309,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, 41420027, () =>
      this.defaultSolemnJudgment(),
    );
    this.addExecutor(ExecutorType.Activate, 44095762, () =>
      this.defaultUniqueTrap(),
    );
    this.addExecutor(ExecutorType.SpSummon, 2009101);
    this.addExecutor(ExecutorType.Summon, 2009101);
    this.addExecutor(ExecutorType.Activate, 2009101, () =>
      this.selectThreat(true),
    );
    this.addExecutor(ExecutorType.SpSummon, 44508094);
    this.addExecutor(
      ExecutorType.Activate,
      44508094,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.SpSummon, 7391448);
    this.addExecutor(ExecutorType.Activate, 7391448);
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  threat(monsterOnly) {
    const monsters = this.enemy
      .getMonsters()
      .filter((c) => !c.isFaceup() || !c.isCode(RoseToken));
    const monster = orderBy(
      monsters,
      down((c) => (c.isFaceup() ? c.attack : 1200)),
    )[0];
    return monster ?? (monsterOnly ? null : this.enemy.getSpells()[0]);
  }

  selectThreat(monsterOnly) {
    const target = this.threat(monsterOnly);
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  discardRemoval(faceupMonster) {
    const tiger = this.botDuel.currentChain.at(-1);
    const tagTarget =
      this.botDuel.lastChainPlayer === 1 &&
      tiger != null &&
      tiger.isCode(TestTiger)
        ? this.botDuel.chainTargetOnly.find(
            (c) =>
              c != null &&
              c.controller === 1 &&
              c.location === CardLocation.MonsterZone &&
              c.isFaceup(),
          )
        : null;
    const target =
      tagTarget ??
      (faceupMonster
        ? orderBy(
            this.enemy
              .getMonsters()
              .filter((c) => c.isFaceup() && !c.isCode(RoseToken)),
            down((c) => c.attack),
          )[0]
        : this.threat(false));
    if (
      target == null ||
      this.bot.hand.length === 0 ||
      this.botDuel.lastChainPlayer === 0
    ) {
      return false;
    }
    const discard =
      this.bot.hand.find((c) => c.isCode(Shell, ThunderDragon)) ??
      this.bot.hand.find(
        (c) =>
          c.isCode(Assailant) &&
          this.bot.graveyard.some((g) => g.isCode(Spy, Dekoichi)),
      ) ??
      this.bot.hand.find(
        (c) => this.bot.hand.filter((other) => other.id === c.id).length > 1,
      );
    if (discard == null && (!target.isFaceup() || target.attack < 2300)) {
      return false;
    }
    this.ai.selectCard(
      discard ??
        orderBy(
          this.bot.hand,
          up((c) => c.attack),
        )[0],
    );
    this.ai.selectNextCard(target);
    return true;
  }

  sacrificeSpy() {
    const spy = this.bot
      .getMonsters()
      .find((c) => c.isCode(Spy) && c.isFaceup());
    const target = this.threat(false);
    if (spy == null || target == null) {
      return false;
    }
    this.ai.selectCard(spy);
    this.ai.selectNextCard(target);
    return true;
  }

  useAccelerator() {
    const target = this.threat(true);
    const live =
      this.bot.hasInHand(Shell) &&
      target != null &&
      (target.isFacedown() || target.attack >= 1400);
    if (this.dynamicCard.location === CardLocation.Hand) {
      return live && !this.bot.hasInSpellZone(Accelerator);
    }
    if (!live) {
      return false;
    }
    // The Edison script targets at activation and discards the Pyro at resolution.
    this.ai.selectCard(target);
    this.ai.selectNextCard(Shell);
    return true;
  }

  useGarden() {
    if (
      this.dynamicCard.location === CardLocation.Hand ||
      this.dynamicCard.isFacedown()
    ) {
      return !this.bot.hasInSpellZone(Garden, false, true);
    }
    // The optional destruction effect gives up Garden. Prefer it when an exact revival advances our position.
    const plants = this.bot
      .getMonsters()
      .concat(this.enemy.getMonsters())
      .filter((c) => c.isFaceup() && c.isCode(RoseToken));
    const attack = sum(plants, (c) => c.attack);
    const revive = this.bot.graveyard.find(
      (c) =>
        c.isMonster() && c.attack === attack && c.isCode(Rocket, Descendant),
    );
    if (revive == null || plants.length === 0) {
      return false;
    }
    this.ai.selectCard(revive);
    return true;
  }
}

export default EdisonBlackGardenExecutor;
