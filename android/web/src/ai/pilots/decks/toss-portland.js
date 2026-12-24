// How to play Salamangreat - Portland.
import { CardLocation, ExecutorType } from "../constants.js";
import { SalamangreatExecutor } from "./salamangreat.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Gazelle = 26889158;
const Spinny = 52277807;
const Foxy = 94620082;
const Jaguar = 56003780;
const Bufferlo = 80794697;
const Balelynx = 14812471;
const Wolf = 87871125;
const Snake = 99745551;
const Rabbit = 43694650;
const Archiver = 53309998;
const Mining = 57160136;
const Will = 64178424;

export class TossPortlandExecutor extends SalamangreatExecutor {
  usedWill = false;
  constructor(ai, duel) {
    super(ai, duel);

    // Preserve the normal summon while finding Gazelle. Spinny and Sea
    // Archiver can still extend out of the GY after paying Mining's cost.
    this.executors.splice(
      0,
      0,
      planned(ExecutorType.Activate, Mining, () => {
        if (this.bot.hand.length < 2) {
          return false;
        }
        this.ai.selectCard(Spinny, Archiver, Jaguar, Snake, Rabbit, Foxy);
        this.ai.selectNextCard(
          this.bot.hasInHand(Gazelle) ? Bufferlo : Gazelle,
          Foxy,
          Spinny,
        );
        return true;
      }),
    );
    this.executors.splice(
      1,
      0,
      planned(ExecutorType.Summon, Bufferlo, () =>
        this.bot.hand.some((c) => c.isCode(Spinny, Archiver, Jaguar, Foxy)),
      ),
    );
    this.executors.splice(
      2,
      0,
      planned(ExecutorType.SpSummon, Balelynx, () => {
        if (
          !this.bot.hasInMonstersZone(Bufferlo) ||
          this.bot.hasInMonstersZone(Balelynx)
        ) {
          return false;
        }
        this.ai.selectMaterials(Bufferlo);
        return true;
      }),
    );
    this.addExecutor(ExecutorType.Activate, Bufferlo, () => {
      if (this.bot.deck.length < 2) {
        return false;
      }
      this.ai.selectCard(Spinny, Archiver, Jaguar, Foxy);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Bufferlo);
    this.addExecutor(ExecutorType.Activate, Archiver);
    this.addExecutor(ExecutorType.Activate, Snake, () => this.extend());
    this.addExecutor(ExecutorType.Activate, Rabbit, () => this.extend());
    this.addExecutor(ExecutorType.Activate, Will, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return !this.bot.hasInSpellZone(Will);
      }
      if (this.usedWill) {
        return false;
      }
      this.usedWill = true;
      this.ai.selectCard(Gazelle, Jaguar, Spinny, Foxy, Wolf);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 78661338);
    this.addExecutor(ExecutorType.Activate, 59438930, () =>
      this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      94145021,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(ExecutorType.SpSummon, 21044178, () =>
      this.bot.hasInMonstersZone(Wolf),
    );
    this.addExecutor(
      ExecutorType.Activate,
      21044178,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(ExecutorType.SpSummon, 31833038, () =>
      this.enemy.getMonsters().some((c) => c.isFaceup() && c.attack >= 2400),
    );
    this.addExecutor(
      ExecutorType.Activate,
      31833038,
      () => this.bot.battlingMonster != null,
    );
  }

  extend() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    // The Level 3 pair makes Miragestallio possible without consuming
    // Gazelle. Retain the other Danger for recovery after the link line.
    return (
      !this.bot.hasInMonstersZone(Wolf) &&
      this.bot.getMonsterCount() < 3 &&
      (this.bot.getMonsters().some((c) => c.level === 3) ||
        this.bot.hand.length === 1 ||
        !this.bot.hand.some((c) => c.isCode(Mining, Gazelle, Bufferlo, Foxy)))
    );
  }

  onNewTurn() {
    this.usedWill = false;
    super.onNewTurn();
  }
}

export default TossPortlandExecutor;
