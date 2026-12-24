// How to play Trey - Chronomaly.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Sphinx = 65591858;
const Technology = 90951921;
const Knot = 72837335;
const Disk = 24861088;
const Globe = 97112505;
const Jet = 88552992;
const Skull = 51435705;
const Rocket = 2089016;
const Moai = 87430304;
const Sol = 93543806;
const Figures = 24506253;
const Atlandis = 9161357;
const Machu = 39139935;
const Huyuk = 50260683;
const Vimana = 2609443;

export class TreyChronomalyExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Technology, () => {
      if (this.bot.deck.length < 4) {
        return false;
      }
      this.ai.selectCard(Skull, Moai, Rocket, Knot, Sphinx);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Skull, () => this.search());
    this.addExecutor(
      ExecutorType.Activate,
      Disk,
      () => this.dynamicCard.location === CardLocation.Grave || this.search(),
    );
    this.addExecutor(ExecutorType.Summon, Knot, () =>
      this.bot.hand.some((c) => c.isCode(Sol, Sphinx, Moai, Figures, Rocket)),
    );
    this.addExecutor(ExecutorType.Activate, Knot, () => {
      this.ai.selectCard(Sol, Moai, Sphinx, Figures, Rocket, Globe);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Disk);
    this.addExecutor(ExecutorType.Summon, Globe);
    this.addExecutor(ExecutorType.Summon, Rocket);
    this.addExecutor(ExecutorType.Summon, Jet);
    this.addExecutor(ExecutorType.Summon, Skull);
    this.addExecutor(ExecutorType.SpSummon, Sphinx);
    this.addExecutor(ExecutorType.SpSummon, Moai);
    this.addExecutor(
      ExecutorType.Activate,
      Figures,
      () => this.bot.lifePoints > 1600 && this.bot.getMonsterCount() < 5,
    );
    this.addExecutor(ExecutorType.Activate, Globe, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Skull, Rocket, Knot);
        return true;
      }
      // Sol converts the second body into a Level 6 for Atlandis.
      this.ai.selectCard(
        this.bodies(5) === 1
          ? Moai
          : this.bot.getMonsterCount() >= 2
            ? Sol
            : Rocket,
        Jet,
        Figures,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Rocket, () => {
      const target = orderBy(
        this.enemy.getMonsters().filter((c) => c.isFaceup() && c.attack > 0),
        down((c) => c.attack),
      )[0];
      if (target == null) {
        return false;
      }
      this.ai.selectCard(6387204, Atlandis, Figures);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Sol, () => {
      const partner = this.bot
        .getMonsters()
        .find(
          (c) =>
            c !== this.dynamicCard &&
            c.isFaceup() &&
            !c.hasType(CardType.Xyz) &&
            c.level !== 6,
        );
      if (partner == null || this.bodies(6) >= 2) {
        return false;
      }
      this.ai.selectCard(partner);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Atlandis);
    this.addExecutor(ExecutorType.Activate, Atlandis, () => {
      if (this.activateDescription === stringId(Atlandis, 1)) {
        return !this.attackingTurn;
      }
      this.ai.selectCard(6387204, Atlandis, Machu, Huyuk);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Jet,
      () => this.bodies(4) >= 2 && this.bodies(5) === 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Huyuk,
      () => this.enemy.getMonsterCount() > 0 && this.bodies(4) >= 2,
    );
    this.addExecutor(ExecutorType.Activate, Huyuk, () => {
      if (this.activateDescription === stringId(Huyuk, 1)) {
        return false;
      }
      const target = orderBy(
        this.enemy.getMonsters().filter((c) => c.isFaceup() && c.attack > 0),
        down((c) => c.attack),
      )[0];
      if (
        target == null ||
        (this.botDuel.player === 1 && this.enemy.battlingMonster == null)
      ) {
        return false;
      }
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Machu,
      () => this.burnTarget() != null,
    );
    this.addExecutor(ExecutorType.Activate, Machu, () => {
      const target = this.burnTarget();
      if (target == null) {
        return false;
      }
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Vimana);
    this.addExecutor(ExecutorType.Activate, Vimana, () => {
      if (this.activateDescription === stringId(Vimana, 1)) {
        return this.opposingChain;
      }
      if (this.bot.battlingMonster == null) {
        return false;
      }
      this.ai.selectCard(this.bot.battlingMonster);
      this.ai.selectNextCard(6387204, Atlandis, Moai, Disk, Sphinx);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Huyuk);
    this.addExecutor(ExecutorType.SpSummon, Machu);
    this.support();
  }

  burnTarget() {
    return orderBy(
      this.enemy
        .getMonsters()
        .filter((c) => c.isFaceup() && c.attack !== c.baseAttack),
      down((c) => Math.abs(c.attack - c.baseAttack)),
    )[0];
  }

  search() {
    this.ai.selectCard(
      this.bot.hasInHand(Sphinx) ? Moai : Sphinx,
      Moai,
      Technology,
      Globe,
    );
    return true;
  }
}

export default TreyChronomalyExecutor;
