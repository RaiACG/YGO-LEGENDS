// How to play Sky Striker - Enforcer.
import { CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { SkyStrikerExecutor } from "./sky-striker.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Destiny = 52947044;
const Phoenix = 60461804;
const Celestial = 63362460;
const Dasher = 81866673;
const Raye = 26077387;
const Roze = 37351133;
const Engage = 63166095;
const Anchor = 98338152;

export class EnforcerStrikerExecutor extends SkyStrikerExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.executors.splice(
      0,
      0,
      planned(ExecutorType.Activate, 84211599, () => {
        if (this.bot.deck.length < 6) {
          return false;
        }
        this.ai.selectCard(30194529, 50588353, 45819647);
        this.ai.selectNextCard(Engage, Raye, Destiny, Anchor);
        return true;
      }),
    );
    this.addExecutor(ExecutorType.Activate, 10045474, () =>
      this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(ExecutorType.SpellSet, 10045474);
    this.addExecutor(
      ExecutorType.Activate,
      73642296,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      24299458,
      () => this.botDuel.lastChainPlayer === 1 && this.bot.hand.length > 1,
    );
    this.addExecutor(ExecutorType.Activate, Roze);
    this.addExecutor(
      ExecutorType.Summon,
      Roze,
      () => this.bot.getMonsterCount() === 0,
    );
    // Finish Sky Striker spell actions before occupying the main monster zone.
    this.addExecutor(ExecutorType.Activate, Destiny, () => {
      this.ai.selectCard(Phoenix);
      this.ai.selectMaterials([Dasher, Celestial]);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Phoenix, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return true;
      }
      if (
        this.dynamicCard.isDisabled() ||
        this.enemy.getFieldCount() === 0 ||
        (this.botDuel.player !== 0 &&
          this.botDuel.lastChainPlayer !== 1 &&
          this.enemy.getMonsterCount() === 0)
      ) {
        return false;
      }
      const other =
        orderBy(
          this.enemy.getMonsters(),
          down((c) => c.attack),
        )[0] ?? this.enemy.getSpells()[0];
      if (other == null) {
        return false;
      }
      this.ai.selectCard(this.dynamicCard);
      this.ai.selectNextCard(other);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Dasher);
    this.addExecutor(
      ExecutorType.Activate,
      Celestial,
      () => this.bot.deck.length >= 2,
    );
  }
}

export default EnforcerStrikerExecutor;
