// How to play Varis - Rokket.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, groups, largest, orderBy, smallest, up } from "../lists.js";
const Veiler = 97268402;
const Droll = 94145021;
const Synchron = 48355999;
const Ogre = 59438930;
const Ash = 14558127;
const Tracer = 68464358;
const Caliber = 67127799;
const Fuwalos = 42141493;
const Loader = 25554552;
const Barrage = 53481938;
const Destrudo = 5560911;
const Phantazmay = 78661338;
const Absorouter = 67748760;
const Interlock = 38129297;
const Boot = 36668118;
const Quick = 31443476;
const Triple = 89875646;
const Impermanence = 10045474;
const Impulse = 40366667;
const Fatal = 84464389;
const Archfiend = 70902743;
const Scarred = 87451661;
const Abyss = 9753964;
const Pater = 27572350;
const Quetzal = 29053656;
const Nova = 65541655;
const Pisty = 13143275;
const Striker = 73539069;
const Masquerena = 65741786;
const Knight = 29301450;
const Breach = 90011273;
const Tris = 3957130;
const Fancy = 4993187;
const Borrelend = 98630720;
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

export class VarisRokketExecutor extends DefaultExecutor {
  used = new Set();
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () =>
        this.botDuel.player === 1 &&
        !this.used.has(Droll) &&
        this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1 && !this.used.has(Fuwalos),
    );
    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ogre,
      () => this.enemyChain() && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(ExecutorType.Activate, Impulse, () => this.enemyChain());
    this.addExecutor(ExecutorType.Activate, Veiler, () =>
      this.defaultEffectVeiler(),
    );
    this.addExecutor(ExecutorType.Activate, Impermanence, () =>
      this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(ExecutorType.Activate, Phantazmay);
    this.addExecutor(
      ExecutorType.Activate,
      Abyss,
      () =>
        this.activateDescription === stringId(Abyss, 1) || this.targetSource(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Pater,
      () =>
        this.enemyChain() ||
        (this.botDuel.player === 0 && this.botDuel.currentChain.length === 0),
    );
    this.addExecutor(ExecutorType.Activate, Scarred);
    this.addExecutor(ExecutorType.Activate, Archfiend);
    this.addExecutor(ExecutorType.Activate, Nova);
    this.addExecutor(ExecutorType.Activate, Quetzal);
    // A Borrel Link targeting Barrage lets Barrage replace itself before the Link
    // resolves. Breachborrel then sees its target missing and can bring out a Rokket.
    this.addExecutor(ExecutorType.Activate, Barrage, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        this.ai.selectCard(Absorouter, Destrudo, Loader, Synchron);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Breach, () => {
      if (this.activateDescription !== stringId(Breach, 1)) {
        return true;
      }
      if (!this.field(Barrage)) {
        return false;
      }
      this.ai.selectCard(Barrage);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Tris, () => this.recycle());
    this.addExecutor(ExecutorType.Activate, Striker, () => this.recycle());
    this.addExecutor(ExecutorType.Activate, Borrelend, () => {
      const target = this.opposingSource();
      if (target == null || !this.rokketInGrave()) {
        return false;
      }
      this.ai.selectCard(target);
      this.ai.selectNextCard(Tracer, Barrage, Loader, Synchron, Caliber);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Knight,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Masquerena,
      () => this.botDuel.player === 1 && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Fancy, () => this.enemyChain());
    this.addExecutor(ExecutorType.Activate, Pisty);
    this.addExecutor(
      ExecutorType.Activate,
      Loader,
      () => this.dynamicCard.location === CardLocation.MonsterZone,
    );
    this.addExecutor(ExecutorType.Activate, Absorouter);
    this.addExecutor(ExecutorType.Activate, Synchron);
    this.addExecutor(
      ExecutorType.Activate,
      Fatal,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Interlock);
    // Preserve a way to put a Rokket and Absorouter on the board together. Linking
    // Loader away before Absorouter comes down would strand the latter in hand.
    this.addExecutor(ExecutorType.Activate, Quick);
    this.addExecutor(ExecutorType.SpSummon, Absorouter);
    this.addExecutor(ExecutorType.Summon, Loader, () => !this.used.has(Loader));
    this.addExecutor(
      ExecutorType.Summon,
      Synchron,
      () =>
        this.bot.hasInGraveyard(Absorouter) ||
        this.bot.hasInGraveyard(Destrudo),
    );
    this.addExecutor(ExecutorType.SpSummon, Caliber);
    this.addExecutor(
      ExecutorType.Activate,
      Boot,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Boot),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Triple,
      () =>
        (this.botDuel.player === 0 && this.botDuel.currentChain.length === 0) ||
        this.enemyChain(),
    );
    this.addExecutor(ExecutorType.SpSummon, Abyss);
    this.addExecutor(
      ExecutorType.SpSummon,
      Breach,
      () => this.bodies() >= 2 && this.rokketPresent(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Tris,
      () => this.bodies() >= 2 && this.rokketPresent(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Borrelend,
      () => this.bodies() + (this.field(Fatal) ? 1 : 0) >= 3,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Striker,
      () => this.rokketPresent() && !this.field(Barrage),
    );
    this.addExecutor(ExecutorType.Summon, Tracer);
    this.addExecutor(ExecutorType.Summon, Caliber);
    this.addExecutor(ExecutorType.Summon, Loader);
    this.addExecutor(ExecutorType.Summon, Synchron);
    this.addExecutor(ExecutorType.Summon, Barrage);
    this.addExecutor(ExecutorType.Activate, Tracer, () =>
      this.extendWithTracer(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Caliber,
      () => this.hand(Loader) || this.hand(Absorouter) || this.hand(Barrage),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Destrudo,
      () => this.bodies() >= 1 && this.botDuel.player === 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Pisty,
      () => this.field(Tris) || this.field(Breach),
    );
    this.addExecutor(ExecutorType.SpSummon, Scarred);
    this.addExecutor(ExecutorType.SpSummon, Pater);
    this.addExecutor(ExecutorType.SpSummon, Nova);
    this.addExecutor(ExecutorType.SpSummon, Quetzal);
    this.addExecutor(
      ExecutorType.SpSummon,
      Archfiend,
      () => this.botDuel.turn > 1 && this.bot.getMonsterCount() <= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Knight,
      () => this.enemy.getMonsterCount() > 0 && this.bodies() >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Masquerena,
      () => this.bodies() >= 3,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Triple, Quick, Impulse, Impermanence) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  enemyChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  field(id) {
    return this.bot.hasInMonstersZone(id);
  }

  hand(id) {
    return this.bot.hasInHand(id);
  }

  body(c) {
    return c.isCode(
      Loader,
      Tracer,
      Barrage,
      Synchron,
      Caliber,
      Absorouter,
      Destrudo,
      Phantazmay,
      Striker,
      Breach,
      Tris,
      Pisty,
    );
  }

  bodies() {
    return this.bot.getMonsters().filter((a) => this.body(a)).length;
  }

  rokketPresent() {
    return this.bot
      .getMonsters()
      .some((c) => c.isCode(Loader, Tracer, Barrage, Synchron, Caliber));
  }

  rokketInGrave() {
    return (
      this.bot.hasInGraveyard(Loader) ||
      this.bot.hasInGraveyard(Tracer) ||
      this.bot.hasInGraveyard(Barrage) ||
      this.bot.hasInGraveyard(Synchron) ||
      this.bot.hasInGraveyard(Caliber)
    );
  }

  onNewTurn() {
    this.used.clear();
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      this.used.add(card.id);
    }
    super.onChaining(player, card);
  }

  opposingSource() {
    if (!this.enemyChain()) {
      return null;
    }
    const source = this.botDuel.currentChain.findLast(
      (c) => c != null && c.controller === 1,
    );
    return source != null &&
      source.location === CardLocation.MonsterZone &&
      source.isFaceup()
      ? source
      : null;
  }

  targetSource() {
    const source = this.opposingSource();
    if (source == null) {
      return false;
    }
    this.ai.selectCard(source);
    return true;
  }

  recycle() {
    if (this.activateDescription !== stringId(this.dynamicCard.id, 1)) {
      return true;
    }
    if (
      !this.field(Barrage) &&
      (this.dynamicCard.id !== Tris || !this.bot.hasInSpellZone(Boot))
    ) {
      return false;
    }
    this.ai.selectCard(this.field(Barrage) ? Barrage : Boot);
    this.ai.selectNextCard(
      Tracer,
      Caliber,
      Synchron,
      Loader,
      Barrage,
      Absorouter,
    );
    return true;
  }

  extendWithTracer() {
    let spent = this.bot.spellZone.find(
      (c) =>
        c != null &&
        c.isFaceup() &&
        c.isCode(Striker, Pisty, Breach, Quick, Triple, Interlock),
    );
    if (
      spent == null &&
      !this.hand(Synchron) &&
      !this.hand(Caliber) &&
      !this.hand(Loader) &&
      !this.hand(Barrage)
    ) {
      spent = this.bot.spellZone.find(
        (c) => c != null && c.id === Boot && c.isFaceup(),
      );
    }
    if (spent == null) {
      return false;
    }
    this.ai.selectCard(spent);
    return true;
  }

  summonOrder() {
    if (!this.used.has(Loader) && !this.field(Loader)) {
      return [Loader, Barrage, Tracer, Synchron, Caliber];
    }
    if (
      !this.used.has(Barrage) &&
      (this.field(Breach) || this.field(Tris) || this.field(Striker))
    ) {
      return [Barrage, Tracer, Synchron, Caliber];
    }
    if (this.field(Scarred) || this.field(Archfiend) || this.field(Fatal)) {
      return [Synchron, Tracer, Barrage, Caliber];
    }
    return [Tracer, Caliber, Barrage, Synchron, Loader];
  }

  onSelectOption(options) {
    const summon = options.indexOf(stringId(Triple, 1));
    if (summon >= 0) {
      return summon;
    }
    return super.onSelectOption(options);
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Triple, 4) || desc === stringId(Breach, 2)) {
      return true;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null) || max === 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor =
      this.botDuel.currentChain.findLast((c) => c != null && c.controller === 0)
        ?.id ?? 0;
    const n = largest(Math, min, 1);
    if (
      actor === Knight ||
      actor === Fatal ||
      actor === Borrelend ||
      actor === Pater
    ) {
      const enemy = orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      );
      if (enemy.length > 0 && n === 1) {
        return enemy.slice(0, 1);
      }
      if (actor === Knight && n === 2 && enemy.length > 0) {
        const ours = cards.filter((c) => c.controller === 0);
        if (ours.length > 0) {
          return pick(ours, 1, Knight, Striker, Loader).concat(
            enemy.slice(0, 1),
          );
        }
      }
    }
    if (actor === Loader && hint === 506) {
      return pick(cards, n, Absorouter, Destrudo, Phantazmay);
    }
    if (actor === Absorouter && hint === 506) {
      return pick(
        cards,
        n,
        this.field(Breach) && !this.hand(Barrage) ? Barrage : Caliber,
        Caliber,
        Tracer,
        Loader,
        Synchron,
      );
    }
    if (actor === Breach && hint === 506) {
      return pick(cards, n, Triple);
    }
    if (
      actor === Triple &&
      cards.every((c) => c.location === CardLocation.Grave)
    ) {
      return pick(
        cards,
        n,
        Absorouter,
        Destrudo,
        Loader,
        Tracer,
        Striker,
        Pisty,
      );
    }
    if (actor === Barrage && hint === 509) {
      const chosen = groups(
        pick(cards, cards.length, this.summonOrder()),
        (c) => c.location,
      )
        .map((g) => g[0])
        .slice(0, max);
      if (chosen.length >= min) {
        return chosen;
      }
    }
    if (actor === Boot && hint === 509) {
      const chosen = groups(
        pick(cards, cards.length, this.summonOrder()),
        (c) => c.id,
      )
        .map((g) => g[0])
        .slice(0, max);
      if (chosen.length >= min) {
        return chosen;
      }
    }
    if (
      hint === 509 &&
      (actor === Triple ||
        actor === Breach ||
        actor === Quick ||
        actor === Tracer ||
        actor === Caliber ||
        actor === Pisty ||
        actor === Borrelend)
    ) {
      return pick(cards, n, this.summonOrder());
    }
    if (actor === Interlock) {
      return pick(
        cards,
        n,
        Fatal,
        Striker,
        Breach,
        Loader,
        Barrage,
        Synchron,
        Caliber,
        Tracer,
      );
    }
    if (actor === Fatal && hint === 506) {
      return pick(
        cards,
        n,
        this.hand(Caliber) ? Tracer : Caliber,
        Tracer,
        Barrage,
        Synchron,
        Loader,
      );
    }
    if (actor === Nova) {
      return pick(cards, n, Quick, Triple, Impulse, Ash, Barrage, Tracer);
    }
    if (actor === Quetzal && hint === 509) {
      return pick(
        cards,
        smallest(Math, cards.length, max),
        Abyss,
        Pater,
        Scarred,
        Archfiend,
      );
    }
    if (actor === Masquerena || actor === Fancy) {
      return pick(cards, n, Borrelend, Fancy, Knight);
    }
    if (
      actor === Phantazmay &&
      cards.every((c) => c.location === CardLocation.Hand)
    ) {
      return pick(
        cards,
        n,
        Phantazmay,
        Fuwalos,
        Destrudo,
        Interlock,
        Boot,
        Synchron,
      );
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default VarisRokketExecutor;
