// How to play TCG 2007 - Perfect Circle.
import {
  CardAttribute,
  CardLocation,
  CardType,
  ExecutorType,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Malicious = 9411399;
const Stratos = 40044918;
const Sangan = 26202165;
const Draw = 45809008;
const Blast = 63356631;
const Virus = 57728570;
const Brain = 87910978;
const Disk = 56570271;
const Fear = 80744121;
const Frog = 12538374;
const Spy = 24317029;
const Raiza = 73125233;
const LightDark = 47297616;
const Vanity = 47084486;
const Crow = 24508238;
const Trooper = 85087012;
const Lady = 7572887;
const Reaper = 23205979;

export class PerfectCircle2007Executor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Disk);
    this.addExecutor(ExecutorType.Activate, Frog);
    this.addExecutor(ExecutorType.Activate, Spy);
    this.addExecutor(ExecutorType.Activate, 44095762, () =>
      this.defaultUniqueTrap(),
    );
    this.addExecutor(ExecutorType.Activate, 56120475, () =>
      this.defaultUniqueTrap(),
    );
    this.addExecutor(ExecutorType.Activate, Crow, () => this.denyRevival());
    this.addExecutor(
      ExecutorType.Activate,
      Lady,
      () =>
        this.enemy.battlingMonster != null &&
        this.enemy.battlingMonster.getDefensePower() >= 1500,
    );
    this.addExecutor(ExecutorType.Activate, Reaper);
    this.addExecutor(ExecutorType.Activate, Fear, () => this.reviveDisk());
    this.addExecutor(ExecutorType.Activate, 32807846, () => this.searchHero());
    this.addExecutor(ExecutorType.Activate, 70828912, () => this.revive());
    this.addExecutor(ExecutorType.Activate, 97077563, () => this.revive());
    this.addExecutor(
      ExecutorType.Activate,
      Brain,
      () =>
        (this.tributeReady() || this.enemy.getMonsterCount() === 1) &&
        this.steal(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      68005187,
      () =>
        this.tributeReady() &&
        this.bot.getMonsterCount() === 0 &&
        this.returnCard(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Malicious,
      () =>
        this.tributeReady() &&
        (this.bot.getMonsterCount() === 0 || this.bot.hasInHand(LightDark)),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Raiza,
      () => this.enemy.getFieldCount() > 0 && this.tribute(),
    );
    this.addExecutor(ExecutorType.Activate, Raiza, () => this.returnCard());
    this.addExecutor(
      ExecutorType.Summon,
      LightDark,
      () => this.bot.getMonsterCount() >= 2,
    );
    this.addExecutor(ExecutorType.Activate, LightDark);
    this.addExecutor(ExecutorType.Summon, Vanity, () => this.tribute());
    this.addExecutor(
      ExecutorType.Activate,
      64697231,
      () => this.enemy.hand.length >= 4,
    );
    this.addExecutor(ExecutorType.Activate, 53582587, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(ExecutorType.Activate, 19613556, () =>
      this.defaultHeavyStorm(),
    );
    this.addExecutor(ExecutorType.Activate, 5318639, () =>
      this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(ExecutorType.Activate, Blast, () => this.windBlast());
    this.addExecutor(ExecutorType.Activate, Virus, () => this.crush());
    this.addExecutor(ExecutorType.Activate, Draw, () => this.destinyDraw());
    this.addExecutor(ExecutorType.Activate, Stratos, () => this.searchHero());
    this.addExecutor(ExecutorType.Activate, Sangan, () => this.searchSmall());
    this.addExecutor(ExecutorType.Summon, Stratos);
    this.addExecutor(ExecutorType.Summon, Trooper);
    this.addExecutor(ExecutorType.Activate, Trooper, () => this.mill());
    this.addExecutor(ExecutorType.MonsterSet, Spy);
    this.addExecutor(ExecutorType.MonsterSet, Sangan);
    this.addExecutor(ExecutorType.MonsterSet, Fear);
    this.addExecutor(ExecutorType.MonsterSet, Frog);
    this.addExecutor(ExecutorType.Summon, Lady);
    this.addExecutor(
      ExecutorType.Summon,
      Reaper,
      () => this.enemy.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.MonsterSet, Reaper);
    this.addExecutor(ExecutorType.MonsterSet, Disk);
    this.addExecutor(ExecutorType.SpellSet, () => this.setTrap());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  crush() {
    const cost = orderBy(
      this.bot
        .getMonsters()
        .filter((c) => c.hasAttribute(CardAttribute.Dark) && c.attack <= 1000),
      up((c) => (c.isCode(Sangan) ? 0 : 1)),
    )[0];
    if (
      cost == null ||
      (this.botDuel.player === 0 && !this.util.isChainTarget(cost))
    ) {
      return false;
    }
    this.ai.selectCard(cost);
    return true;
  }

  windBlast() {
    const target = this.util.getBestEnemyCard();
    if (target == null || this.bot.hand.length === 0) {
      return false;
    }
    if (this.botDuel.player === 0 && this.botDuel.lastChainPlayer !== 1) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand,
      up((a) => this.discardPriority(a)),
    )[0];
    this.ai.selectCard(cost);
    this.ai.selectNextCard(target);
    return true;
  }

  steal() {
    const target = orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup()),
      down((c) => c.attack),
    )[0];
    if (target == null || this.bot.lifePoints <= 800) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  tributeReady() {
    return this.bot.hand.some((c) => c.isCode(Raiza, Vanity, LightDark));
  }

  tribute() {
    const cost = orderBy(
      this.bot.getMonsters(),
      up((c) => (c.owner !== 0 ? -1 : c.isCode(Frog, Sangan) ? 0 : c.attack)),
    )[0];
    if (cost == null) {
      return this.enemy.getMonsterCount() > 0;
    }
    if (
      cost.owner === 0 &&
      (cost.attack >= 2400 || (cost.isCode(Spy) && cost.isFacedown()))
    ) {
      return false;
    }
    this.ai.selectCard(cost);
    return true;
  }

  returnCard() {
    const target = this.dynamicCard.isCode(Raiza)
      ? this.util.getBestEnemyCard()
      : orderBy(
          this.enemy.getMonsters(),
          down((c) => c.attack),
        )[0];
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  discardPriority(c) {
    return c.isCode(Disk, Frog, Malicious)
      ? 0
      : c.isCode(Spy, Reaper, Fear)
        ? 1
        : 2;
  }

  destinyDraw() {
    this.ai.selectCard(Disk, Malicious, Fear);
    return this.bot.deck.length >= 2;
  }

  searchHero() {
    if (this.dynamicCard.isCode(Stratos)) {
      this.ai.selectOption(1);
      this.ai.selectCard(Disk, Malicious, Fear);
    } else {
      this.ai.selectCard(Stratos, Disk, Lady, Fear);
    }
    return true;
  }

  searchSmall() {
    this.ai.selectCard(
      this.bot.hasInHand(Draw) ? Disk : Trooper,
      Frog,
      Lady,
      Reaper,
    );
    return true;
  }

  reviveDisk() {
    this.ai.selectCard(Disk, Malicious, Fear);
    return true;
  }

  revive() {
    if (this.bot.hasInGraveyard(Disk) && this.bot.deck.length >= 2) {
      return this.reviveDisk();
    }
    const target = orderBy(
      this.bot.graveyard.filter(
        (c) => c.isCanRevive() && c.hasType(CardType.Monster),
      ),
      down((c) => c.attack),
    )[0];
    if (target == null || target.attack < 1800) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  mill() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    if (this.bot.deck.length <= 5) {
      return false;
    }
    this.ai.selectNumber(3);
    return true;
  }

  denyRevival() {
    if (this.botDuel.lastChainPlayer !== 1) {
      return false;
    }
    const target =
      this.enemy.graveyard.find((c) => this.util.isChainTarget(c)) ??
      this.enemy.graveyard.find((c) => c.isCode(Frog, Malicious, Disk));
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  setTrap() {
    if (!this.defaultSpellSet()) {
      return false;
    }
    if (
      this.bot.hasInGraveyard(Frog) &&
      this.tributeReady() &&
      this.bot.getSpellCount() === 0
    ) {
      return this.dynamicCard.isCode(97077563) && this.bot.hasInGraveyard(Disk);
    }
    return true;
  }
}

export default PerfectCircle2007Executor;
