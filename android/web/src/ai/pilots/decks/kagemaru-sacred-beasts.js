// How to play Kagemaru - Sacred Beasts.
import { Charity } from "./gx-zvillain.js";
import { prefer } from "./gx-zvillain.js";
import { CardLocation, CardType, ExecutorType } from "../constants.js";
import { down, orderBy, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Uria = 6007213;
const Hamon = 32491822;
const Raviel = 69890967;
const Beckoning = 81034083;
const Chaos = 27439792;
const Dark = 87917187;
const Gates = 80312545;
const Paradise = 13301895;
const Awakening = 53701259;
const Armityle = 43378048;
const Gustav = 56910167;

export class KagemaruSacredBeastsExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Gates,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Gates),
    );
    this.addExecutor(ExecutorType.Summon, Beckoning);
    this.addExecutor(ExecutorType.Activate, Beckoning);
    this.addExecutor(ExecutorType.Activate, Paradise, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInSpellZone(Paradise)
        : this.bot.deck.length >= 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Awakening,
      () => this.hasBeast || this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Summon, Chaos, () => this.handBeast);
    this.addExecutor(ExecutorType.Activate, Chaos);
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      this.ai.selectCard(!this.has(Paradise) ? Chaos : Dark, Dark, Uria);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Dark, () =>
      this.bot
        .getMonsters()
        .some((c) => c.isCode(Beckoning, Chaos) || c.attack <= 1000),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Dark,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        !this.attackingTurn ||
        !this.hasBeast,
    );
    this.addExecutor(ExecutorType.SpSummon, Uria);
    this.addExecutor(ExecutorType.SpSummon, Hamon, () => !this.hasBeast);
    this.addExecutor(ExecutorType.SpSummon, Raviel, () => !this.hasBeast);
    this.addExecutor(
      ExecutorType.Activate,
      Uria,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Hamon);
    this.addExecutor(
      ExecutorType.Activate,
      Raviel,
      () =>
        this.bot.getMonsters().filter((c) => c.hasType(CardType.Token))
          .length >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Armityle,
      () =>
        this.attackingTurn &&
        this.enemy.getMonsters().some((c) => c.getDefensePower() >= 4000),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Gustav,
      () => this.enemy.lifePoints <= 2000,
    );
    this.addExecutor(ExecutorType.Activate, Gustav);
    this.support(Awakening);
  }

  get handBeast() {
    return this.bot.hand.some((c) => c.isCode(Hamon, Raviel, Uria));
  }

  get hasBeast() {
    return this.bot.getMonsters().some((c) => c.isCode(Hamon, Raviel, Uria));
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        this.actor === Charity ||
        (this.actor === Gates &&
          cards.every((c) => c.location === CardLocation.Hand))
      ) {
        return prefer(cards, min, Dark, Uria, Awakening, Beckoning);
      }
      if (
        this.actor === Gates &&
        cards.every((c) => c.location === CardLocation.Grave)
      ) {
        return prefer(cards, min, this.handBeast ? Chaos : Dark, Chaos);
      }
      if (
        this.actor === Gates &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        return prefer(
          cards,
          min,
          !this.has(Beckoning) ? Beckoning : this.handBeast ? Chaos : Hamon,
          Chaos,
          Dark,
        );
      }
      if (this.actor === Beckoning) {
        return prefer(
          cards,
          min,
          this.handBeast
            ? Chaos
            : this.has(Chaos)
              ? Hamon
              : !this.has(Gates)
                ? Gates
                : Dark,
          Dark,
          Chaos,
        );
      }
      if (
        (this.actor === Dark || this.actor === Chaos) &&
        cards.some((c) => c.isCode(Hamon, Uria, Raviel))
      ) {
        return prefer(
          cards,
          min,
          this.bot.hasInMonstersZone(Hamon) ? Raviel : Hamon,
          Raviel,
          Uria,
        );
      }
      if (
        this.actor === Raviel &&
        cards.every(
          (c) => c.controller === 0 && c.location === CardLocation.MonsterZone,
        )
      ) {
        return orderBy(
          cards,
          down((c) => c.hasType(CardType.Token)),
          up((c) => c.attack),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default KagemaruSacredBeastsExecutor;
