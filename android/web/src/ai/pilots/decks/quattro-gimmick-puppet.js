// How to play Quattro - Gimmick Puppet.
import { Charity } from "./gx-zvillain.js";
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Mansion = 36890111;
const Rouge = 63825486;
const Soldiers = 36436372;
const Baby = 43598843;
const Dreary = 92418590;
const Bisque = 79086452;
const Magnet = 39806198;
const Feeler = 34620088;
const Force = 94220427;
const Junk = 67968069;
const Strings = 75433814;
const DarkStrings = 69170557;
const Grinder = 88120966;
const Hunter = 33776843;
const Fantasix = 76290637;
const Fanatix = 3685372;

export class QuattroGimmickPuppetExecutor extends GxZVillainExecutor {
  rankBase = 0;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Feeler);
    this.addExecutor(ExecutorType.Activate, 73628505, () => !this.has(Mansion));
    this.addExecutor(ExecutorType.Activate, Mansion, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInSpellZone(Mansion)
        : this.bot.hasInMonstersZone(Hunter) && this.hasMaterialToSpare(),
    );
    this.addExecutor(ExecutorType.Activate, Rouge);
    this.addExecutor(ExecutorType.Summon, Soldiers);
    this.addExecutor(
      ExecutorType.Activate,
      Soldiers,
      () =>
        this.dynamicCard.location !== CardLocation.Grave || this.bodies(4) > 0,
    );
    this.addExecutor(ExecutorType.Summon, Baby, () =>
      this.bot.graveyard.some((c) =>
        c.isCode(Soldiers, Dreary, Bisque, Rouge, Magnet),
      ),
    );
    this.addExecutor(ExecutorType.Activate, Baby);
    this.addExecutor(ExecutorType.SpSummon, Magnet);
    this.addExecutor(ExecutorType.SpSummon, Bisque);
    this.addExecutor(ExecutorType.Activate, Bisque);
    this.addExecutor(ExecutorType.Activate, Dreary);
    this.addExecutor(ExecutorType.Activate, Junk);
    this.addExecutor(
      ExecutorType.SpSummon,
      Grinder,
      () =>
        this.has(Force) ||
        this.bot.hasInMonstersZone(Fantasix) ||
        this.enemy.getMonsters().some((c) => c.hasType(CardType.Xyz)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Grinder,
      () =>
        this.enemy.getMonsters().some((c) => c.hasType(CardType.Xyz)) &&
        !this.bot
          .getMonsters()
          .some((c) => c.hasType(CardType.Xyz) && c !== this.dynamicCard),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Fantasix,
      () => !this.has(Force) && !this.bot.hasInMonstersZone(Fantasix),
    );
    this.addExecutor(ExecutorType.Activate, Fantasix);
    this.addExecutor(ExecutorType.SpSummon, Strings);
    this.addExecutor(
      ExecutorType.Activate,
      Strings,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        (this.has(Force) || this.bot.getMonsterCount() === 1),
    );
    this.addExecutor(ExecutorType.Activate, Force, () => this.rankUp());
    this.addExecutor(
      ExecutorType.Activate,
      42664989,
      () =>
        this.bot.hand.length <= 2 &&
        this.enemy.hand.length >= 3 &&
        this.bot.deck.length > 6,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Hunter,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      DarkStrings,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Fanatix);
    this.addExecutor(
      ExecutorType.SpSummon,
      7593748,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      7593748,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.support();
  }

  hasMaterialToSpare() {
    return this.bot
      .getMonsters()
      .some(
        (c) =>
          (c.id !== Hunter && c.hasXyzMaterial()) ||
          (c.id === Hunter && c.hasXyzMaterial(2)),
      );
  }

  rankUp() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    this.rankBase = this.bot.hasInMonstersZone(Grinder)
      ? Grinder
      : this.bot.hasInMonstersZone(Strings)
        ? Strings
        : Fantasix;
    return this.bot.hasInMonstersZone(this.rankBase);
  }

  onSelectYesNo(desc) {
    return desc === stringId(Mansion, 0) || super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (this.actor === Force || this.dynamicCard?.id === Force) {
        if (cards.some((c) => c.id === this.rankBase)) {
          return prefer(cards, min, this.rankBase);
        }
        if (cards.every((c) => c.location === CardLocation.Extra)) {
          return prefer(
            cards,
            min,
            this.rankBase === Grinder
              ? Hunter
              : this.rankBase === Strings
                ? DarkStrings
                : Fanatix,
          );
        }
      }
      if (
        this.actor === Charity ||
        (this.dynamicCard?.id === Bisque &&
          cards.every((c) => c.location === CardLocation.Hand))
      ) {
        return prefer(cards, min, Dreary, Feeler, Bisque, Baby);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Mansion) {
          return prefer(
            cards,
            min,
            this.has(Rouge) ? Soldiers : Rouge,
            Soldiers,
            Bisque,
          );
        }
        if (this.actor === Soldiers) {
          return prefer(cards, min, Dreary, Feeler, Bisque);
        }
        if (this.actor === Rouge) {
          return prefer(cards, min, Magnet, Bisque, Dreary);
        }
      }
      if (
        this.actor === Rouge &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        return prefer(cards, min, Grinder, Strings, Fantasix);
      }
      if (this.actor === Baby || this.actor === Junk) {
        return prefer(cards, min, Soldiers, Rouge, Bisque, Magnet);
      }
      if (this.actor === Dreary) {
        return prefer(cards, min, Feeler, Bisque, Baby);
      }
      if (
        (this.actor === Mansion || this.actor === Fanatix) &&
        cards.every((c) => c.location === CardLocation.Grave)
      ) {
        return orderBy(
          cards,
          down((c) => c.attack),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default QuattroGimmickPuppetExecutor;
