// How to play Jaden - HERO.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, largest, orderBy, up } from "../lists.js";
const Neos = 89943723;
const Stratos = 40044918;
const Mist = 50720316;
const Liquid = 59392529;
const Blazeman = 63060238;
const Crow = 10808715;
const Furnace = 58288218;
const Vyon = 27780618;
const Increase = 22865492;
const Fountain = 66206748;
const Faris = 18094166;
const Malicious = 9411399;
const Denier = 16605586;
const Dolphin = 17955766;
const Ejector = 30875635;
const Keeper = 40740224;
const Fuwalos = 42141493;
const Purulia = 84192580;
const Lives = 8949584;
const Destiny = 52947044;
const Shuffle = 10186633;
const Mask = 21143940;
const Miracle = 45906428;
const ECall = 213326;
const Poly = 24094653;
const Droplet = 24299458;
const Burial = 81439173;
const Droll = 94145021;
const Rota = 32807846;
const Contact = 75047173;
const Wake = 32828466;
const Phoenix = 60461804;
const Sunrise = 22908820;
const Rage = 93347961;
const Voltic = 19222426;
const Wingman = 56733747;
const DarkLaw = 58481572;
const Chaos = 23204029;
const Cross = 58004362;
const Devicer = 19324993;
const Driver = 1948619;
const Zero = 40854197;
function boss(id) {
  return (
    id === Phoenix ||
    id === Chaos ||
    id === Wingman ||
    id === DarkLaw ||
    id === Wake ||
    id === Sunrise
  );
}
function pick(cards, count, ...order) {
  return orderBy(
    cards,
    up((c) => {
      const n = order.indexOf(c.id);
      return n >= 0 ? n : order.length;
    }),
    up((c) => c.attack),
  ).slice(0, count);
}

