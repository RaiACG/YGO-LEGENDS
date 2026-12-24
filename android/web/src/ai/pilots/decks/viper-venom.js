// How to play Viper - Venom Swamp.
import { Charity } from "./gx-zvillain.js";
import { Reborn } from "./gx-zvillain.js";
import { prefer } from "./gx-zvillain.js";
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { orderBy, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const King = 72677437;
const Deity = 8062132;
const Rise = 16067089;
const Offering = 93217231;
const Nunu = 36010310;
const Nauya = 62405028;
const Lily = 24050692;
const Rain = 17189677;
const Snake = 73899015;
const Serpent = 36278828;
const Cobra = 22499463;
const Swamp = 54306223;
const Temple = 29762407;
const Hole = 53129443;
const Imps = 11398059;

export class ViperVenomExecutor extends GxZVillainExecutor {
  riseWasSet = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Deity);
    this.addExecutor(ExecutorType.Activate, King);
    this.addExecutor(ExecutorType.Activate, Rise);
    this.addExecutor(
      ExecutorType.Activate,
      Offering,
      () =>
        this.botDuel.currentChain.length === 0 &&
        this.enemy.getFieldCount() >= 2 &&
        (this.ready ||
          this.bot
            .getMonsters()
            .some((c) => c.isCode(Nauya, Nunu, Snake, Cobra, Serpent))),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Temple,
      () => !this.bot.hasInSpellZone(Temple),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Rise,
      () => !this.bot.hasInSpellZone(Rise),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Hole,
      () =>
        (this.bot.hasInMonstersZone(King) && this.ready) ||
        (this.enemy.getMonsterCount() > 0 &&
          (this.bot.getMonsterCount() === 0 ||
            this.bot.hasInMonstersZone(Deity))),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Swamp,
      () => !this.bot.hasInSpellZone(Swamp),
    );
    this.addExecutor(
      ExecutorType.Activate,
      74191942,
      () => this.bot.deck.length >= 7 && !this.bot.hasInMonstersZone(Deity),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rain,
      () => this.bot.deck.length > 7,
    );
    this.addExecutor(ExecutorType.Summon, Nauya);
    this.addExecutor(
      ExecutorType.Activate,
      Nauya,
      () => this.dynamicCard.location === CardLocation.MonsterZone,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Nunu,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        (!this.bot.hasInHand(Lily) && !this.bot.hasInMonstersZone(King)),
    );
    this.addExecutor(ExecutorType.Activate, Lily);
    this.addExecutor(ExecutorType.Activate, Reborn, () =>
      this.bot.hasInGraveyard(King),
    );
    this.addExecutor(ExecutorType.Summon, Serpent);
    this.addExecutor(ExecutorType.Activate, Serpent, () => this.aimAtMonster());
    this.addExecutor(ExecutorType.Summon, Snake);
    this.addExecutor(
      ExecutorType.Activate,
      Snake,
      () => this.has(Swamp) && this.aimAtMonster(),
    );
    this.addExecutor(ExecutorType.SpSummon, Imps);
    this.addExecutor(ExecutorType.Activate, Imps);
    this.addExecutor(ExecutorType.MonsterSet, Cobra);
    this.support(Offering);
    // Refill after spending the setup spells. Leave cards in the Deck for the next mill.
    this.addExecutor(
      ExecutorType.Activate,
      59750328,
      () => this.bot.hand.length <= 3 && this.bot.deck.length >= 10,
    );
  }

  get ready() {
    return (
      this.bot.hasInSpellZone(Rise) &&
      (this.riseWasSet || this.bot.hasInSpellZone(Temple))
    );
  }

  onNewTurn() {
    super.onNewTurn();
    this.riseWasSet = this.bot.hasInSpellZone(Rise);
  }

  onSelectYesNo(desc) {
    return desc === stringId(Lily, 0) || super.onSelectYesNo(desc);
  }

  useReborn() {
    return (
      super.useReborn() &&
      ((!this.bot.hasInMonstersZone(King) &&
        !this.bot.hasInMonstersZone(Deity)) ||
        this.bot.hasInGraveyard(King))
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        (this.actor === Rain || this.actor === Charity) &&
        cards.every((c) => c.location === CardLocation.Hand)
      ) {
        return orderBy(
          cards,
          up((c) =>
            c.id === King
              ? 0
              : c.isCode(Cobra, Snake, Serpent, Nunu)
                ? 1
                : c.isCode(Deity, Rise, Lily, Reborn)
                  ? 3
                  : 2,
          ),
        ).slice(0, min);
      }
      // Lily needs five different Reptile names. Never mill the only copy of Vennominaga.
      if (
        (this.actor === Rain ||
          this.actor === Lily ||
          this.actor === Nunu ||
          this.actor === 74191942) &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        // Present two Kings to Painful Choice so the opponent cannot keep both out of the GY.
        if (
          this.actor === 74191942 &&
          !this.bot.hasInGraveyard(King) &&
          !this.bot.hasInMonstersZone(King)
        ) {
          return orderBy(
            cards,
            up((c) =>
              c.id === King
                ? 0
                : c.isCode(Cobra, Snake, Serpent)
                  ? 1
                  : c.isCode(Nunu, Nauya)
                    ? 2
                    : c.id === Deity
                      ? 4
                      : 3,
            ),
          ).slice(0, min);
        }
        const priority = [King, Cobra, Snake, Serpent, Nunu, Nauya];
        const ordered = orderBy(
          priority,
          up((id) => this.bot.hasInGraveyard(id)),
        );
        const choices = ordered
          .map((id) => cards.find((c) => c.id === id))
          .filter((c) => c != null);
        return choices
          .concat(
            orderBy(
              cards.filter((c) => !choices.includes(c)),
              up((c) => c.id === Deity),
            ),
          )
          .slice(0, min);
      }
      if (
        (this.actor === Lily || this.actor === Reborn) &&
        cards.some((c) => c.controller === 0 && c.id === King)
      ) {
        return prefer(cards, min, King);
      }
      if (this.actor === Offering && cards.every((c) => c.controller === 0)) {
        return prefer(
          cards,
          min,
          this.ready ? King : Nunu,
          Nauya,
          Cobra,
          Snake,
          Serpent,
        );
      }
      if (
        this.actor === Imps &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        return prefer(cards, min, Nauya, Nunu);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ViperVenomExecutor;
