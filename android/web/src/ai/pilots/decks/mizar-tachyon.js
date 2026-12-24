// How to play Mizar - Tachyon Dragon.
import { prefer } from "./gx-zvillain.js";
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Infinity = 18294799;
const Limit = 6930746;
const Parsec = 32872833;
const Nebula = 51786039;
const Primal = 45710945;
const Cloud = 72705654;
const Seventh = 7477101;
const Ascension = 23153227;
const SeventhOne = 57734012;
const Force = 47660516;
const Counter = 8038143;
const Shield = 89789152;
const Spiral = 71083002;
const Dragluxion = 44698398;
const Tachyon = 88177324;
const Neo = 68396121;
const Hope = 63767246;
const Dragluon = 2978414;
const Trade = 38120068;

export class MizarTachyonExecutor extends GxZVillainExecutor {
  stackSeventh = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, SeventhOne);
    this.addExecutor(ExecutorType.Activate, Counter, () => this.opposingChain);
    this.addExecutor(ExecutorType.Activate, Hope, () => this.opposingChain);
    this.addExecutor(
      ExecutorType.Activate,
      Shield,
      () => this.opposingChain || this.enemy.battlingMonster != null,
    );
    this.addExecutor(ExecutorType.Activate, Seventh, () => !this.stackSeventh);
    this.addExecutor(
      ExecutorType.Activate,
      Ascension,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        !this.has(Seventh) ||
        !this.has(SeventhOne),
    );
    this.addExecutor(ExecutorType.Activate, Infinity);
    this.addExecutor(ExecutorType.SpSummon, Limit);
    this.addExecutor(ExecutorType.Activate, Nebula);
    this.addExecutor(ExecutorType.Summon, Parsec, () => this.bodies(8) > 0);
    this.addExecutor(ExecutorType.Summon, Cloud);
    this.addExecutor(ExecutorType.Activate, Cloud);
    this.addExecutor(ExecutorType.Activate, Primal);
    this.addExecutor(
      ExecutorType.SpSummon,
      Dragluxion,
      () =>
        !this.bot.hasInMonstersZone(Dragluxion) &&
        !this.bot.hasInMonstersZone(Tachyon),
    );
    this.addExecutor(ExecutorType.Activate, Dragluxion);
    this.addExecutor(
      ExecutorType.SpSummon,
      Tachyon,
      () => !this.bot.hasInMonstersZone(Tachyon),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Tachyon,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Force, () =>
      this.bot.hasInMonstersZone(Tachyon),
    );
    this.addExecutor(ExecutorType.Activate, Neo, () =>
      this.activateDescription === stringId(Neo, 1)
        ? this.enemy.getMonsterCount() >= 2 &&
          this.bot.getMonsters().filter((c) => c.id !== Neo && c.attack <= 2000)
            .length >= 2
        : this.attackingTurn && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Spiral, () => !this.opposingChain);
    this.addExecutor(
      ExecutorType.SpSummon,
      Hope,
      () => !this.bot.hasInMonstersZone(Hope),
    );
    this.addExecutor(ExecutorType.SpSummon, Dragluon);
    this.addExecutor(ExecutorType.Activate, Dragluon);
    this.addExecutor(
      ExecutorType.Activate,
      Trade,
      () => this.bot.deck.length >= 4 && !this.stackSeventh,
    );
    this.support(Spiral, Shield, Counter);
  }

  onNewTurn() {
    super.onNewTurn();
    this.stackSeventh = false;
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(SeventhOne, 0) ||
      desc === stringId(Dragluxion, 2) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectOption(options) {
    const ownField = options.indexOf(stringId(Primal, 3));
    if (ownField >= 0) {
      return ownField;
    }
    const stack = options.indexOf(stringId(Ascension, 2));
    if (stack >= 0) {
      return this.stackSeventh
        ? stack
        : options.indexOf(1190) >= 0
          ? options.indexOf(1190)
          : stack;
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        this.actor === Seventh &&
        cards.every((c) => c.location === CardLocation.Hand)
      ) {
        return prefer(cards, min, SeventhOne, Limit, Parsec, Nebula);
      }
      if (this.actor === Force) {
        return prefer(cards, min, Tachyon, Neo);
      }
      if (this.actor === Trade) {
        return prefer(cards, min, Limit, Parsec, Primal, Nebula, Infinity);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Ascension) {
          this.stackSeventh =
            (this.has(Seventh) ||
              this.has(Infinity) ||
              this.bot.hasInMonstersZone(Tachyon)) &&
            cards.some((c) => c.id === SeventhOne);
          return prefer(
            cards,
            min,
            this.stackSeventh ? SeventhOne : Seventh,
            Force,
            Seventh,
          );
        }
        if (this.actor === Seventh) {
          return prefer(
            cards,
            min,
            this.has(Infinity) ? Primal : Infinity,
            Nebula,
            Parsec,
          );
        }
        if (this.actor === Primal) {
          return prefer(
            cards,
            min,
            this.has(Counter) ? Shield : Counter,
            Spiral,
          );
        }
        if (this.actor === Dragluxion) {
          return prefer(
            cards,
            min,
            this.has(Counter) ? Primal : Counter,
            Cloud,
          );
        }
        if (this.actor === Infinity) {
          return prefer(cards, min, Limit, Parsec, Nebula);
        }
      }
      if (
        this.actor === Dragluxion &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        return prefer(cards, min, Tachyon, Hope, Neo);
      }
      if (this.actor === Shield) {
        return prefer(cards, min, Neo, Tachyon, Primal);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default MizarTachyonExecutor;
