// How to play Yuma - Utopia.
import { CardLocation, CardType, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, groups, orderBy, smallest, up } from "../lists.js";
const Warrior = 62880279;
const Coat = 23720856;
const Glove = 59724555;
const Knight = 62006866;
const Ganbara = 9491461;
const Goblin = 35886170;
const Kage = 55088578;
const Magic = 12908094;
const Onomat = 8512558;
const Pickup = 85119159;
const Paira = 6595475;
const Rota = 32807846;
const Ascended = 4647954;
const RankUp = 67517351;
const Sage = 31123642;
const Girl = 88917691;
const Magician = 86331741;
const Barrier = 96004535;
const Utopia = 84013237;
const Ray = 56840427;
const Dragonar = 95134948;
const Hope = 63767246;
const Lord = 8165596;
const Future = 65305468;
const Draco = 26973555;
const Zexal = 41522092;
const Emissary = 76504386;
const Zeus = 90448279;
const Tornado = 6983839;
const Exciton = 46772449;
const Ash = 14558127;
const Imperm = 10045474;
const Droll = 94145021;
const Fuwalos = 42141493;
const Droplet = 24299458;
function pick(cards, count, ...order) {
  return orderBy(
    cards,
    up((c) => {
      const rank = order.indexOf(c.id);
      return rank < 0 ? order.length : rank;
    }),
  ).slice(0, count);
}

