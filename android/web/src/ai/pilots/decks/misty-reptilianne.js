// How to play Misty Tredwell - Reptilianne.
import { Reborn } from "./gx-zvillain.js";
import { SoulCharge } from "./gx-zvillain.js";
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { DarkSignerExecutor } from "./dark-signer.js";
const Hydra = 60634565;
const Scylla = 16909657;
const Gardna = 43002864;
const Coatl = 89594399;
const Nyami = 42090294;
const Lamia = 57647597;
const Melusine = 32138660;
const Recoil = 17000165;
const Ccarayhua = 79798060;
const Spawn = 21179143;

export class MistyReptilianneExecutor extends DarkSignerExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 81615450, () => {
      this.ai.selectCard(
        this.bot.hand.some((c) => c.isCode(Reborn, SoulCharge))
          ? Ccarayhua
          : Gardna,
        Gardna,
        Nyami,
        Scylla,
      );
      this.ai.selectNextCard(
        !this.has(Scylla) ? Scylla : Coatl,
        Coatl,
        Lamia,
        Nyami,
      );
      this.ai.selectThirdCard(this.hasField() ? Spawn : Recoil, Spawn);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Recoil, () => this.useRecoil());
    this.addExecutor(ExecutorType.Summon, Scylla);
    this.addExecutor(ExecutorType.Summon, Gardna);
    this.addExecutor(
      ExecutorType.Summon,
      Nyami,
      () =>
        this.enemy.getMonsterCount() === 0 || !this.bot.graveyard.length > 0,
    );
    this.addExecutor(ExecutorType.Summon, Coatl);
    this.addExecutor(
      ExecutorType.MonsterSet,
      Lamia,
      () =>
        this.enemy.getMonsterCount() === 0 && this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, Gardna, () => {
      this.ai.selectCard(Scylla, Coatl, Lamia, Nyami);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Nyami,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.zeroTarget(false),
    );
    this.addExecutor(ExecutorType.Activate, Lamia, () =>
      this.zeroTarget(this.dynamicCard.location === CardLocation.Hand),
    );
    this.addExecutor(ExecutorType.Activate, Scylla);
    this.addExecutor(ExecutorType.Activate, Coatl, () => {
      this.ai.selectYesNo(true);
      this.ai.selectCard(Scylla, Gardna, Lamia);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Spawn, () => {
      if (
        this.bot.getMonsterCount() > 2 ||
        !this.bot.hasInHand(Ccarayhua) ||
        !this.hasField()
      ) {
        return false;
      }
      this.ai.selectCard(Gardna, Nyami, Scylla);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Hydra,
      () => this.zeroMonster() != null,
    );
    this.addExecutor(ExecutorType.Activate, Hydra);
    this.addExecutor(ExecutorType.SpSummon, Melusine);
    this.addExecutor(ExecutorType.Activate, Melusine, () => {
      if (this.dynamicCard.location !== CardLocation.Grave) {
        return this.opposingChain && this.zeroTarget(false);
      }
      this.ai.selectCard(this.hasField() ? Ccarayhua : Scylla, Coatl, Nyami);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Hydra);
    this.addExecutor(ExecutorType.Activate, Ccarayhua);
    this.support();
  }

  zeroMonster() {
    return this.enemy.getMonsters().find((c) => c.isFaceup() && c.attack === 0);
  }

  zeroTarget(takeDamage) {
    const target = orderBy(
      this.enemy
        .getMonsters()
        .filter(
          (c) =>
            c.isFaceup() &&
            c.attack > 0 &&
            (!takeDamage || c.baseAttack + 800 < this.bot.lifePoints),
        ),
      down((c) => c.attack),
    )[0];
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  useRecoil() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.hasField();
    }
    if (this.activateDescription === stringId(Recoil, 1)) {
      const target = this.zeroMonster();
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    }
    const cost = this.bot
      .getMonsters()
      .find((c) => c.isFaceup() && c.attack === 0 && c.isCode(Gardna, Lamia));
    if (
      cost == null ||
      !this.bot.graveyard.some((c) => c.isCode(Ccarayhua, Scylla, Coatl))
    ) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(Ccarayhua, Scylla, Coatl);
    return true;
  }
}

export default MistyReptilianneExecutor;
