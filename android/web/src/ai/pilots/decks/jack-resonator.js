// How to play Jack - Red Dragon Archfiend.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, largest, orderBy, smallest, up } from "../lists.js";
const Soldier = 70405001;
const Magician = 44001993;
const BlackChaos = 98684220;
const Skull = 24088928;
const Griffoh = 97462632;
const Vice = 19434243;
const Soul = 62991792;
const Darkness = 83445539;
const Vision = 98396890;
const Synkron = 77360173;
const Bone = 25784595;
const Harmonia = 70088809;
const Fuwalos = 42141493;
const Ash = 14558127;
const Ogre = 59438930;
const Droll = 94145021;
const Ritual = 33599853;
const Call = 23008320;
const CrimsonCall = 99398682;
const Gaia = 98173209;
const Burial = 81439173;
const Impulse = 40366667;
const Resonance = 17269895;
const Chains = 92936364;
const Mind = 24749710;
const King = 67809530;
const Archfiend = 70902743;
const Abyss = 9753964;
const Scarred = 87451661;
const Nova = 65541655;
const Rising = 66141736;
const Blade = 3294539;
const Quetzal = 29053656;
const Pater = 27572350;
const Storm = 94641726;
const Zalen = 4891376;
const Malong = 93125329;
const Packbit = 72444406;
const Genex = 61775475;
function pick(cards, count, ...ids) {
  return orderBy(
    cards,
    up((c) => {
      const i = ids.indexOf(c.id);
      return i < 0 ? ids.length : i;
    }),
    up((c) => c.attack),
  ).slice(0, count);
}

