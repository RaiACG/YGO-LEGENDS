// How to play Gem-Knight - Rennard.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { orderBy, smallest, up } from "../lists.js";
const Nepyrim = 51831560;
const Hollowcore = 88225269;
const Quartz = 35622739;
const Armadillo = 27004302;
const Brilliant = 7394770;
const Fusion = 1264319;
const Scatter = 40597694;
const Dispersion = 24220368;
const Seraphinite = 3113836;
const LadyRose = 55610199;
const Phantom = 24484270;
const MasterDispersion = 25342956;
const LadyBrilliant = 19355597;
const Ruby = 76614340;
const Topaz = 49597193;
const Aquamarine = 13108445;
function prefer(cards, count, ...order) {
  return orderBy(
    cards,
    up((c) => {
      const i = order.indexOf(c.id);
      return i < 0 ? order.length : i;
    }),
  ).slice(0, count);
}

export class GemKnightRennardExecutor extends DefaultExecutor {
  charmLive = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      42141493,
      () => this.botDuel.player === 1 && !this.charmLive,
    );
    this.addExecutor(
      ExecutorType.Activate,
      84192580,
      () => this.botDuel.player === 1 && !this.charmLive,
    );
    // Droll & Lock Bird is not a Mulcharmy, so an active Fuwalos/Purulia does not restrict it.
    this.addExecutor(
      ExecutorType.Activate,
      94145021,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Hollowcore,
      () => this.dynamicCard.location !== CardLocation.Grave || this.enemyLink,
    );
    this.addExecutor(
      ExecutorType.Activate,
      12580477,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      2729965,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 66236707, () => this.foes);
    this.addExecutor(
      ExecutorType.Activate,
      24299458,
      () => this.enemyLink && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 35269904);
    this.addExecutor(
      ExecutorType.Activate,
      98476659,
      () => this.enemy.getMonsterCount() > this.bot.getMonsterCount(),
    );
    this.addExecutor(ExecutorType.Activate, Quartz);
    this.addExecutor(ExecutorType.Summon, Nepyrim);
    this.addExecutor(ExecutorType.Summon, Armadillo);
    this.addExecutor(ExecutorType.Activate, Armadillo);
    this.addExecutor(ExecutorType.Activate, Nepyrim);
    this.addExecutor(ExecutorType.Activate, Brilliant);
    this.addExecutor(ExecutorType.Activate, Scatter);
    this.addExecutor(ExecutorType.Activate, Dispersion);
    this.addExecutor(
      ExecutorType.SpSummon,
      Phantom,
      () => !this.bot.hasInMonstersZone(Phantom),
    );
    this.addExecutor(ExecutorType.Activate, Phantom);
    this.addExecutor(
      ExecutorType.Activate,
      Fusion,
      () =>
        this.dynamicCard.location !== CardLocation.Grave || !this.has(Fusion),
    );
    this.addExecutor(ExecutorType.Activate, MasterDispersion);
    this.addExecutor(ExecutorType.Activate, LadyBrilliant);
    this.addExecutor(
      ExecutorType.Activate,
      LadyRose,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Aquamarine);
    this.addExecutor(ExecutorType.Summon, Hollowcore);
    this.addExecutor(ExecutorType.Summon, Quartz);
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  has(id) {
    return this.bot.hasInHand(id);
  }

  get foes() {
    return this.enemy.getFieldCount() > 0;
  }

  get enemyLink() {
    return this.botDuel.lastChainPlayer === 1;
  }

  get actor() {
    return (
      this.botDuel.currentChain.findLast((c) => c != null && c.controller === 0)
        ?.id ?? 0
    );
  }

  onNewTurn() {
    this.charmLive = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null && card.isCode(42141493, 84192580)) {
      this.charmLive = true;
    }
    super.onChaining(player, card);
  }

  onSelectOption(options) {
    const fuse = stringId(Dispersion, 1),
      search = stringId(Dispersion, 2);
    if (options.includes(fuse) && options.includes(search)) {
      return options.indexOf(this.bot.hasInGraveyard(Fusion) ? fuse : search);
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (this.actor === MasterDispersion && hint === 509) {
      return prefer(
        cards,
        smallest(Math, max, [...new Set(cards.map((c) => c.id))].length),
        LadyRose,
        Topaz,
        Ruby,
        Aquamarine,
        Seraphinite,
      );
    }
    if (hint === 509 && cards.every((c) => c.location === CardLocation.Extra)) {
      // Ranked Gem-Knight players fuse Master Diamond Dispersion from Brilliant Fusion (it then sends itself
      // to the GY for three Fusions), but open with Seraphinite when Dispersion fuses on the first turn.
      if (this.actor === Dispersion && this.botDuel.turn === 1) {
        return prefer(
          cards,
          min,
          Seraphinite,
          LadyRose,
          MasterDispersion,
          LadyBrilliant,
          Topaz,
          Ruby,
        );
      }
      return prefer(
        cards,
        min,
        MasterDispersion,
        LadyRose,
        LadyBrilliant,
        Seraphinite,
        Topaz,
        Ruby,
      );
    }
    if (
      this.actor === Quartz &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      return prefer(cards, min, Brilliant, Scatter);
    }
    if (hint === 506 && cards.some((c) => c.location === CardLocation.Deck)) {
      if (this.actor === Armadillo) {
        return prefer(
          cards,
          min,
          this.has(Hollowcore) && this.enemy.getMonsterCount() > 0
            ? Quartz
            : Hollowcore,
          Nepyrim,
        );
      }
      if (this.actor === Nepyrim || this.actor === Phantom) {
        return prefer(
          cards,
          min,
          this.has(Dispersion) ? Hollowcore : Dispersion,
          Fusion,
          Quartz,
        );
      }
      if (this.actor === Dispersion) {
        return prefer(
          cards,
          min,
          this.has(Armadillo) ? Hollowcore : Armadillo,
          Nepyrim,
          Quartz,
        );
      }
    }
    if (
      this.actor === Hollowcore &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      return prefer(cards, min, Fusion);
    }
    if (
      (this.actor === Brilliant ||
        this.actor === Scatter ||
        this.actor === Dispersion) &&
      cards.some((c) => c.location === CardLocation.Deck)
    ) {
      return prefer(cards, min, Nepyrim, Quartz, Hollowcore);
    }
    if (
      this.actor === Nepyrim &&
      cards.every((c) => c.location === CardLocation.Hand)
    ) {
      return hint === 501
        ? prefer(cards, min, 84192580, 42141493, 98476659, Quartz)
        : prefer(cards, min, Armadillo, Hollowcore, Quartz);
    }
    if (
      this.actor === Quartz &&
      cards.some((c) => c.location === CardLocation.Grave)
    ) {
      return prefer(cards, min, Nepyrim, Hollowcore);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default GemKnightRennardExecutor;
