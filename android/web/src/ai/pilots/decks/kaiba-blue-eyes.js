// How to play Kaiba - Blue-Eyes.
import { CardAttribute, CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy, up } from "../lists.js";
import { PrimiteBlueEyesSalcedoExecutor } from "./primite-blue-eyes-salcedo.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Pot = 84211599;
const Spirit = 59822133;
const Link = 42097666;
const Ultimate = 89604813;
const Maiden = 17947697;
const Sage = 8240199;
const Wishes = 80326401;
const BlueEyes = 89631139;

export class KaibaBlueEyesExecutor extends PrimiteBlueEyesSalcedoExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    // Keep the first Spirit line intact when excavating for a missing starter.
    this.executors.splice(
      0,
      0,
      planned(
        ExecutorType.Activate,
        Pot,
        () =>
          this.bot.extraDeck.length >= 6 &&
          !this.bot.hand.some((c) => c.isCode(Maiden, Sage, Wishes)),
      ),
    );
    this.addExecutor(
      ExecutorType.Activate,
      33854624,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        (this.botDuel.player === 1 &&
          this.enemy.graveyard.some(
            (c) =>
              c.attribute === CardAttribute.Light ||
              c.attribute === CardAttribute.Dark,
          )),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      11443677,
      () =>
        this.enemy.getMonsterCount() >= 2 &&
        this.bot.hasInMonstersZone(BlueEyes),
    );
    this.addExecutor(ExecutorType.Activate, 11443677);
    this.addExecutor(
      ExecutorType.Activate,
      26268488,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, 63436931);
    this.addExecutor(
      ExecutorType.SpSummon,
      93039339,
      () =>
        this.enemy.getMonsters().some((c) => c.attack >= 3000) &&
        !this.bot.hasInMonstersZone(Spirit) &&
        !this.bot.hasInMonstersZone(Ultimate),
    );
    this.addExecutor(
      ExecutorType.Activate,
      93039339,
      () => this.enemy.getMonsterCount() > 0,
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      min > 0 &&
      cards.length >= min &&
      cards.every((c) => c.controller === 0) &&
      (this.botDuel.currentChain.at(-1)?.id === Pot ||
        this.dynamicCard?.id === Pot)
    ) {
      if (cards.every((c) => c.location === CardLocation.Extra)) {
        return orderBy(
          cards,
          up((c) => c.isCode(Spirit, Ultimate, Link)),
          up((c) => c.attack),
        ).slice(0, min);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        return orderBy(
          cards,
          down((c) => c.isCode(Maiden, Sage)),
          down((c) => c.id === Wishes),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default KaibaBlueEyesExecutor;
