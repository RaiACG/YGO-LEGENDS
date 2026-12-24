// How to play Edison Twilightsworn - Banks.
import { CardLocation, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, groups, orderBy, sum, up } from "../lists.js";
const Judgment = 57774843;
const DarkArmed = 65192027;
const Chaos = 9596126;
const Wulf = 58996430;
const Lumina = 95503687;
const Lyla = 22624373;
const Garoth = 59019082;
const Aurkus = 7183277;
const Ehren = 44178886;
const Jain = 96235275;
const Ryko = 21502796;
const Celestia = 94381039;
const Necro = 4906301;
const Plague = 33420078;
const Honest = 37742478;
const Crow = 24508238;
const Armageddon = 28985331;
const Hamster = 5220687;
const Breaker = 71413901;
const Trooper = 85087012;
const Solar = 691925;
const Charge = 94886282;
const Foolish = 81439173;
const Stardust = 44508094;
const BlackRose = 73580471;
const Brionac = 50321796;
const Lightsworn = [
  Wulf,
  Lumina,
  Lyla,
  Garoth,
  Aurkus,
  Ehren,
  Jain,
  Ryko,
  Celestia,
];

export class EdisonTwilightswornExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 19613556, () =>
      this.defaultHeavyStorm(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      64697231,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      36361633,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() > 0 &&
        (sum(this.enemy.getMonsters(), (c) => (c.isAttack() ? c.attack : 0)) >=
          this.bot.lifePoints ||
          this.enemy.getMonsterCount() > this.bot.getMonsterCount()),
    );
    this.addExecutor(ExecutorType.Activate, Crow, () => this.interruptGrave());
    this.addExecutor(ExecutorType.Activate, 75500286, () => {
      this.ai.selectCard(Judgment, Charge, Solar);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 32807846, () => {
      this.ai.selectCard(Armageddon, Jain, Ehren);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 1475311, () =>
      this.defaultAllureofDarkness(),
    );
    this.addExecutor(ExecutorType.Activate, 74848038, () => this.recoverBoss());
    this.addExecutor(
      ExecutorType.Activate,
      67169062,
      () => this.bot.deck.length < 10 || !this.bot.hasInHand(Judgment),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Charge,
      () => this.bot.deck.length > 5,
    );
    this.addExecutor(ExecutorType.Activate, Solar, () => this.recharge());
    this.addExecutor(ExecutorType.Activate, Foolish, () => {
      this.ai.selectCard(Wulf, Necro, Plague);
      return this.bot.deck.length > 5;
    });
    this.addExecutor(ExecutorType.SpSummon, Judgment);
    this.addExecutor(
      ExecutorType.Activate,
      Judgment,
      () =>
        this.effectIsLive() &&
        this.bot.lifePoints > 1000 &&
        this.enemy.getFieldCount() > 0 &&
        (this.enemy.getFieldCount() > this.bot.getFieldCount() - 1 ||
          this.enemy.getMonsters().some((c) => c.attack >= 3000)),
    );
    this.addExecutor(ExecutorType.SpSummon, DarkArmed);
    this.addExecutor(
      ExecutorType.Activate,
      DarkArmed,
      () => this.effectIsLive() && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Chaos);
    this.addExecutor(
      ExecutorType.Activate,
      Chaos,
      () =>
        this.effectIsLive() &&
        this.enemy.getMonsters().some((c) => c.isFaceup() && c.attack >= 1800),
    );
    this.addExecutor(ExecutorType.Activate, Honest, () =>
      this.defaultHonestEffect(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Necro,
      () =>
        this.enemy.battlingMonster != null &&
        (this.enemy.battlingMonster.attack >= this.bot.lifePoints ||
          this.bot.battlingMonster != null),
    );
    this.addExecutor(ExecutorType.Activate, 44330098);
    this.addExecutor(
      ExecutorType.Activate,
      98777036,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(ExecutorType.Activate, Wulf);
    this.addExecutor(
      ExecutorType.Summon,
      Lumina,
      () =>
        this.bot.hand.length > 1 &&
        this.bot.graveyard.some((c) => c.isCode(Lightsworn) && c.level <= 4),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Lumina,
      () => this.effectIsLive() && this.reviveLightsworn(),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Lyla,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Lyla,
      () => this.effectIsLive() && this.enemy.getSpells().length > 0,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Celestia,
      () => this.enemy.getFieldCount() > 0 && this.bot.deck.length > 5,
    );
    this.addExecutor(ExecutorType.Activate, Celestia);
    this.addExecutor(
      ExecutorType.Summon,
      9748752,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 9748752);
    this.addExecutor(ExecutorType.Summon, Trooper);
    this.addExecutor(
      ExecutorType.Activate,
      Trooper,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.bot.deck.length > 6,
    );
    this.addExecutor(ExecutorType.Summon, Armageddon);
    this.addExecutor(ExecutorType.Activate, Armageddon, () => {
      this.ai.selectCard(Plague, Necro);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Breaker);
    this.addExecutor(
      ExecutorType.Activate,
      Breaker,
      () => this.effectIsLive() && this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Plague,
      () =>
        this.bot.getMonsters().some((c) => c.level >= 3) &&
        this.bot.hand.length > 0,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Plague,
      () => this.bot.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      BlackRose,
      () =>
        this.enemy.getFieldCount() >= 3 &&
        this.enemy.getFieldCount() >= this.bot.getFieldCount(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      BlackRose,
      () => this.enemy.getFieldCount() > this.bot.getFieldCount() - 1,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Brionac,
      () => this.enemy.getFieldCount() > 0 && this.bot.hand.length > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Brionac,
      () => this.effectIsLive() && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Stardust);
    this.addExecutor(ExecutorType.Activate, Stardust, () =>
      this.defaultStardustDragonEffect(),
    );
    for (const code of [
      7391448, 26593852, 23693634, 70780151, 43385557, 29071332,
    ]) {
      this.addExecutor(ExecutorType.SpSummon, code);
    }
    this.addExecutor(ExecutorType.Activate, 7391448);
    this.addExecutor(ExecutorType.Activate, 23693634);
    this.addExecutor(ExecutorType.MonsterSet, Hamster);
    this.addExecutor(ExecutorType.Activate, Hamster, () => {
      this.ai.selectCard(Ryko);
      return true;
    });
    this.addExecutor(ExecutorType.MonsterSet, Ryko);
    this.addExecutor(
      ExecutorType.Activate,
      Ryko,
      () => this.enemy.getFieldCount() > 0,
    );
    for (const code of [Jain, Garoth, Ehren, Lyla, Aurkus, Lumina]) {
      this.addExecutor(ExecutorType.Summon, code);
    }
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  effectIsLive() {
    return (
      this.dynamicCard.location !== CardLocation.MonsterZone ||
      !this.dynamicCard.isDisabled()
    );
  }

  interruptGrave() {
    if (this.botDuel.lastChainPlayer !== 1) {
      return false;
    }
    const target = this.botDuel.chainTargets.findLast(
      (c) => c.controller === 1 && c.location === CardLocation.Grave,
    );
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  recharge() {
    if (this.bot.deck.length <= 6) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand.filter((c) => c.isCode(Lightsworn)),
      down((c) => c.isCode(Wulf)),
      down((c) => this.bot.hand.filter((copy) => copy.isCode(c.id)).length > 1),
      up((c) => c.isCode(Lumina)),
    )[0];
    if (cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    return true;
  }

  reviveLightsworn() {
    const cost = this.discard();
    if (cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(
      this.enemy.getSpells().length > 0 ? Lyla : Garoth,
      Wulf,
      Lyla,
      Jain,
      Ehren,
    );
    return true;
  }

  discard() {
    return orderBy(
      this.bot.hand.filter((c) => c !== this.dynamicCard),
      down((c) => c.isCode(Wulf, Plague, Necro)),
      down((c) => this.bot.hand.filter((copy) => copy.isCode(c.id)).length > 1),
      up((c) => c.isCode(Judgment, DarkArmed, Chaos, Honest)),
    )[0];
  }

  recoverBoss() {
    const cost = this.discard();
    if (cost == null) {
      return false;
    }
    const wanted =
      !this.bot.hasInHand(Judgment) &&
      [
        ...new Set(
          this.bot.graveyard
            .filter((c) => c.isCode(Lightsworn))
            .map((c) => c.id),
        ),
      ].length >= 4
        ? Judgment
        : Lumina;
    if (!this.bot.hasInGraveyard(wanted)) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(wanted);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const link = this.botDuel.currentChain.at(-1);
    if (link == null || link.controller !== 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (
      link.isCode(67169062) &&
      min === 5 &&
      max === 5 &&
      cards.every(
        (c) => c.controller === 0 && c.location === CardLocation.Grave,
      )
    ) {
      // Keep one copy of each Lightsworn name and preserve live graveyard effects when possible.
      const lastCopies = new Set(
        groups(
          cards.filter((c) => c.isCode(Lightsworn)),
          (c) => c.id,
        ).map((group) => group.at(-1)),
      );
      return orderBy(
        cards,
        up((c) => c.isCode(Plague, Necro)),
        up((c) => lastCopies.has(c)),
        down((c) => c.isCode(Crow, Honest, Wulf)),
      ).slice(0, 5);
    }
    if (link.isCode(Charge) && hint === 506) {
      const target = [
        this.bot.hasInHand(Lumina) ? Lyla : Lumina,
        this.enemy.getSpells().length > 0 ? Lyla : Ryko,
        Garoth,
        Jain,
      ]
        .map((id) => cards.find((c) => c.isCode(id)))
        .find((c) => c != null);
      if (target != null) {
        return [target];
      }
    }
    if (
      link.isCode(
        DarkArmed,
        Ryko,
        Celestia,
        9748752,
        Chaos,
        Brionac,
        Breaker,
        Lyla,
      ) &&
      cards.some(
        (c) =>
          c.controller === 1 &&
          (c.location === CardLocation.MonsterZone ||
            c.location === CardLocation.SpellZone),
      )
    ) {
      const targets = orderBy(
        cards.filter(
          (c) =>
            c.controller === 1 &&
            (c.location === CardLocation.MonsterZone ||
              c.location === CardLocation.SpellZone),
        ),
        down((c) => c.isFloodgate() || c.isMonsterDangerous()),
        down((c) => c.attack),
      ).slice(0, max);
      if (targets.length >= min) {
        return targets;
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default EdisonTwilightswornExecutor;
