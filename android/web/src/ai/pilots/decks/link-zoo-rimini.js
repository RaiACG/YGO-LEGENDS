// How to play Zoodiac - Rimini.
import { CardLocation, DuelPhase, ExecutorType } from "../constants.js";
import { ZoodiacExecutor } from "./zoodiac.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Ramram = 4145852;
const Ratpier = 78872731;
const Blade = 77150143;
const Whiptail = 31755044;
const Broadbull = 85115440;
const Drident = 48905153;
const Chakanine = 41375811;

export class LinkZooRiminiExecutor extends ZoodiacExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    // A Ramram or Thoroughblade opener can also search Whiptail before
    // ending on Drident. Leave Ratpier to the inherited two-copy line.
    this.executors.splice(
      0,
      0,
      planned(ExecutorType.SpSummon, Broadbull, () => {
        const body = this.bot
          .getMonsters()
          .find((c) => c.isCode(Blade, Ramram, Whiptail));
        if (
          body == null ||
          this.bot.hasInMonstersZone(Broadbull) ||
          this.bot.hasInMonstersZone(Drident)
        ) {
          return false;
        }
        this.ai.selectMaterials(body.id);
        this.ai.selectYesNo(true);
        return true;
      }),
    );
    this.addExecutor(ExecutorType.Summon, Ramram);
    this.addExecutor(ExecutorType.Activate, Ramram, () => {
      this.ai.selectCard(Drident, Broadbull, Chakanine, Ratpier);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 35261759, () =>
      this.defaultPotOfDesires(),
    );
    this.addExecutor(ExecutorType.Activate, 14816688, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return false;
      }
      this.ai.selectCard(Ratpier, Blade, Ramram, Whiptail);
      return this.bot.graveyard.some((c) =>
        c.isCode(Ratpier, Blade, Ramram, Whiptail),
      );
    });
    this.addExecutor(ExecutorType.Activate, 40605147, () =>
      this.defaultSolemnStrike(),
    );
    this.addExecutor(ExecutorType.Activate, 84749824, () =>
      this.defaultSolemnWarning(),
    );
    this.addExecutor(ExecutorType.Activate, 83326048, () =>
      this.defaultDimensionalBarrier(),
    );
    this.addExecutor(ExecutorType.Activate, 53582587, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      40838625,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      69599136,
      () => this.botDuel.player === 1 && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      22802010,
      () => this.enemy.getMonsterCount() >= this.bot.getMonsterCount() + 2,
    );
    this.addExecutor(ExecutorType.Activate, 23924608, () => {
      const spells = this.enemy.getSpells().slice(0, 2);
      if (
        spells.length === 0 ||
        (spells.length === 1 && this.botDuel.phase !== DuelPhase.End)
      ) {
        return false;
      }
      this.ai.selectCard(spells);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 26708437, () => {
      if (!this.bot.hasInGraveyard(Drident) && this.botDuel.player === 1) {
        return false;
      }
      this.ai.selectCard(Drident, Broadbull, Chakanine);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 98045062, () => {
      if (this.enemy.battlingMonster == null || this.botDuel.player !== 1) {
        return false;
      }
      this.ai.selectOption(0);
      this.ai.selectCard(this.enemy.battlingMonster);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpellSet,
      () => this.dynamicCard.isTrap() || this.dynamicCard.isCode(98045062),
    );
  }
}

export default LinkZooRiminiExecutor;
