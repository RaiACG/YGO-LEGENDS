// How to play Nash - Silent Honor ARK.
import { Charity } from "./gx-zvillain.js";
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Princess = 6625096;
const Buzzsaw = 7150545;
const Jaws = 55697723;
const Drake = 81096431;
const Abyss = 61496006;
const Crystal = 98881700;
const Angler = 90303176;
const Jet = 32278723;
const Ark = 48739166;
const Dark = 12744567;
const SharkDrake = 65676461;
const LeVeiss = 7628844;
const Force = 47660516;
const Bahamut = 440556;
const Toad = 90809975;

export class NashSilentHonorExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Toad,
      () =>
        this.dynamicCard.location === CardLocation.Grave || this.opposingChain,
    );
    this.addExecutor(ExecutorType.Activate, LeVeiss, () =>
      this.activateDescription === stringId(Drake, 2)
        ? this.enemy.getSpellCount() > 0
        : this.opposingChain ||
          (this.attackingTurn && this.enemy.getMonsterCount() > 0),
    );
    this.addExecutor(ExecutorType.Activate, Jaws);
    this.addExecutor(ExecutorType.Activate, Drake);
    this.addExecutor(ExecutorType.Summon, Princess);
    this.addExecutor(ExecutorType.Activate, Princess);
    this.addExecutor(ExecutorType.Summon, Buzzsaw);
    this.addExecutor(ExecutorType.Activate, Buzzsaw);
    this.addExecutor(ExecutorType.Summon, Jaws);
    this.addExecutor(
      ExecutorType.Activate,
      Jet,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        (this.attackingTurn &&
          this.bot.getMonsters().some((c) => c.hasType(CardType.Xyz))),
    );
    this.addExecutor(ExecutorType.Activate, Abyss);
    this.addExecutor(ExecutorType.Summon, Drake);
    this.addExecutor(ExecutorType.Activate, Crystal, () =>
      this.bot
        .getMonsters()
        .some((c) => c.isFaceup() && !c.hasType(CardType.Xyz)),
    );
    // Silent Angler locks summons from the hand. Use the searchers first.
    this.addExecutor(ExecutorType.SpSummon, Angler);
    this.addExecutor(ExecutorType.Summon, Angler);
    this.addExecutor(
      ExecutorType.SpSummon,
      Ark,
      () => this.enemy.getMonsterCount() > 0 || this.has(Force),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ark,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Force, () =>
      this.bot.hasInMonstersZone(Ark),
    );
    this.addExecutor(ExecutorType.Activate, Dark);
    this.addExecutor(ExecutorType.SpSummon, SharkDrake);
    this.addExecutor(
      ExecutorType.Activate,
      SharkDrake,
      () =>
        this.activateDescription !== stringId(Drake, 2) ||
        this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, LeVeiss);
    this.addExecutor(
      ExecutorType.SpSummon,
      Bahamut,
      () => !this.bot.hasInMonstersZone(Toad),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Bahamut,
      () =>
        this.botDuel.turn === 1 ||
        !this.attackingTurn ||
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Ark);
    this.support();
  }

  onSelectYesNo(desc) {
    return desc === stringId(48739166, 1) || super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (this.actor === Charity) {
        return prefer(cards, min, Crystal, Angler, Jet);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Princess) {
          return prefer(cards, min, Jaws, Buzzsaw);
        }
        if (this.actor === Buzzsaw) {
          return prefer(cards, min, Drake, Angler, Jaws);
        }
        if (this.actor === Jaws || this.actor === Abyss) {
          return prefer(cards, min, Drake, Crystal, Buzzsaw);
        }
      }
      if (this.actor === Crystal) {
        return orderBy(
          cards,
          up((c) => c.attack),
        ).slice(0, min);
      }
      if (
        this.actor === Jet &&
        cards.every(
          (c) =>
            c.location === CardLocation.Hand ||
            c.location === CardLocation.Grave,
        )
      ) {
        return prefer(cards, min, Jaws, Buzzsaw, Drake);
      }
      if (this.actor === Force) {
        return prefer(cards, min, Ark, Dark);
      }
      if (
        (this.actor === Ark ||
          this.actor === LeVeiss ||
          this.actor === Dark ||
          this.actor === SharkDrake) &&
        cards.some((c) => c.controller === 1)
      ) {
        return orderBy(
          cards,
          down((c) => c.controller === 1),
          down((c) => c.attack),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default NashSilentHonorExecutor;
