// How to play Branded Dracotail - Kotton.
import { CardAttribute, CardLocation, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { BrandedDracotailNguyenExecutor } from "./branded-dracotail-nguyen.js";

export class KottonDracotailExecutor extends BrandedDracotailNguyenExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 33854624, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        return true;
      }
      if (this.botDuel.lastChainPlayer === 0) {
        return false;
      }
      const target = orderBy(
        this.enemy.graveyard.filter(
          (c) =>
            c.isMonster() &&
            (c.hasAttribute(CardAttribute.Light) ||
              c.hasAttribute(CardAttribute.Dark)),
        ),
        down((c) => this.botDuel.chainTargets.includes(c)),
        down((c) => c.attack),
      )[0];
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      87126721,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      27204311,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() >= 2 &&
        this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, 87746184);
    this.addExecutor(
      ExecutorType.Activate,
      69932023,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getMonsters().some((c) => c.isFaceup()),
    );
    this.addExecutor(ExecutorType.SpellSet, 69932023);
  }
}

export default KottonDracotailExecutor;
