// How to play Supreme King - Evil HERO.
import { prefer } from "./gx-zvillain.js";
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Stratos = 40044918;
const Neos = 89943723;
const Gold = 13650422;
const Edge = 58554959;
const Prison = 30583090;
const Necrom = 45659520;
const Rider = 76978105;
const Bubble = 3598351;
const Contact = 77124096;
const Fusion = 94820406;
const Calling = 12071500;
const Castle = 72043279;
const SuperPoly = 48130397;
const Bane = 86165817;
const Lord = 13708888;
const Knight = 86282581;
const Backfire = 59893882;
const Fiend = 86676862;
const Lives = 8949584;
const Burial = 81439173;

export class SupremeKingEvilHeroExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Lives,
      () => this.bot.lifePoints >= 2000 && !this.bot.hasInHand(Stratos),
    );
    this.addExecutor(ExecutorType.Activate, Stratos);
    this.addExecutor(ExecutorType.Activate, Gold);
    this.addExecutor(
      ExecutorType.Activate,
      Burial,
      () => !this.bot.hasInGraveyard(Necrom),
    );
    this.addExecutor(ExecutorType.Activate, Necrom);
    this.addExecutor(ExecutorType.SpSummon, Prison);
    this.addExecutor(ExecutorType.Summon, Prison);
    this.addExecutor(ExecutorType.Activate, Prison);
    this.addExecutor(ExecutorType.Summon, Stratos);
    this.addExecutor(
      ExecutorType.Activate,
      Rider,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        (!this.has(SuperPoly) && !this.has(Calling)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Castle,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Castle),
    );
    this.addExecutor(ExecutorType.Activate, Fusion);
    this.addExecutor(ExecutorType.Activate, Calling);
    this.addExecutor(ExecutorType.Activate, Contact);
    this.addExecutor(ExecutorType.Activate, Backfire);
    this.addExecutor(ExecutorType.Activate, Lord, () => this.aimAtMonster());
    this.addExecutor(ExecutorType.Activate, Knight);
    this.addExecutor(
      ExecutorType.Activate,
      Bane,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Bubble);
    this.addExecutor(ExecutorType.Activate, Bubble);
    this.addExecutor(
      ExecutorType.Activate,
      SuperPoly,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Summon, Edge, () =>
      this.bot.getMonsters().some((c) => c.attack < 1800),
    );
    this.addExecutor(
      ExecutorType.Activate,
      42664989,
      () =>
        this.bot.hand.length <= 2 &&
        this.enemy.hand.length >= 3 &&
        this.bot.deck.length > 6,
    );
    this.support(SuperPoly);
  }

  onSelectOption(options) {
    const search = options.indexOf(stringId(Stratos, 2));
    if (search >= 0) {
      return search;
    }
    const fusion = options.indexOf(stringId(Contact, 1));
    return fusion >= 0 ? fusion : super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (cards.every((c) => c.location === CardLocation.Extra)) {
        return prefer(
          cards,
          min,
          this.enemy.getMonsterCount() > 1 ? Bane : Lord,
          Lord,
          Knight,
          Bane,
          Backfire,
          Fiend,
        );
      }
      if (this.actor === Prison || this.actor === Burial) {
        return prefer(cards, min, Necrom, Edge, Neos);
      }
      if (this.actor === Lives) {
        return prefer(cards, min, Stratos);
      }
      if (this.actor === Stratos) {
        return prefer(
          cards,
          min,
          !this.has(Fusion) && !this.has(Calling) ? Gold : Prison,
          Gold,
          Bubble,
        );
      }
      if (this.actor === Gold || this.actor === Backfire) {
        return prefer(
          cards,
          min,
          this.has(Fusion) ? Calling : Contact,
          Fusion,
          Calling,
          Castle,
        );
      }
      if (this.actor === Necrom) {
        return prefer(
          cards,
          min,
          this.has(Fusion) ? Prison : Rider,
          Rider,
          Edge,
        );
      }
      if (
        this.actor === Contact &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        return prefer(cards, min, Fusion, Castle);
      }
      if (this.actor === Castle) {
        return prefer(cards, min, Necrom, Fiend, Bane);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default SupremeKingEvilHeroExecutor;
