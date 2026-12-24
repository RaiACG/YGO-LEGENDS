// How to play Tragoedia - The Supremacy Sun.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy, up } from "../lists.js";
import { AnimeDuelistExecutor } from "./anime-duelist.js";
const Sun = 51402908;
const Tragoedia = 98777036;
const Edea = 95457011;
const Eidos = 59463312;
const Stormforth = 79844764;
const Mound = 269012;
const Sanctuary = 24874630;

export class TragoediaExecutor extends AnimeDuelistExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Sun, () => {
      this.ai.selectCard(32807846, Sanctuary, Mound, Stormforth, Eidos, Edea);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Tragoedia, () =>
      this.takeControl(),
    );
    this.addExecutor(ExecutorType.Activate, Edea, () => {
      this.ai.selectCard(
        this.dynamicCard.location === CardLocation.Grave ? Stormforth : Eidos,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Eidos, () => {
      if (this.dynamicCard.location !== CardLocation.Grave) {
        return true;
      }
      if (!this.bot.hasInGraveyard(Edea) || this.bot.getMonsterCount() > 3) {
        return false;
      }
      this.ai.selectCard(Edea);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 32807846, () => {
      this.ai.selectCard(Edea);
      return !this.bot.hasInHand(Edea);
    });
    this.addExecutor(
      ExecutorType.Activate,
      Mound,
      () => !this.bot.hasInSpellZone(Mound),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Stormforth,
      () =>
        this.botDuel.player === 0 &&
        this.hasBoss &&
        this.enemy.getMonsterCount() > 0 &&
        this.bot.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Summon, Sun);
    this.addExecutor(ExecutorType.Summon, Edea);
    this.addExecutor(
      ExecutorType.Summon,
      Eidos,
      () => this.hasBoss || !this.bot.hasInHand(Edea),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Sanctuary,
      () => this.hasBoss && this.bot.getMonsterCount() < 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      59750328,
      () => this.bot.hand.length <= 3 && this.bot.deck.length >= 7,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Tragoedia,
      () => this.bot.hand.length >= 5 && !this.bot.hasInHand(Sun),
    );
    this.finishPlays();
  }

  get hasBoss() {
    return this.bot.hasInHand(Sun) || this.bot.hasInHand(Tragoedia);
  }

  takeControl() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    if (this.activateDescription !== stringId(Tragoedia, 1)) {
      return false;
    }
    for (const target of orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup() && c.level > 0),
      down((c) => c.attack),
    )) {
      const cost = this.bot.hand.find(
        (c) =>
          c.hasType(CardType.Monster) &&
          c.level === target.level &&
          (c.id !== Sun ||
            this.bot.hand.filter((x) => x.id === Sun).length > 1),
      );
      if (cost == null) {
        continue;
      }
      this.ai.selectCard(cost);
      this.ai.selectNextCard(target);
      return true;
    }
    return false;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (hint === 500 && min > 0 && cards.length >= min) {
      return orderBy(
        cards,
        down((c) => c.controller === 1),
        up((c) => (c.controller === 1 ? -c.attack : c.attack)),
      ).slice(0, min);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default TragoediaExecutor;