export class YumaUtopiaExecutor extends DefaultExecutor {
  drew = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Imperm,
      () => this.theirLink && this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () =>
        this.botDuel.player === 1 &&
        this.botDuel.lastChainPlayer !== 0 &&
        !this.drew,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1 && !this.drew,
    );
    this.addExecutor(ExecutorType.Activate, Lord, () => this.theirLink);
    this.addExecutor(ExecutorType.Activate, Draco, () => this.theirLink);
    this.addExecutor(ExecutorType.Activate, Hope, () => this.theirLink);
    this.addExecutor(
      ExecutorType.Activate,
      Zexal,
      () => this.theirLink || this.activateDescription === -1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Barrier,
      () => this.dynamicCard.location === CardLocation.Grave || this.theirLink,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droplet,
      () =>
        this.enemy
          .getMonsters()
          .some(
            (c) =>
              c.isFaceup() &&
              !c.isDisabled() &&
              (c.attack >= 2500 || this.botDuel.currentChain.includes(c)),
          ) &&
        (this.theirLink ||
          (this.botDuel.player === 0 &&
            this.botDuel.currentChain.length === 0)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Zeus,
      () =>
        this.enemy.getFieldCount() > this.bot.getFieldCount() &&
        this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Exciton,
      () => this.enemy.getFieldCount() > this.bot.getFieldCount(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Tornado,
      () =>
        this.enemy.getSpellCountWithoutField() > 0 &&
        this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Emissary,
      () => this.theirLink || this.activateDescription === -1,
    );
    this.addExecutor(ExecutorType.Activate, Dragonar);
    this.addExecutor(ExecutorType.Activate, RankUp);
    // Ascended Sage grants Utopia a distinct on-summon effect to search Utopiforce.
    this.addExecutor(
      ExecutorType.Activate,
      Utopia,
      () =>
        (this.botDuel.player === 0 &&
          this.enemy.battlingMonster == null &&
          this.bot.battlingMonster == null) ||
        (this.botDuel.player === 1 &&
          this.enemy.battlingMonster != null &&
          (this.bot.battlingMonster == null ||
            this.enemy.battlingMonster.attack >=
              this.bot.battlingMonster.getDefensePower())),
    );
    this.addExecutor(ExecutorType.Activate, Girl);
    this.addExecutor(ExecutorType.Activate, Sage);
    this.addExecutor(ExecutorType.Activate, Magician);
    this.addExecutor(
      ExecutorType.Activate,
      Pickup,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        this.dynamicCard.isFacedown(),
    );
    this.addExecutor(ExecutorType.Activate, Rota);
    this.addExecutor(ExecutorType.Activate, Paira);
    // Put Ascended on the board while the summon condition is still satisfied.
    this.addExecutor(ExecutorType.SpSummon, Ascended);
    this.addExecutor(ExecutorType.Activate, Ascended);
    this.addExecutor(ExecutorType.Activate, Warrior);
    this.addExecutor(ExecutorType.Activate, Glove);
    this.addExecutor(ExecutorType.Activate, Coat);
    this.addExecutor(ExecutorType.Activate, Knight);
    this.addExecutor(ExecutorType.Activate, Goblin);
    this.addExecutor(ExecutorType.Activate, Onomat);
    this.addExecutor(ExecutorType.Activate, Ganbara);
    this.addExecutor(ExecutorType.Activate, Kage);
    this.addExecutor(ExecutorType.SpSummon, Kage);
    this.addExecutor(ExecutorType.SpSummon, Coat);
    this.addExecutor(ExecutorType.SpSummon, Ray, () =>
      this.bot.hasInHand(RankUp),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Utopia,
      () => this.bot.hasInMonstersZone(Ascended) || this.bot.hasInHand(RankUp),
    );
    this.addExecutor(ExecutorType.SpSummon, Draco);
    this.addExecutor(ExecutorType.SpSummon, Future, () =>
      this.bot.hasInExtra(Draco),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Zexal,
      () =>
        !this.bot.hasInMonstersZone(Draco) &&
        !this.bot.hasInMonstersZone(Dragonar),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Exciton,
      () => this.enemy.getFieldCount() >= this.bot.getFieldCount() + 3,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Sage,
      () => this.bot.getRemainingCount(Ascended, 1) > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Girl);
    this.addExecutor(ExecutorType.Activate, Magic);
    this.addExecutor(ExecutorType.Summon, Goblin);
    this.addExecutor(ExecutorType.Summon, Knight);
    this.addExecutor(ExecutorType.Summon, Onomat);
    this.addExecutor(ExecutorType.Summon, () =>
      this.dynamicCard.isCode(Glove, Ganbara, Coat, Kage, Magic, Ascended),
    );
    this.addExecutor(ExecutorType.SpSummon, Magician, () =>
      this.bot.graveyard.some((c) => c.hasType(CardType.Xyz)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Tornado,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Emissary);
    this.addExecutor(ExecutorType.SpSummon, Utopia);
    this.addExecutor(
      ExecutorType.SpSummon,
      Zeus,
      () => this.enemy.getFieldCount() > this.bot.getFieldCount(),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Barrier, Imperm, Droplet) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get theirLink() {
    return this.botDuel.lastChainPlayer === 1;
  }

  onNewTurn() {
    this.drew = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null && card.isCode(Fuwalos, Droll)) {
      this.drew = true;
    }
    super.onChaining(player, card);
  }

  onSelectXyzMaterial(cards, min, max) {
    return orderBy(
      cards,
      down(
        (c) =>
          c.id === Ascended &&
          this.dynamicCard != null &&
          this.dynamicCard.id === Utopia,
      ),
      down((c) => c.isCode(Warrior, Knight, Ganbara, Goblin)),
      up((c) => c.attack),
    ).slice(0, min);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor =
      this.botDuel.currentChain.findLast((c) => c.controller === 0)?.id ??
      this.dynamicCard?.id ??
      0;
    if (cards.every((c) => c.location === CardLocation.Overlay)) {
      return pick(cards, min, Warrior, Knight, Ganbara, Goblin, Onomat);
    }
    if (
      cards.every((c) => c.location === CardLocation.Hand) &&
      (actor === Paira || actor === Droplet || this.dynamicCard?.id === Paira)
    ) {
      return orderBy(
        cards,
        down(
          (c) =>
            c.isCode(Glove, Kage) ||
            this.bot.hand.filter((x) => x.id === c.id).length > 1,
        ),
        up((c) => c.isCode(RankUp, Ascended, Warrior, Magic)),
      ).slice(0, min);
    }
    if (cards.every((c) => c.location === CardLocation.Extra)) {
      if (actor === Dragonar) {
        return pick(
          cards,
          min,
          this.bot.hasInMonstersZone(Hope) ? Lord : Hope,
          Lord,
          Emissary,
        );
      }
      if (actor === Ganbara) {
        return pick(cards, min, Magician, Girl);
      }
      if (actor === Magic) {
        return pick(
          cards,
          min,
          this.bot.hasInMonstersZone(Sage) ? Girl : Sage,
          Girl,
          Emissary,
          Utopia,
        );
      }
      if (actor === RankUp) {
        return pick(cards, min, Dragonar);
      }
    }
    if (
      cards.every((c) => c.controller === 1) &&
      (actor === Zexal ||
        actor === Droplet ||
        actor === Tornado ||
        actor === Barrier)
    ) {
      return orderBy(
        cards,
        down((c) => this.botDuel.currentChain.includes(c)),
        down((c) => c.attack),
      ).slice(0, min);
    }
    if (
      actor === Magic &&
      cards.some((c) => c.location === CardLocation.Grave)
    ) {
      return orderBy(
        cards,
        down((c) => c.location === CardLocation.Grave),
        down((c) => c.isCode(Warrior, Knight, Goblin, Ganbara)),
      ).slice(0, min);
    }
    if (cards.every((c) => c.location === CardLocation.Deck)) {
      if (actor === Pickup) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Paira) ? Kage : Paira,
          Onomat,
        );
      }
      if (actor === Paira) {
        const unique = groups(cards, (c) => c.id).map((g) => g[0]);
        const first = this.bot.hasInHand(Warrior) ? Goblin : Warrior;
        const second = this.bot.hasInHand(Magic) ? Ganbara : Magic;
        return pick(
          unique,
          smallest(Math, max, 2),
          first,
          second,
          Onomat,
          Kage,
          Coat,
          Knight,
        );
      }
      if (actor === Rota) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Goblin) ? Ganbara : Goblin,
          Knight,
          Ascended,
        );
      }
      if (actor === Warrior || this.dynamicCard?.id === Warrior) {
        return pick(
          cards,
          min,
          Glove,
          this.bot.hasInHand(Knight) ? Coat : Knight,
          Coat,
          Kage,
        );
      }
      if (actor === Girl) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Barrier) ? Magic : Barrier,
          Magic,
          Paira,
          Kage,
        );
      }
      if (actor === Sage) {
        return pick(cards, min, Ascended);
      }
      if (actor === Knight) {
        return pick(cards, min, Coat, Magic, Ganbara);
      }
      if (actor === Goblin) {
        return pick(cards, min, Glove, Warrior, Kage);
      }
      if (actor === Ganbara) {
        return pick(cards, min, Goblin, Kage);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default YumaUtopiaExecutor;