export class JackResonatorExecutor extends DefaultExecutor {
  usedFuwalos = false;
  droll = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () =>
        this.botDuel.player === 1 &&
        !this.droll &&
        this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1 && !this.usedFuwalos,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Abyss,
      () =>
        this.enemyChain() ||
        (this.botDuel.player === 0 &&
          this.botDuel.currentChain.length === 0 &&
          this.activateDescription === stringId(Abyss, 1)),
    );
    this.addExecutor(ExecutorType.Activate, Impulse, () => this.enemyChain());
    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ogre,
      () => this.enemyChain() && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(ExecutorType.Activate, Harmonia, () => this.enemyChain());
    this.addExecutor(ExecutorType.Activate, Zalen, () => this.enemyChain());
    this.addExecutor(ExecutorType.Activate, King);
    this.addExecutor(ExecutorType.Activate, Scarred);
    this.addExecutor(ExecutorType.Activate, Archfiend);
    this.addExecutor(ExecutorType.Activate, Nova);
    this.addExecutor(ExecutorType.Activate, Rising);
    this.addExecutor(ExecutorType.Activate, Blade);
    this.addExecutor(
      ExecutorType.Activate,
      Pater,
      () =>
        this.enemyChain() ||
        (this.botDuel.player === 0 && this.botDuel.currentChain.length === 0),
    );
    this.addExecutor(ExecutorType.Activate, Quetzal);
    this.addExecutor(ExecutorType.Activate, Storm);
    this.addExecutor(
      ExecutorType.Activate,
      Packbit,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Malong,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Genex, () => this.enemyChain());
    this.addExecutor(
      ExecutorType.Activate,
      Chains,
      () => this.enemyChain() && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Resonance,
      () => this.enemy.getMonsterCount() >= 2 || this.enemyChain(),
    );
    // Preserve Power Vice Dragon's board condition before committing Soul or Darkness.
    this.addExecutor(ExecutorType.Activate, Vice);
    this.addExecutor(ExecutorType.SpSummon, Vice);
    this.addExecutor(
      ExecutorType.Activate,
      Gaia,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Gaia),
    );
    this.addExecutor(ExecutorType.Activate, Call);
    this.addExecutor(ExecutorType.Activate, Soul);
    this.addExecutor(ExecutorType.Activate, Vision);
    this.addExecutor(ExecutorType.Activate, Synkron);
    this.addExecutor(ExecutorType.Summon, Soul);
    this.addExecutor(
      ExecutorType.Activate,
      Darkness,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        this.activateDescription === stringId(Darkness, 1) ||
        (this.haveEight() && this.bot.hasInExtra(Abyss)),
    );
    this.addExecutor(ExecutorType.SpSummon, Darkness);
    this.addExecutor(ExecutorType.SpSummon, King);
    this.addExecutor(ExecutorType.Activate, CrimsonCall);
    this.addExecutor(ExecutorType.Activate, Burial);
    this.addExecutor(ExecutorType.Activate, BlackChaos, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInSpellZone(Mind)
        : this.enemy.getFieldCount() >= 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mind,
      () =>
        this.dynamicCard.isFacedown() ||
        !this.enemyChain() ||
        (this.hand(Soldier) && this.enemy.getFieldCount() > 0),
    );
    this.addExecutor(ExecutorType.Activate, Skull);
    this.addExecutor(ExecutorType.Activate, Bone, () => this.boneEffect());
    this.addExecutor(ExecutorType.SpSummon, Rising);
    this.addExecutor(ExecutorType.SpSummon, Vision);
    this.addExecutor(ExecutorType.SpSummon, Scarred);
    this.addExecutor(ExecutorType.SpSummon, Synkron);
    this.addExecutor(ExecutorType.SpSummon, Abyss);
    this.addExecutor(
      ExecutorType.SpSummon,
      Storm,
      () => this.enemy.getFieldCount() > 0 || !this.haveEight(),
    );
    // Keep Abyss as a live negate instead of converting it into Dis Pater on an empty banished pile.
    this.addExecutor(ExecutorType.SpSummon, Pater, () => !this.field(Abyss));
    this.addExecutor(ExecutorType.SpSummon, Blade);
    this.addExecutor(
      ExecutorType.SpSummon,
      Archfiend,
      () => this.botDuel.turn > 1 || this.bot.getMonsterCount() <= 2,
    );
    this.addExecutor(ExecutorType.SpSummon, Nova);
    this.addExecutor(ExecutorType.SpSummon, Quetzal);
    this.addExecutor(ExecutorType.SpSummon, Zalen);
    this.addExecutor(
      ExecutorType.SpSummon,
      Packbit,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Genex);
    this.addExecutor(ExecutorType.Activate, Ritual);
    this.addExecutor(ExecutorType.Activate, Soldier);
    this.addExecutor(ExecutorType.Activate, Magician);
    this.addExecutor(ExecutorType.SpSummon, BlackChaos);
    this.addExecutor(
      ExecutorType.Summon,
      Bone,
      () => this.haveResonator() || this.hand(Darkness),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Vision,
      () => this.field(Bone) || this.field(Skull) || this.field(Rising),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Synkron,
      () => this.haveEight() || this.field(Vice),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Darkness,
      () => this.field(Vice) || this.field(Bone),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Ash,
      () => this.field(Vice) && !this.hand(Soul) && !this.hand(Darkness),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Griffoh,
      () => !this.bot.hasInSpellZone(Mind) && !this.hand(Mind),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Impulse, Resonance, Chains, Mind) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  field(id) {
    return this.bot.hasInMonstersZone(id);
  }

  hand(id) {
    return this.bot.hasInHand(id);
  }

  enemyChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  haveEight() {
    return this.field(King) || this.field(Scarred) || this.field(Archfiend);
  }

  haveResonator() {
    return (
      this.field(Soul) ||
      this.field(Darkness) ||
      this.field(Vision) ||
      this.field(Synkron)
    );
  }

  onNewTurn() {
    this.usedFuwalos = this.droll = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      if (card.id === Fuwalos) {
        this.usedFuwalos = true;
      }
      if (card.id === Droll) {
        this.droll = true;
      }
    }
    super.onChaining(player, card);
  }

  boneEffect() {
    if (this.dynamicCard.location === CardLocation.MonsterZone) {
      if (!this.field(Soul) && !this.field(Darkness)) {
        return false;
      }
      this.ai.selectCard(this.dynamicCard);
      return true;
    }
    if (
      !this.haveResonator() &&
      !this.hand(Darkness) &&
      !this.hand(Soul) &&
      !this.hand(Vision)
    ) {
      return false;
    }
    const spentGaia = this.bot.spellZone.find(
      (c) => c != null && c.id === Gaia && c.isFaceup(),
    );
    if (spentGaia != null && !this.hand(Skull) && !this.hand(Vision)) {
      this.ai.selectCard(spentGaia);
      return true;
    }
    const discard = this.bot.hand.filter(
      (c) => c != null && c !== this.dynamicCard,
    );
    if (discard.length === 0) {
      return false;
    }
    this.ai.selectCard(
      pick(
        discard,
        1,
        Skull,
        Vision,
        Bone,
        Fuwalos,
        Droll,
        Griffoh,
        Gaia,
        CrimsonCall,
        Ogre,
      )[0],
    );
    return true;
  }

  search() {
    if (!this.hand(Soul) && !this.field(Soul) && !this.haveEight()) {
      return [Soul, Darkness, Vice, Vision, Bone];
    }
    if (this.haveEight() && !this.hand(Synkron) && !this.field(Synkron)) {
      return [Synkron, Darkness, Vision, Chains, CrimsonCall];
    }
    if (
      !this.hand(Bone) &&
      !this.field(Bone) &&
      !this.bot.hasInGraveyard(Bone)
    ) {
      return [Bone, Vice, Darkness, Synkron, Vision];
    }
    return [Darkness, Synkron, Vision, Chains, CrimsonCall, Resonance];
  }

  onSelectOption(options) {
    if (options.length > 1) {
      const set = options.indexOf(stringId(Griffoh, 2));
      if (set >= 0) {
        return set;
      }
      const decrease = options.indexOf(stringId(Bone, 2));
      if (decrease >= 0 && (this.field(Soul) || this.field(Darkness))) {
        return decrease;
      }
      const second = options.indexOf(stringId(Zalen, 3));
      if (second >= 0 && this.enemyChain()) {
        return second;
      }
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null) || max === 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor =
      this.botDuel.currentChain.findLast((c) => c != null && c.controller === 0)
        ?.id ?? 0;
    const n = largest(Math, 1, min);
    if (
      actor === Abyss ||
      actor === Chains ||
      actor === Soldier ||
      actor === Magician ||
      actor === Storm ||
      actor === Packbit ||
      actor === Malong ||
      actor === Harmonia ||
      actor === BlackChaos ||
      actor === Pater
    ) {
      const enemy = orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      );
      if (enemy.length >= n) {
        const source = this.botDuel.currentChain.findLast(
          (c) => c != null && c.controller === 1,
        );
        if (n === 1 && source != null && enemy.includes(source)) {
          return [source];
        }
        return enemy.slice(0, n);
      }
    }
    if (
      actor === Harmonia &&
      cards.every((c) => c.location === CardLocation.Extra)
    ) {
      return pick(
        cards,
        smallest(Math, cards.length, max),
        Malong,
        Packbit,
        Storm,
        Zalen,
        Genex,
      );
    }
    if (actor === Bone) {
      return pick(cards, n, Vision, Synkron, Soul, Darkness);
    }
    if (actor === Rising) {
      return pick(cards, n, Vision, Soul, Darkness, Synkron);
    }
    if (actor === Vice && !this.hand(Darkness)) {
      return pick(cards, n, Darkness, Soul, Vision, Synkron);
    }
    if (actor === Soul && !this.hand(Bone) && !this.bot.hasInGraveyard(Bone)) {
      return pick(cards, n, Bone, Synkron, Vision);
    }
    if (
      actor === Vice ||
      actor === Soul ||
      actor === Call ||
      actor === CrimsonCall
    ) {
      return pick(cards, n, this.search());
    }
    if (actor === Burial) {
      return pick(
        cards,
        n,
        !this.hand(Bone) && this.haveResonator() ? Bone : Skull,
        Vision,
        Skull,
      );
    }
    if (actor === King || actor === Gaia || actor === Vision) {
      if (hint === 509) {
        return pick(cards, n, Archfiend, Scarred);
      }
      if (
        actor === King &&
        !this.hand(Gaia) &&
        !this.bot.hasInSpellZone(Gaia)
      ) {
        return pick(cards, n, Gaia, Soul, CrimsonCall);
      }
      if (actor === Gaia && !this.hand(Soul) && !this.haveResonator()) {
        return pick(cards, n, Soul, Vice, CrimsonCall, Chains);
      }
      if (this.haveEight() && !this.hand(Synkron) && !this.hand(CrimsonCall)) {
        return pick(cards, n, CrimsonCall, Gaia, Chains, Vice);
      }
      return pick(
        cards,
        n,
        this.bot.hasInSpellZone(Gaia) || this.hand(Gaia) ? Chains : Gaia,
        Chains,
        Resonance,
        Vice,
        Soul,
      );
    }
    if (actor === Mind) {
      if (hint === 506) {
        return pick(cards, n, Skull, Soldier, Magician, BlackChaos);
      }
      if (hint === 509) {
        return pick(cards, n, Soldier, Magician, BlackChaos);
      }
      if (cards.every((c) => c.location === CardLocation.Hand)) {
        return pick(cards, n, Skull, Bone, Vision, Fuwalos, Droll, Gaia);
      }
    }
    if (actor === Skull || actor === Ritual) {
      if (
        cards.every((c) => c.location === CardLocation.Hand) ||
        hint === 506
      ) {
        return pick(
          cards,
          n,
          this.enemy.getFieldCount() > 0 ? Soldier : Magician,
          Magician,
          Soldier,
          BlackChaos,
        );
      }
      return orderBy(
        cards,
        up((c) =>
          c.location === CardLocation.Grave
            ? 0
            : c.location === CardLocation.Hand
              ? 1
              : 2,
        ),
        down((c) => c.isCode(Griffoh)),
        down((c) => c.level),
      ).slice(0, n);
    }
    if (actor === Blade) {
      return pick(cards, n, BlackChaos, Magician, Soldier);
    }
    if (actor === Nova) {
      return pick(cards, n, Impulse, Gaia, Soul, Call, Ash, Vice);
    }
    if (actor === Synkron) {
      return pick(cards, n, Vision, Soul, Darkness);
    }
    if (actor === Resonance || actor === Quetzal) {
      return pick(
        cards,
        hint === 509 ? smallest(Math, max, cards.length) : n,
        King,
        Abyss,
        Storm,
        Archfiend,
        Scarred,
        Rising,
      );
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default JackResonatorExecutor;
