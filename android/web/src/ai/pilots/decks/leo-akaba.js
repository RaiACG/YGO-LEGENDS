// How to play Leo Akaba - Pendulum Ruler.
import { Polymerization } from "./anime-duelist.js";
import { firstChoice } from "./anime-duelist.js";
import { CardLocation, CardType, ExecutorType } from "../constants.js";
import { orderBy, up } from "../lists.js";
import { AnimeDuelistExecutor } from "./anime-duelist.js";
const Ruler = 68508433;
const Dissolver = 46136942;
const Joker = 40318957;
const PendulumFusion = 65646587;
const Alliance = 37469904;
const Pendulum = 16178681;
const Arc = 14105623;
const Astrograph = 76794549;
const Chronograph = 12289247;

export class LeoAkabaExecutor extends AnimeDuelistExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Ruler,
      () =>
        this.dynamicCard.location === CardLocation.SpellZone ||
        (this.enemy.getFieldCount() > 0 &&
          (this.bot.getMonsterCount() > 1 || this.enemy.lifePoints <= 1600)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      26902560,
      () => !this.have(Polymerization),
    );
    this.addExecutor(ExecutorType.Activate, Alliance);
    this.addExecutor(ExecutorType.Summon, Joker);
    this.addExecutor(
      ExecutorType.Activate,
      Joker,
      () => this.dynamicCard.location === CardLocation.MonsterZone,
    );
    // Use hand materials before committing the Level 7 Pendulum Monsters as scales.
    this.addExecutor(ExecutorType.Activate, Polymerization);
    this.addExecutor(ExecutorType.Activate, PendulumFusion);
    this.addExecutor(
      ExecutorType.Activate,
      Dissolver,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Dissolver),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Arc,
      () => !this.bot.hasInSpellZone(Arc),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Pendulum,
      () => !this.bot.hasInSpellZone(Dissolver),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Astrograph,
      () => this.activateDescription !== 1160,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Chronograph,
      () => this.activateDescription !== 1160,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      () =>
        this.dynamicCard.location === CardLocation.SpellZone &&
        this.dynamicCard.hasType(CardType.Pendulum),
    );
    this.addExecutor(
      ExecutorType.Activate,
      53262004,
      () => this.responding || this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      41209827,
      () => this.enemy.getMonsterCount() > 0,
    );
    for (const id of [49684352, 48461764, 73941492]) {
      this.addExecutor(ExecutorType.Summon, id);
    }
    this.finishPlays();
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length > 0 && cards.every((c) => c != null)) {
      if (cards.every((c) => c.location === CardLocation.Extra)) {
        return firstChoice(cards, min, Ruler, 53262004, 41209827);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        return firstChoice(
          cards,
          min,
          this.have(Polymerization) ? Pendulum : PendulumFusion,
          Arc,
          Dissolver,
        );
      }
      if (this.actor === Ruler && cards.every((c) => c.controller === 0)) {
        return orderBy(
          cards,
          up((c) => c.id === Ruler),
          up((c) => c.attack),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default LeoAkabaExecutor;
