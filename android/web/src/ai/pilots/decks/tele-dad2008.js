// How to play TeleDad - Dark Armed Dragon.
import { CardAttribute, CardType, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Malicious = 9411399;
const Stratos = 40044918;
const Sangan = 26202165;
const Draw = 45809008;
const Blast = 63356631;
const Virus = 57728570;
const Brain = 87910978;
const Dad = 65192027;
const Krebons = 59575539;
const Teleport = 67723438;
const Grepher = 14536035;
const Diamond = 13093792;
const Doom = 41613948;
const Breaker = 71413901;
const Caius = 9748752;
const Tomato = 83011277;
const Snipe = 84290642;
const Stardust = 44508094;
const Goyo = 7391448;
const Colossal = 23693634;
const Thought = 70780151;
const Red = 70902743;
const Android = 43385557;

export class TeleDad2008Executor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Stardust, () =>
      this.defaultStardustDragonEffect(),
    );
    this.addExecutor(ExecutorType.Activate, Goyo);
    this.addExecutor(ExecutorType.Activate, Colossal);
    this.addExecutor(ExecutorType.Activate, Thought);
    this.addExecutor(ExecutorType.Activate, Red);
    this.addExecutor(ExecutorType.Activate, Android);
    this.addExecutor(ExecutorType.Activate, 41420027, () =>
      this.defaultSolemnJudgment(),
    );
    this.addExecutor(ExecutorType.SpSummon, Dad);
    this.addExecutor(ExecutorType.Activate, Dad, () => this.destroy());
    this.addExecutor(ExecutorType.Activate, 32807846, () => this.searchHero());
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
    this.addExecutor(ExecutorType.Activate, 1475311, () => this.allure());
    this.addExecutor(
      ExecutorType.SpSummon,
      Grepher,
      () => this.bot.hasInHand(Malicious) && this.discardMalicious(),
    );
    this.addExecutor(ExecutorType.Activate, Grepher, () => this.loadGrave());
    this.addExecutor(ExecutorType.Activate, 83764718, () => this.revive());
    this.addExecutor(
      ExecutorType.Activate,
      Brain,
      () =>
        (this.bot.hand.some((c) => c.isCode(Caius, Krebons, Teleport)) ||
          this.enemy.getMonsterCount() === 1) &&
        this.steal(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Malicious,
      () =>
        this.hasTuner() ||
        this.bot.hand.some((c) => c.isCode(Krebons, Teleport, Caius)),
    );
    this.addExecutor(ExecutorType.Activate, Teleport, () => this.summonTuner());
    this.addExecutor(
      ExecutorType.SpSummon,
      Stardust,
      () =>
        this.enemy.getSpellCount() > 0 &&
        !this.bot.getMonsters().some((c) => c.isCode(Stardust)),
    );
    this.addExecutor(ExecutorType.SpSummon, Colossal, () =>
      this.enemy.getMonsters().some((c) => c.attack >= 2700),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Thought,
      () => this.bot.lifePoints < 4000,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Stardust,
      () => !this.bot.getMonsters().some((c) => c.isCode(Stardust)),
    );
    this.addExecutor(ExecutorType.SpSummon, Colossal);
    this.addExecutor(ExecutorType.SpSummon, Thought);
    this.addExecutor(ExecutorType.SpSummon, Red);
    this.addExecutor(ExecutorType.SpSummon, Goyo);
    this.addExecutor(ExecutorType.SpSummon, Android);
    this.addExecutor(
      ExecutorType.Summon,
      Caius,
      () => this.enemy.getFieldCount() > 0 && this.tribute(),
    );
    this.addExecutor(ExecutorType.Activate, Caius, () => this.banish());
    this.addExecutor(ExecutorType.Summon, Stratos);
    this.addExecutor(
      ExecutorType.Summon,
      Krebons,
      () =>
        !this.hasTuner() &&
        (this.hasMaterial() || this.bot.hasInGraveyard(Malicious)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Krebons,
      () =>
        this.bot.lifePoints > 800 &&
        this.enemy.battlingMonster != null &&
        this.enemy.battlingMonster.attack >= 1200,
    );
    this.addExecutor(ExecutorType.Summon, Grepher);
    this.addExecutor(ExecutorType.Summon, Breaker);
    this.addExecutor(ExecutorType.Activate, Breaker, () => this.removeSpell());
    this.addExecutor(ExecutorType.Summon, Diamond);
    this.addExecutor(
      ExecutorType.Activate,
      Diamond,
      () => this.bot.deck.length > 1,
    );
    this.addExecutor(ExecutorType.Summon, Snipe);
    this.addExecutor(ExecutorType.Activate, Snipe, () => this.snipeCard());
    this.addExecutor(ExecutorType.Summon, Tomato);
    this.addExecutor(ExecutorType.Activate, Tomato, () => this.searchSmall());
    this.addExecutor(ExecutorType.MonsterSet, Sangan);
    this.addExecutor(ExecutorType.MonsterSet, Krebons);
    this.addExecutor(ExecutorType.MonsterSet, Doom);
    this.addExecutor(
      ExecutorType.Activate,
      Doom,
      () => this.util.isOneEnemyBetter() && this.banish(),
    );
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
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

  hasTuner() {
    return this.bot
      .getMonsters()
      .some((c) => c.isFaceup() && c.isCode(Krebons));
  }

  hasMaterial() {
    return this.bot
      .getMonsters()
      .some(
        (c) =>
          c.isFaceup() &&
          !c.isCode(Krebons) &&
          (c.level === 3 || c.level === 4 || c.level === 6),
      );
  }

  summonTuner() {
    if (this.hasTuner() || !this.hasMaterial() || this.botDuel.player !== 0) {
      return false;
    }
    this.ai.selectCard(Krebons);
    return true;
  }

  discardPriority(c) {
    return c.isCode(Malicious) ? 0 : c.isCode(Doom, Tomato, Diamond) ? 1 : 2;
  }

  destinyDraw() {
    if (this.bot.deck.length < 2) {
      return false;
    }
    this.ai.selectCard(Malicious, Doom, Diamond);
    return true;
  }

  allure() {
    const cost = orderBy(
      this.bot.hand.filter(
        (c) => c.hasAttribute(CardAttribute.Dark) && !c.isCode(Dad, Malicious),
      ),
      up((a) => this.discardPriority(a)),
    )[0];
    if (this.bot.deck.length < 2 || cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    return true;
  }

  searchHero() {
    if (this.dynamicCard.isCode(Stratos)) {
      this.ai.selectOption(1);
      this.ai.selectCard(
        this.bot.hand.some((c) => c.isCode(Draw, Grepher, Blast))
          ? Malicious
          : Diamond,
        Malicious,
        Doom,
      );
    } else {
      this.ai.selectCard(
        this.bot.hasInHand(Malicious) ? Grepher : Stratos,
        Grepher,
        Diamond,
      );
    }
    return true;
  }

  searchSmall() {
    this.ai.selectCard(
      this.hasMaterial() ? Krebons : Sangan,
      Krebons,
      Snipe,
      Tomato,
    );
    return true;
  }

  discardMalicious() {
    this.ai.selectCard(Malicious);
    return true;
  }

  loadGrave() {
    const dark = this.bot.graveyard.filter(
      (c) => c.hasAttribute(CardAttribute.Dark) && c.hasType(CardType.Monster),
    ).length;
    if (this.bot.hasInHand(Dad) && dark === 3) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand.filter(
        (c) => c.hasAttribute(CardAttribute.Dark) && !c.isCode(Dad, Krebons),
      ),
      up((a) => this.discardPriority(a)),
    )[0];
    if (cost == null || (dark >= 3 && !cost.isCode(Malicious))) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(
      cost.isCode(Malicious) ? Doom : Malicious,
      Tomato,
      Diamond,
    );
    return true;
  }

  destroy() {
    const cost = orderBy(
      this.bot.graveyard.filter(
        (c) =>
          c.hasAttribute(CardAttribute.Dark) && c.hasType(CardType.Monster),
      ),
      up((c) => (c.isCode(Malicious) ? 1 : 0)),
    )[0];
    const target = this.util.getBestEnemyCard();
    if (cost == null || target == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(target);
    return true;
  }

  snipeCard() {
    const cost = orderBy(
      this.bot.hand,
      up((a) => this.discardPriority(a)),
    )[0];
    const target = this.util.getBestEnemyCard();
    if (cost == null || target == null || this.discardPriority(cost) > 1) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(target);
    return true;
  }

  revive() {
    const best = orderBy(
      this.bot.graveyard
        .concat(this.enemy.graveyard)
        .filter(
          (c) =>
            c.isCanRevive() && !c.isCode(Dad) && c.hasType(CardType.Monster),
        ),
      down((c) =>
        c.isCode(Krebons) && this.hasMaterial() && !this.hasTuner()
          ? 2200
          : c.attack,
      ),
    )[0];
    if (best == null) {
      return false;
    }
    this.ai.selectCard(best);
    return true;
  }

  tribute() {
    const cost = orderBy(
      this.bot.getMonsters(),
      up((c) =>
        c.owner !== 0 ? -1 : c.isCode(Sangan, Malicious) ? 0 : c.attack,
      ),
    )[0];
    if (cost == null || (cost.owner === 0 && cost.attack >= 2400)) {
      return false;
    }
    this.ai.selectCard(cost);
    return true;
  }

  removeSpell() {
    const target = this.util.getBestEnemySpell(true);
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  banish() {
    const target = this.dynamicCard.isCode(Caius)
      ? this.util.getBestEnemyCard()
      : this.util.getBestEnemyMonster(false, true);
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }
}

export default TeleDad2008Executor;
