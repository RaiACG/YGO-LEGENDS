// How to play TCG Ranked Blitzclique.
import { CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GenesysBlitzcliqueExecutor } from "./genesys-blitzclique.js";
const Goods = 35726888;
const Alternator = 59921227;
const Coulomb = 37654623;
const Surge = 22912101;
const Fallen = 30271097;
const Dogma = 76666602;
const Extrav = 49238328;
const Prosperity = 84211599;
const Purge = 97045737;

export class RankedBlitzcliqueExecutor extends GenesysBlitzcliqueExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Goods,
      () =>
        !this.bot.hasInGraveyard(Alternator) &&
        this.bot.getRemainingCount(Alternator, 2) > 0,
    );
    this.addExecutor(ExecutorType.Activate, Fallen, () =>
      this.enemy
        .getMonsters()
        .concat(this.enemy.getSpells())
        .some((c) => c.isFaceup() && !this.botDuel.chainTargets.includes(c)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Dogma,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Activate, Extrav);
    this.addExecutor(ExecutorType.Activate, Prosperity);
    this.addExecutor(
      ExecutorType.Activate,
      14558127,
      () => this.theirChain && this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      42141493,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(ExecutorType.Activate, Purge, () => this.theirChain);
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Fallen, Purge) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
  }

  get theirChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const effect = this.botDuel.currentChain.at(-1);
    if (
      min <= 1 &&
      max === 1 &&
      cards.length > 0 &&
      cards.every((c) => c != null)
    ) {
      let pick = null;
      const ourDeck = cards.every(
        (c) => c.controller === 0 && c.location === CardLocation.Deck,
      );
      if (ourDeck && effect?.controller === 0) {
        if (effect.id === Goods) {
          pick = cards.find((c) => c.isCode(Alternator));
        }
        if (
          effect.id === Alternator &&
          !this.bot.hasInHand(Coulomb) &&
          !this.bot.hasInSpellZone(Coulomb)
        ) {
          pick = cards.find((c) => c.isCode(Coulomb));
        }
        if (
          effect.id === Coulomb &&
          this.enemy.getMonsterCount() > 0 &&
          !this.bot.hasInHand(Surge)
        ) {
          pick = cards.find((c) => c.isCode(Surge));
        }
        if (effect.id === Dogma) {
          pick = cards.find((c) => c.isCode(Fallen));
        }
      }
      // Fallen pays its Extra Deck cost and chooses its field target before the chain resolves.
      if (
        hint === 504 &&
        cards.every(
          (c) => c.controller === 0 && c.location === CardLocation.Extra,
        )
      ) {
        pick = cards.find((c) => c.isCode(Dogma));
      }
      if (hint === 502) {
        pick = orderBy(
          cards.filter(
            (c) =>
              c.controller === 1 &&
              c.isFaceup() &&
              !this.botDuel.chainTargets.includes(c),
          ),
          down((c) => c.attack),
        )[0];
      }
      if (pick != null) {
        return [pick];
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedBlitzcliqueExecutor;
