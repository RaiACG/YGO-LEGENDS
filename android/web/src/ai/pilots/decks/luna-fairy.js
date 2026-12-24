// How to play Luna - Ancient Fairy Dragon.
import {
  CardLocation,
  CardPosition,
  ExecutorType,
  stringId,
} from "../constants.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Regulus = 61480937;
const Unicorn = 10321588;
const Bat = 80447641;
const Tamayura = 93413793;
const Revolution = 97682931;
const Kuribon = 34873741;
const World = 5414777;
const Sunshine = 28903523;
const Prologue = 43236494;
const Spore = 98888032;
const Dragon = 25862681;
const Life = 43321985;
const Android = 43385557;

export class LunaFairyExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 73628505, () => {
      if (this.has(World)) {
        return false;
      }
      this.ai.selectCard(World, Prologue);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 96363153, () => {
      if (this.bot.deck.length < 5) {
        return false;
      }
      this.ai.selectCard(
        !this.has(Revolution) ? Revolution : Tamayura,
        Bat,
        Tamayura,
        Spore,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Prologue, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return !this.has(World) && !this.bot.hasInSpellZone(Prologue);
      }
      if (this.activateDescription === stringId(Prologue, 2)) {
        this.ai.selectCard(World);
      }
      return this.bot.deck.length > 1;
    });
    this.addExecutor(ExecutorType.Activate, World, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        return true;
      }
      if (this.bot.hasInSpellZone(World)) {
        return false;
      }
      this.ai.selectYesNo(true);
      this.ai.selectCard(
        !this.has(Regulus) ? Regulus : Kuribon,
        Regulus,
        Spore,
      );
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Bat);
    this.addExecutor(ExecutorType.Activate, Bat, () => {
      this.ai.selectCard(Regulus, Unicorn);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Regulus);
    this.addExecutor(ExecutorType.Activate, Regulus, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(World, Prologue);
      } else if (this.activateDescription === stringId(Regulus, 0)) {
        this.ai.selectCard(this.has(World) ? Sunshine : World, Sunshine);
      } else {
        this.ai.selectCard(Bat, Tamayura, Unicorn, Spore, Regulus);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Unicorn);
    this.addExecutor(ExecutorType.Activate, Unicorn);
    this.addExecutor(ExecutorType.SpSummon, Tamayura);
    this.addExecutor(ExecutorType.Activate, Tamayura);
    this.addExecutor(ExecutorType.SpSummon, Dragon);
    this.addExecutor(
      ExecutorType.Activate,
      Revolution,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(ExecutorType.Activate, Dragon, () => {
      if (this.activateDescription === stringId(Dragon, 0)) {
        if (this.attackingTurn) {
          return false;
        }
        this.ai.selectCard(Spore, Regulus, Unicorn, Bat);
      } else {
        if (this.bot.hasInSpellZone(World)) {
          return false;
        }
        this.ai.selectYesNo(true);
        this.ai.selectCard(World, Prologue);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Kuribon);
    this.addExecutor(
      ExecutorType.Activate,
      Spore,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.SpSummon, Life);
    this.addExecutor(ExecutorType.Activate, Life, () => {
      this.ai.selectCard(
        !this.has(Sunshine) ? Sunshine : Regulus,
        Regulus,
        Kuribon,
        Spore,
      );
      return this.bot.deck.length > 1;
    });
    this.addExecutor(ExecutorType.Activate, Sunshine, () => this.interrupt());
    this.addExecutor(
      ExecutorType.Summon,
      Bat,
      () => this.has(Prologue) || this.bot.hasInGraveyard(Prologue),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Android,
      () => !this.bot.hasInMonstersZone(Dragon),
    );
    this.addExecutor(ExecutorType.Activate, Android);
    this.addExecutor(
      ExecutorType.MonsterSet,
      Spore,
      () => this.bot.getMonsterCount() === 0,
    );
    this.support(Sunshine);
  }

  interrupt() {
    if (this.botDuel.currentChain.some((c) => c.id === Sunshine)) {
      return false;
    }
    const target = this.opposingChain
      ? this.botDuel.currentChain.at(-1)
      : this.enemy.battlingMonster;
    if (
      target == null ||
      target.controller !== 1 ||
      target.location !== CardLocation.MonsterZone ||
      !target.isFaceup() ||
      target.isDisabled()
    ) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  onSelectPosition(cardId, positions) {
    if (
      (cardId === Life || cardId === Dragon) &&
      positions.includes(CardPosition.FaceUpDefence)
    ) {
      return CardPosition.FaceUpDefence;
    }
    return super.onSelectPosition(cardId, positions);
  }

  reposition() {
    if (
      this.dynamicCard.isCode(Life, Dragon, Regulus, Kuribon, Spore) &&
      (this.bot.hasInMonstersZone(Life) ||
        (this.bot.hasInSpellZone(World) && this.bot.hasInMonstersZone(Dragon)))
    ) {
      return this.dynamicCard.isAttack();
    }
    return super.reposition();
  }
}

export default LunaFairyExecutor;
