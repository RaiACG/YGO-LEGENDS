// How to play Vector - Umbral Horror.
import { Charity } from "./gx-zvillain.js";
import { prefer } from "./gx-zvillain.js";
import { CardLocation, ExecutorType } from "../constants.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Gorgonic = 76548531;
const Shining = 3064783;
const Thousand = 2932235;
const V = 39053882;
const Ghoul = 7152333;
const Unform = 33551032;
const Ghost = 59708927;
const Untopia = 39513225;
const Masque = 2061963;
const Chaos = 49456901;
const MasqueV = 16908882;
const Victory = 42396591;
const Djinn = 3790062;
const Overfiend = 49195710;
const Beetle = 76067258;
const Force = 47660516;

export class VectorUmbralHorrorExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Chaos,
      () => this.opposingChain || this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Masque,
      () => this.opposingChain || !this.attackingTurn,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Victory,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Djinn, () => this.opposingChain);
    this.addExecutor(ExecutorType.Activate, Overfiend, () =>
      this.aimAtMonster(),
    );
    this.addExecutor(ExecutorType.Activate, Shining);
    this.addExecutor(
      ExecutorType.Activate,
      Thousand,
      () =>
        this.dynamicCard.location === CardLocation.Grave || !this.has(Untopia),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Untopia,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Untopia),
    );
    this.addExecutor(ExecutorType.Activate, Gorgonic);
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      this.ai.selectCard(V, Thousand);
      return !this.bot.hasInGraveyard(V);
    });
    this.addExecutor(ExecutorType.Summon, V);
    this.addExecutor(ExecutorType.Activate, V);
    this.addExecutor(ExecutorType.Summon, Ghoul);
    this.addExecutor(ExecutorType.Activate, Ghoul);
    this.addExecutor(ExecutorType.Summon, Shining);
    this.addExecutor(ExecutorType.Summon, Unform);
    this.addExecutor(ExecutorType.Activate, Unform);
    this.addExecutor(ExecutorType.Activate, Ghost);
    this.addExecutor(
      ExecutorType.SpSummon,
      Masque,
      () =>
        this.has(Force) ||
        this.bot.hasInGraveyard(V) ||
        this.bot.hasInMonstersZone(V),
    );
    this.addExecutor(ExecutorType.SpSummon, MasqueV);
    this.addExecutor(ExecutorType.Activate, MasqueV);
    this.addExecutor(ExecutorType.SpSummon, Masque);
    this.addExecutor(ExecutorType.SpSummon, Djinn);
    this.addExecutor(ExecutorType.Activate, Force);
    this.addExecutor(ExecutorType.SpSummon, Beetle);
    this.addExecutor(
      ExecutorType.Activate,
      Beetle,
      () => this.bot.getFieldCount() > 1,
    );
    this.support();
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        (this.actor === Force || this.actor === V) &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        return prefer(
          cards,
          min,
          this.bot.hasInMonstersZone(MasqueV) ? Victory : Chaos,
          Overfiend,
          Victory,
        );
      }
      if (this.actor === Force && cards.every((c) => c.controller === 0)) {
        return prefer(cards, min, Djinn, Masque, MasqueV);
      }
      if (
        this.actor === Charity ||
        (this.actor === Untopia &&
          cards.every((c) => c.location === CardLocation.Hand))
      ) {
        return prefer(cards, min, V, Thousand, Unform, Ghoul);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Gorgonic) {
          return prefer(cards, min, V, Shining);
        }
        if (this.actor === V) {
          return prefer(cards, min, Shining, Thousand);
        }
        if (this.actor === Untopia || this.actor === Unform) {
          return prefer(
            cards,
            min,
            this.has(Gorgonic) ? V : Gorgonic,
            V,
            Shining,
          );
        }
        if (this.actor === MasqueV) {
          return prefer(cards, min, Force, Untopia);
        }
      }
      if (this.actor === Ghoul) {
        return prefer(cards, min, Shining, Unform, Thousand);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default VectorUmbralHorrorExecutor;