export class JadenHeroExecutor extends DefaultExecutor {
  mulcharmy = false;
  droll = false;
  used = new Set();
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () =>
        this.theirTurn() && !this.droll && this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Purulia,
      () =>
        this.theirTurn() && !this.droll && this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.theirTurn() && !this.mulcharmy,
    );
    this.addExecutor(ExecutorType.Activate, DarkLaw);
    this.addExecutor(
      ExecutorType.Activate,
      Phoenix,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        (this.enemy.getFieldCount() > 0 && this.botDuel.lastChainPlayer !== 0),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Contact,
      () => this.theirTurn() && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droplet,
      () => this.opposingEffect() && this.enemy.getMonsterCount() > 0,
    );
    // Lives must resolve before putting a monster on the board. Increase converts Faris
    // into Vyon without spending the Normal Summon.
    this.addExecutor(ExecutorType.Activate, Lives);
    this.addExecutor(ExecutorType.Activate, ECall);
    this.addExecutor(ExecutorType.Activate, Rota);
    this.addExecutor(ExecutorType.Activate, Burial);
    this.addExecutor(ExecutorType.Activate, Stratos);
    this.addExecutor(ExecutorType.Activate, Mist);
    this.addExecutor(ExecutorType.Activate, Liquid);
    this.addExecutor(ExecutorType.Activate, Faris, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        this.ai.selectCard(
          Malicious,
          Mist,
          Fountain,
          Denier,
          Faris,
          Furnace,
          Increase,
          Blazeman,
          Liquid,
          Ejector,
          Crow,
          Stratos,
          Vyon,
        );
      }
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Increase,
      () =>
        this.dynamicCard.location !== CardLocation.SpellZone ||
        this.bot
          .getMonsters()
          .some((c) =>
            c.isCode(Faris, Stratos, Mist, Ejector, Malicious, Denier),
          ),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Vyon,
      () => !this.hand(Poly) || !this.used.has(Vyon),
    );
    this.addExecutor(ExecutorType.Activate, Crow);
    this.addExecutor(ExecutorType.Activate, Furnace);
    this.addExecutor(ExecutorType.Activate, Ejector);
    this.addExecutor(ExecutorType.Activate, Fountain);
    this.addExecutor(ExecutorType.Activate, Keeper);
    this.addExecutor(ExecutorType.Activate, Blazeman, () => !this.hand(Poly));
    this.addExecutor(
      ExecutorType.Summon,
      Liquid,
      () => this.bot.hasInGraveyard(Mist) || this.bot.hasInGraveyard(Stratos),
    );
    this.addExecutor(ExecutorType.Summon, Vyon, () => !this.used.has(Vyon));
    this.addExecutor(
      ExecutorType.Summon,
      Stratos,
      () => !this.used.has(Stratos),
    );
    this.addExecutor(ExecutorType.Summon, Crow);
    this.addExecutor(ExecutorType.Summon, Blazeman, () => !this.hand(Poly));
    this.addExecutor(ExecutorType.Activate, Shuffle, () =>
      this.dynamicCard.location === CardLocation.Grave
        ? !this.bot.hasInGraveyard(Neos)
        : this.field(Ejector) || this.field(Stratos) || this.field(Dolphin),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Malicious,
      () => this.bot.getMonsterCount() < 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Denier,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.used.has(Malicious),
    );
    this.addExecutor(ExecutorType.Activate, Cross);
    this.addExecutor(ExecutorType.Activate, Devicer);
    this.addExecutor(ExecutorType.Activate, Driver);
    this.addExecutor(
      ExecutorType.SpSummon,
      Cross,
      () =>
        !this.used.has(Cross) &&
        (this.bot.hasInGraveyard(Malicious) ||
          this.bot.hasInGraveyard(Denier)) &&
        this.linkBodies() >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Devicer,
      () =>
        !this.used.has(Devicer) &&
        !this.hand(Neos) &&
        !this.bot.hasInGraveyard(Neos) &&
        this.bot.hasInExtra(Wingman) &&
        this.linkBodies() >= 2 &&
        this.hand(Poly),
    );
    this.addExecutor(ExecutorType.Activate, Rage);
    this.addExecutor(
      ExecutorType.Activate,
      Sunrise,
      () => this.enemy.getFieldCount() > 0 || !this.used.has(Sunrise),
    );
    this.addExecutor(ExecutorType.Activate, Wingman);
    this.addExecutor(
      ExecutorType.Activate,
      Voltic,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Wake);
    this.addExecutor(
      ExecutorType.Activate,
      Chaos,
      () => this.opposingEffect() && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Poly,
      () =>
        this.hand(Neos) ||
        this.bot.getMonsters().some((c) => !boss(c.id)) ||
        this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, Miracle);
    // Fusion Destiny locks all further summons to DARK HERO monsters.
    this.addExecutor(ExecutorType.Activate, Destiny);
    // Do not chain Mask Change to Faris before it can place Increase.
    this.addExecutor(
      ExecutorType.Activate,
      Mask,
      () =>
        this.botDuel.currentChain.length === 0 &&
        !this.field(DarkLaw) &&
        this.bot.hasInExtra(DarkLaw) &&
        this.bot
          .getMonsters()
          .some(
            (c) =>
              c.isFaceup() &&
              c.isCode(
                Mist,
                Malicious,
                Vyon,
                Faris,
                Increase,
                Crow,
                Cross,
                Devicer,
                Denier,
              ),
          ),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Mist,
      () => this.hand(Mask) || this.hand(Poly),
    );
    this.addExecutor(ExecutorType.Summon, Stratos);
    this.addExecutor(ExecutorType.Summon, Liquid);
    this.addExecutor(ExecutorType.Summon, Vyon);
    this.addExecutor(ExecutorType.Summon, Ejector);
    this.addExecutor(ExecutorType.Summon, Fountain);
    this.addExecutor(
      ExecutorType.SpSummon,
      Driver,
      () => this.linkBodies() >= 3 && this.hand(Poly),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Contact, Mask, Droplet) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  onNewTurn() {
    this.used.clear();
    this.mulcharmy = this.droll = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      this.used.add(card.id);
      if (card.isCode(Purulia, Fuwalos)) {
        this.mulcharmy = true;
      }
      if (card.id === Droll) {
        this.droll = true;
      }
    }
    super.onChaining(player, card);
  }

  hand(id) {
    return this.bot.hasInHand(id);
  }

  field(id) {
    return this.bot.hasInMonstersZone(id);
  }

  opposingEffect() {
    return this.botDuel.lastChainPlayer === 1;
  }

  theirTurn() {
    return this.botDuel.player === 1;
  }

  linkBodies() {
    return this.bot
      .getMonsters()
      .some((c) => boss(c.id) || c.isCode(Rage, Zero, Voltic))
      ? 0
      : this.bot.getMonsters().length;
  }

  search() {
    if (
      !this.hand(Faris) &&
      !this.used.has(Faris) &&
      !this.used.has(Vyon) &&
      !this.hand(Vyon) &&
      this.bot.hand.some((c) =>
        c.isCode(Mist, Fountain, Denier, Malicious, Furnace),
      )
    ) {
      return [Faris, Vyon, Mist, Crow, Stratos];
    }
    if (this.hand(Faris) && !this.hand(Malicious) && !this.hand(Mist)) {
      return [Mist, Malicious, Fountain, Crow];
    }
    if (!this.used.has(Vyon) && !this.hand(Vyon)) {
      return [Vyon, Stratos, Ejector, Blazeman, Mist];
    }
    if (!this.hand(Crow) && !this.used.has(Crow)) {
      return [Crow, Stratos, Furnace, Liquid, Ejector];
    }
    return [
      this.hand(Poly) ? Liquid : Furnace,
      Ejector,
      Fountain,
      Mist,
      Stratos,
    ];
  }

  onSelectOption(options) {
    const search = options.indexOf(stringId(Stratos, 2));
    if (search >= 0 && options.length > 1) {
      return search;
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
    const n = largest(Math, min, 1);
    if (actor === Phoenix && hint === 502) {
      const mine = cards.filter((c) => c.controller === 0);
      const theirs = orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      );
      if (min === 1 && theirs.length > 0) {
        return theirs.slice(0, 1);
      }
      if (mine.length > 0 && (min === 1 || theirs.length > 0)) {
        return pick(mine, 1, Zero, Mist, Malicious, Phoenix).concat(
          theirs.slice(0, min - 1),
        );
      }
    }
    if (actor === Phoenix && hint === 509) {
      return pick(cards, n, Phoenix, Malicious, Denier);
    }
    if (
      actor === Wingman ||
      actor === Sunrise ||
      actor === Chaos ||
      actor === Droplet
    ) {
      const targets = orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      );
      if (targets.length >= n) {
        const source = this.botDuel.currentChain.findLast(
          (c) => c != null && c.controller === 1,
        );
        if (
          source != null &&
          targets.includes(source) &&
          n === 1 &&
          actor !== Wingman
        ) {
          return [source];
        }
        return targets.slice(0, actor === Wingman ? max : n);
      }
    }
    if (
      cards.every(
        (c) => c.controller === 0 && c.location === CardLocation.Hand,
      ) &&
      (hint === 501 ||
        hint === 504 ||
        actor === Furnace ||
        actor === Liquid ||
        actor === Faris)
    ) {
      return pick(
        cards,
        n,
        Malicious,
        Mist,
        Fountain,
        Denier,
        Faris,
        Furnace,
        Increase,
        Dolphin,
        Purulia,
        Fuwalos,
      );
    }
    if (
      actor === Destiny ||
      actor === Poly ||
      actor === Miracle ||
      actor === Contact
    ) {
      if (cards.every((c) => c.location === CardLocation.Extra)) {
        if (actor === Destiny) {
          return pick(cards, n, Phoenix);
        }
        if (actor === Contact) {
          return pick(cards, n, Wingman, Chaos, Phoenix, Zero, Sunrise);
        }
        if (this.enemy.getFieldCount() >= this.bot.getFieldCount() + 3) {
          return pick(cards, n, Voltic, Wingman, Sunrise, Phoenix);
        }
        if (actor === Miracle) {
          return pick(cards, n, Chaos, Wingman, Sunrise, Zero, Wake, Rage);
        }
        return pick(
          cards,
          n,
          this.hand(Neos) || this.field(Neos) ? Rage : Sunrise,
          Sunrise,
          Chaos,
          Phoenix,
          Wingman,
          Zero,
          Rage,
        );
      }
      if (actor === Destiny) {
        return pick(cards, n, Malicious, Denier, Furnace);
      }
      if (actor === Contact) {
        return pick(cards, n, Neos, Rage, Furnace, Fountain);
      }
      return pick(
        cards,
        n,
        Neos,
        Liquid,
        Mist,
        Malicious,
        Fountain,
        Furnace,
        Ejector,
        Stratos,
        Denier,
        Vyon,
        Increase,
        Crow,
        Devicer,
      );
    }
    if (actor === Lives) {
      return pick(
        cards,
        n,
        this.hand(Stratos) ? Mist : Stratos,
        Stratos,
        Mist,
        Blazeman,
      );
    }
    if (actor === Cross && hint === 509) {
      return pick(cards, n, Phoenix, Malicious, Denier);
    }
    if (
      actor === Mist &&
      hint === 506 &&
      !this.hand(Vyon) &&
      !this.used.has(Vyon)
    ) {
      return pick(cards, n, Vyon, Stratos, Crow);
    }
    if (actor === ECall && hint === 506) {
      return pick(
        cards,
        n,
        this.hand(Stratos) ? Ejector : Stratos,
        Ejector,
        Mist,
        Blazeman,
        Liquid,
      );
    }
    if (
      (actor === Stratos ||
        actor === Mist ||
        actor === Rota ||
        actor === Cross) &&
      hint === 506
    ) {
      return pick(cards, n, this.search());
    }
    if (actor === Devicer) {
      return pick(cards, n, Wingman, Neos);
    }
    if (actor === Rage) {
      return pick(cards, n, Sunrise, Contact);
    }
    if (actor === Mask) {
      return pick(
        cards,
        n,
        DarkLaw,
        Mist,
        Increase,
        Malicious,
        Denier,
        Vyon,
        Faris,
        Crow,
        Devicer,
        Cross,
      );
    }
    if (
      actor === Vyon ||
      actor === Burial ||
      (actor === Crow && hint === 503)
    ) {
      if (cards.every((c) => c.location === CardLocation.Grave)) {
        return pick(
          cards,
          n,
          Faris,
          Mist,
          Increase,
          Stratos,
          Ejector,
          Vyon,
          Denier,
        );
      }
      return pick(
        cards,
        n,
        !this.used.has(Mist) ? Mist : Malicious,
        Malicious,
        Denier,
        Mist,
        Fountain,
      );
    }
    if (actor === Faris) {
      return pick(cards, n, Increase, Malicious, Mist, Fountain, Denier);
    }
    if (actor === Increase) {
      return pick(cards, n, Faris, Vyon, Malicious, Stratos, Mist);
    }
    if (actor === Shuffle) {
      return pick(
        cards,
        n,
        cards.every((c) => c.location === CardLocation.Deck) ? Mist : Ejector,
        Stratos,
        Blazeman,
        Mist,
      );
    }
    if (actor === Furnace && hint === 506) {
      return pick(cards, n, this.hand(Poly) ? Mask : Poly, Mask);
    }
    if (actor === Crow) {
      return pick(cards, n, Furnace, Fountain);
    }
    if (
      actor === Fountain ||
      actor === Liquid ||
      actor === Keeper ||
      actor === Wake
    ) {
      return pick(
        cards,
        n,
        Mist,
        Vyon,
        Stratos,
        Ejector,
        Crow,
        Blazeman,
        Liquid,
      );
    }
    if (actor === Denier) {
      return pick(cards, n, Malicious);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default JadenHeroExecutor;
