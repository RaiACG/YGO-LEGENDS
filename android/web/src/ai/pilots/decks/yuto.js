// How to play Yuto - Phantom Knights.
import { prefer } from "./gx-zvillain.js";
import { CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Cloak = 46072770;
const Soleret = 83566725;
const Scales = 25538345;
const Boots = 36426778;
const Ancient = 90432163;
const Gloves = 63821877;
const Kage = 19353570;
const Fog = 25542642;
const RankUp = 62104532;
const Force = 88504133;
const Break = 62709239;
const Rebellion = 16195942;
const Requiem = 1621413;
const Raider = 28781003;
const Arc = 64276752;
const Heavenly = 90091224;
const Reinforcement = 32807846;
const Burial = 81439173;
const Bardiche = 26692769;

export class YutoExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Fog, () =>
      this.dynamicCard.location === CardLocation.Grave
        ? this.botDuel.player === 0
        : this.opposingChain &&
          this.botDuel.currentChain.at(-1).location ===
            CardLocation.MonsterZone,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Requiem,
      () => this.opposingChain || (this.attackingTurn && this.highTarget),
    );
    this.addExecutor(ExecutorType.Activate, Heavenly, () => this.opposingChain);
    this.addExecutor(ExecutorType.Activate, Reinforcement);
    this.addExecutor(ExecutorType.SpSummon, Soleret);
    this.addExecutor(
      ExecutorType.Activate,
      Soleret,
      () =>
        this.dynamicCard.location !== CardLocation.Grave || this.bodies(3) >= 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Cloak,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Summon, Cloak);
    this.addExecutor(ExecutorType.Summon, Scales);
    this.addExecutor(ExecutorType.Activate, Scales);
    this.addExecutor(ExecutorType.Activate, Kage);
    this.addExecutor(ExecutorType.SpSummon, Boots);
    this.addExecutor(ExecutorType.Activate, Burial);
    this.addExecutor(
      ExecutorType.Activate,
      Ancient,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Activate, Boots);
    this.addExecutor(ExecutorType.Activate, Gloves);
    for (const id of [Gloves, Ancient, Boots, Kage, Soleret]) {
      this.addExecutor(ExecutorType.Summon, id, () => this.bodies(3) < 2);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Break,
      () => this.enemy.getFieldCount() > 0 || this.has(RankUp),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Break,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Rebellion,
      () => this.highTarget || this.has(RankUp) || this.has(Force),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rebellion,
      () => this.attackingTurn && this.highTarget && !this.has(RankUp),
    );
    this.addExecutor(
      ExecutorType.Activate,
      RankUp,
      () => this.botDuel.player === 0 && !this.opposingChain,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Force,
      () => this.botDuel.player === 0 && this.bot.hasInMonstersZone(Rebellion),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Raider,
      () => this.attackingTurn && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Raider);
    this.addExecutor(
      ExecutorType.Activate,
      Arc,
      () => this.enemy.getMonsterCount() > 0 && this.attackingTurn,
    );
    this.addExecutor(ExecutorType.SpSummon, Heavenly);
    this.addExecutor(
      ExecutorType.SpSummon,
      Bardiche,
      () => this.bodies(3) >= 2,
    );
    this.addExecutor(ExecutorType.Activate, Bardiche);
    this.addExecutor(ExecutorType.SpSummon, Break);
    this.support(Fog);
  }

  get highTarget() {
    return this.enemy
      .getMonsters()
      .some((c) => c.isFaceup() && c.level >= 5 && c.attack > 0);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        this.actor === Scales &&
        cards.every((c) => c.location === CardLocation.Hand)
      ) {
        return prefer(cards, min, Ancient, Gloves, Fog, Boots, Soleret);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Reinforcement) {
          return prefer(
            cards,
            min,
            this.has(Soleret) ? Cloak : Soleret,
            Cloak,
            Scales,
          );
        }
        if (this.actor === Cloak || this.actor === Ancient) {
          return prefer(cards, min, this.has(Boots) ? Scales : Boots, Cloak);
        }
        if (this.actor === Soleret || this.actor === Boots) {
          return prefer(cards, min, this.has(RankUp) ? Fog : RankUp, Fog);
        }
        if (
          this.actor === Burial ||
          this.actor === Scales ||
          this.actor === Gloves ||
          this.actor === Bardiche
        ) {
          return prefer(
            cards,
            min,
            this.has(Boots) ? Soleret : Ancient,
            Boots,
            Fog,
          );
        }
      }
      if (this.actor === Break && cards.every((c) => c.controller === 0)) {
        if (cards.every((c) => c.location === CardLocation.Grave)) {
          return prefer(cards, min, Gloves, Boots, Scales);
        }
        if (cards.some((c) => c.id === Break)) {
          return prefer(cards, min, Break);
        }
      }
      if (
        (this.actor === Rebellion ||
          this.actor === Requiem ||
          this.actor === Break ||
          this.actor === Fog) &&
        cards.some((c) => c.controller === 1)
      ) {
        return orderBy(
          cards,
          down((c) => c.controller === 1),
          down((c) => c.attack),
        ).slice(0, min);
      }
      if (
        this.actor === Raider &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        return prefer(cards, min, Arc);
      }
      if (this.actor === RankUp || this.actor === Force) {
        return prefer(cards, min, Requiem, Rebellion, Break, Arc);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default YutoExecutor;
