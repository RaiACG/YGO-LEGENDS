// How to play Sky Striker - London.
import { CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { SkyStrikerExecutor } from "./sky-striker.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Demise = 59750328;
const Called = 24224830;
const Cosmic = 8267140;
const Raye = 26077387;
const Hayate = 8491308;
const Kagari = 63288573;
const Engage = 63166095;
const Anchor = 98338152;
const Drones = 52340444;
const Kaina = 12421694;
const Eagle = 25733157;
const Shark = 51227866;
const OnlyOne = 24207889;
const LostWind = 74003290;
const Compulsory = 94192409;

export class OctoberStrikerExecutor extends SkyStrikerExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    // Hayate sends Engage for the one available Kagari in Main Phase 2.
    this.executors.splice(
      0,
      0,
      planned(ExecutorType.Activate, Hayate, () => {
        if (
          !this.bot.hasInGraveyard(Raye) ||
          this.bot.hasInGraveyard(Kagari) ||
          this.bot.hasInGraveyard(Engage)
        ) {
          return false;
        }
        this.ai.selectCard(Engage, Anchor, Drones);
        return true;
      }),
    );
    this.addExecutor(ExecutorType.Activate, 73628505);
    this.addExecutor(ExecutorType.Activate, Cosmic, () =>
      this.defaultCosmicCyclone(),
    );
    this.addExecutor(ExecutorType.Activate, Called, () =>
      this.defaultCalledByTheGrave(),
    );
    this.addExecutor(ExecutorType.Activate, Compulsory, () =>
      this.defaultCompulsoryEvacuationDevice(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      OnlyOne,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsters().some((c) => c.isFaceup()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      LostWind,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.defaultBreakthroughSkill(),
    );
    this.addExecutor(ExecutorType.Activate, Kaina, () => {
      const attacker = orderBy(
        this.enemy.getMonsters().filter((c) => c.isFaceup() && c.isAttack()),
        down((c) => c.attack),
      )[0];
      if (attacker == null) {
        return false;
      }
      this.ai.selectCard(attacker);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Eagle, () => {
      if (this.botDuel.lastChainPlayer !== 1) {
        return false;
      }
      const target = this.bot
        .getMonstersInExtraZone()
        .find((c) => this.util.isChainTarget(c));
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Shark, () => {
      if (this.botDuel.lastChainPlayer !== 1) {
        return false;
      }
      const target = this.botDuel.chainTargets.find(
        (c) =>
          c.controller === 1 &&
          c.location === CardLocation.Grave &&
          c.isMonster(),
      );
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      this.ai.selectYesNo(false);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(
          Called,
          Cosmic,
          Shark,
          Eagle,
          OnlyOne,
          Compulsory,
          LostWind,
        ) && this.bot.getSpells().filter((c) => c != null).length < 4,
    );
    // Resolve starters and bank interaction before drawing to three.
    // Demise prevents Special Summons and damage for the rest of this turn.
    this.addExecutor(
      ExecutorType.Activate,
      Demise,
      () =>
        this.bot.hand.length <= 2 &&
        this.bot.deck.length >= 3 &&
        (this.util.isTurn1OrMain2() || !this.bot.hasAttackingMonster()),
    );
  }
}

export default OctoberStrikerExecutor;
