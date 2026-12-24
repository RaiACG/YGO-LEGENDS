// How to play Kaiba - Blue-Eyes and Obelisk.
import { ExecutorType } from "../constants.js";
import { orderBy, sum, up } from "../lists.js";
import { KaibaBlueEyesExecutor } from "./kaiba-blue-eyes.js";
import * as GodLine from "../god-line.js";

export class KaibaObeliskExecutor extends KaibaBlueEyesExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    GodLine.install(this, GodLine.Obelisk);
    this.addExecutor(ExecutorType.Activate, GodLine.Obelisk, () => {
      const tributes = orderBy(
        this.bot.getMonsters().filter((c) => c.id !== GodLine.Obelisk),
        up((c) => c.attack),
      ).slice(0, 2);
      if (tributes.length < 2 || this.enemy.getMonsterCount() === 0) {
        return false;
      }
      if (
        this.enemy.lifePoints > 4000 &&
        this.enemy.getMonsterCount() === 1 &&
        this.enemy
          .getMonsters()
          .every((c) => c.isAttack() && c.attack < 2000) &&
        sum(tributes, (c) => c.attack) > 4000
      ) {
        return false;
      }
      this.ai.selectCard(tributes);
      return true;
    });
  }
}

export default KaibaObeliskExecutor;
