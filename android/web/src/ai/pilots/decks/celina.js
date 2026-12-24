// How to play Celina - Lunalight.
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Gold = 8379983;
const Scarlet = 11876803;
const Hound = 35763582;
const Chick = 35618217;
const Sheep = 11317977;
const Blue = 11439455;
const Rabbit = 84812868;
const Mask = 2344618;
const Fusion = 87931906;
const Perfume = 48444114;
const Poly = 24094653;
const Tenki = 57103969;
const Dancer = 81196066;
const Liger = 54701958;
const Leo = 24550676;
const Panther = 97165977;
const Cat = 51777272;
const Sabre = 88753594;

export class CelinaExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Liger,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        (this.botDuel.player === 0 || this.botDuel.currentChain.length === 0),
    );
    this.addExecutor(ExecutorType.Activate, Leo);
    this.addExecutor(
      ExecutorType.Activate,
      Panther,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Blue);
    this.addExecutor(
      ExecutorType.Activate,
      Hound,
      () =>
        this.activateDescription !== stringId(Hound, 1) || this.opposingChain,
    );
    this.addExecutor(ExecutorType.Activate, Scarlet);
    this.addExecutor(ExecutorType.Activate, Tenki);
    this.addExecutor(
      ExecutorType.Activate,
      Mask,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Mask),
    );
    this.addExecutor(ExecutorType.Summon, Chick);
    this.addExecutor(ExecutorType.Activate, Chick);
    this.addExecutor(ExecutorType.Summon, Gold);
    this.addExecutor(ExecutorType.Activate, Gold);
    this.addExecutor(
      ExecutorType.Summon,
      Rabbit,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rabbit,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Sheep,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        (!this.has(Poly) && !this.has(Fusion)),
    );
    this.addExecutor(ExecutorType.Activate, Fusion);
    this.addExecutor(ExecutorType.Activate, Poly);
    this.addExecutor(ExecutorType.Activate, Dancer, () =>
      this.dynamicCard.location === CardLocation.Grave
        ? this.attackingTurn && this.enemy.getMonsterCount() > 0
        : !this.bot.getMonsters().some((c) => c.isCode(Leo, Liger)) ||
          this.bot.hasInHand(Blue),
    );
    this.addExecutor(ExecutorType.Activate, Perfume);
    this.addExecutor(ExecutorType.Activate, Sabre, () => this.attackingTurn);
    this.addExecutor(ExecutorType.Summon, Blue);
    this.addExecutor(ExecutorType.Summon, Hound);
    this.support();
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(Scarlet, 2) ||
      desc === stringId(Dancer, 3) ||
      (desc === stringId(Mask, 2) && this.bot.hand.length > 1) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (this.actor === Blue) {
        return orderBy(
          cards,
          down((c) => c.attack),
        ).slice(0, min);
      }
      if (this.actor === Rabbit) {
        return orderBy(
          cards,
          down((c) => c.controller === 1),
        ).slice(0, min);
      }
      // Chick copies a name for the fusion currently supported by the hand.
      if (
        this.actor === Chick &&
        cards.some((c) => c.location === CardLocation.Extra)
      ) {
        const bodies =
          this.bot.hand.filter((c) =>
            c.isCode(Blue, Rabbit, Hound, Scarlet, Sheep, Chick, Gold),
          ).length + this.bot.getMonsterCount();
        return prefer(
          cards,
          min,
          bodies >= 4 ? Leo : bodies >= 3 ? Panther : Cat,
          Panther,
          Cat,
        );
      }
      if (
        (this.actor === Fusion || this.actor === Poly) &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        return prefer(cards, min, Liger, Leo, Dancer, Panther, Sabre, Cat);
      }
      if (this.actor === Liger) {
        return prefer(cards, min, Sabre, Dancer, Cat);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Mask) {
          return prefer(cards, min, Hound, Scarlet);
        }
        if (this.actor === Hound) {
          return prefer(
            cards,
            min,
            this.bot.getMonsters().some((c) => c.hasType(CardType.Fusion))
              ? Blue
              : Gold,
            Chick,
          );
        }
        if (
          this.actor === Gold ||
          this.actor === Tenki ||
          this.actor === Perfume
        ) {
          return prefer(
            cards,
            min,
            !this.has(Poly) && !this.has(Fusion) ? Sheep : Chick,
            Gold,
            Scarlet,
            Hound,
          );
        }
      }
      if (
        this.actor === Gold &&
        cards.every((c) => c.location === CardLocation.Hand)
      ) {
        return prefer(cards, min, Hound, Scarlet, Rabbit, Blue);
      }
      if (
        this.actor === Perfume &&
        cards.every((c) => c.location === CardLocation.Grave)
      ) {
        return prefer(
          cards,
          min,
          this.bot.hasInMonstersZone(Liger) || this.bot.hasInMonstersZone(Leo)
            ? Blue
            : Chick,
          Gold,
          Blue,
        );
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default CelinaExecutor;
