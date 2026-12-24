// How to play Vetrix - Heraldry Crest.
import { Charity } from "./gx-zvillain.js";
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { groups } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Gryphon = 60268386;
const Whale = 97662494;
const Leo = 82293134;
const Amphis = 87255382;
const Eale = 82315772;
const Unicorn = 45705025;
const Eagle = 19310321;
const Rebirth = 84220251;
const Charged = 84482694;
const Art = 61314842;
const Force = 47660516;
const Patriarch = 23649496;
const Crest = 2407234;
const Horror = 11522979;
const King = 47387961;
const Stream = 31086840;
const Demolition = 77571454;

export class VetrixHeraldryExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    // Crest also copies arbitrary opposing effects. Only fire its own attack response.
    this.addExecutor(
      ExecutorType.Activate,
      Crest,
      () =>
        this.activateDescription === stringId(Crest, 0) && this.aimAtMonster(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Horror,
      () => this.enemy.battlingMonster != null || this.aimAtMonster(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Stream,
      () => this.opposingChain || this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Demolition,
      () => this.opposingChain && this.aimAtMonster(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      12580477,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Leo);
    this.addExecutor(ExecutorType.Activate, Gryphon);
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      this.ai.selectCard(Leo, Whale, Unicorn);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Whale);
    this.addExecutor(ExecutorType.Activate, Whale);
    this.addExecutor(
      ExecutorType.Activate,
      Amphis,
      () =>
        this.dynamicCard.location === CardLocation.Hand || this.attackingTurn,
    );
    this.addExecutor(ExecutorType.Summon, Leo);
    this.addExecutor(
      ExecutorType.Activate,
      Charged,
      () =>
        this.bot.hasInMonstersZone(Leo) ||
        (this.bodies(4) === 1 && !this.bot.hasInMonstersZone(Gryphon)),
    );
    this.addExecutor(ExecutorType.SpSummon, Eale);
    this.addExecutor(ExecutorType.Activate, Rebirth, () => this.bodies(4) < 3);
    this.addExecutor(ExecutorType.Summon, Eale);
    this.addExecutor(ExecutorType.Summon, Unicorn);
    this.addExecutor(ExecutorType.Summon, Eagle);
    this.addExecutor(
      ExecutorType.SpSummon,
      Crest,
      () => !this.bot.hasInMonstersZone(Crest),
    );
    // Keep the blanket negate unless the upgraded attack can end the duel.
    this.addExecutor(
      ExecutorType.Activate,
      Force,
      () =>
        this.bot.hasInMonstersZone(Crest) &&
        this.attackingTurn &&
        (this.enemy.getMonsterCount() !== 0 ||
          this.enemy.lifePoints <= 4000 ||
          this.botDuel.turn > 5),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Art,
      () => this.bot.deck.length > 5 || this.enemy.getMonsterCount() === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Unicorn,
      () => this.bot.getMonsterCount() < 5,
    );
    this.addExecutor(ExecutorType.Activate, Eagle);
    this.addExecutor(ExecutorType.SpSummon, Stream, () =>
      this.bot.getMonsters().some((c) => c.id === Crest && c.isDisabled()),
    );
    this.addExecutor(ExecutorType.SpSummon, King, () =>
      this.enemy.getMonsters().some((c) => c.hasType(CardType.Xyz)),
    );
    this.addExecutor(ExecutorType.Activate, King, () =>
      this.enemy.getMonsters().some((c) => c.hasType(CardType.Xyz)),
    );
    this.addExecutor(ExecutorType.SpSummon, Patriarch);
    this.addExecutor(
      ExecutorType.Activate,
      Patriarch,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        groups(this.enemy.getMonsters(), (c) => c.id).some(
          (g) => g.length >= 2,
        ),
    );
    this.support();
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        this.actor === Charity ||
        ((this.actor === Whale || this.actor === Amphis) &&
          cards.every((c) => c.location === CardLocation.Hand))
      ) {
        return prefer(cards, min, Leo, Unicorn, Eagle, Eale);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Gryphon || this.actor === Patriarch) {
          return prefer(cards, min, Leo, Whale, Unicorn);
        }
        if (this.actor === Charged) {
          return prefer(cards, min, Gryphon, Whale, Leo);
        }
        if (this.actor === Whale) {
          return prefer(cards, min, Rebirth, Art, Charged);
        }
        if (this.actor === Leo) {
          return prefer(
            cards,
            min,
            this.has(Gryphon) ? Whale : Gryphon,
            Whale,
            Amphis,
          );
        }
      }
      if (
        this.actor === Charged &&
        cards.every((c) => c.location === CardLocation.MonsterZone)
      ) {
        return prefer(cards, min, Leo, Eale, Unicorn, Eagle);
      }
      if (this.actor === Rebirth) {
        return prefer(cards, min, Whale, Gryphon, Leo);
      }
      if (this.actor === Unicorn) {
        return prefer(cards, min, Crest, Horror, Patriarch);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default VetrixHeraldryExecutor;
