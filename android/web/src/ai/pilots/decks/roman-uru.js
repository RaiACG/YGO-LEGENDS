// How to play Roman Goodwin - Earthbound Immortal Uru.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { down, orderBy, up } from "../lists.js";
import { DarkSignerExecutor } from "./dark-signer.js";
const Uru = 15187079;
const SpiderWeb = 69408987;
const Splitter = 34034150;
const Baby = 60023855;
const Sting = 28388927;
const Pin = 65899613;
const Twinbow = 54772065;
const Tarantula = 90162951;
const Gainer = 26556950;
const Sins = 62541668;
const Chimera = 90126061;

export class RomanUruExecutor extends DarkSignerExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, SpiderWeb, () => !this.hasField());
    this.addExecutor(
      ExecutorType.SpSummon,
      Splitter,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, Splitter);
    this.addExecutor(ExecutorType.Activate, Baby, () => this.spider());
    this.addExecutor(ExecutorType.SpSummon, Tarantula);
    this.addExecutor(ExecutorType.Activate, Tarantula, () =>
      this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && c.attack <= this.dynamicCard.attack),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Chimera,
      () => this.bodies(5) === 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Chimera,
      () => this.bot.hand.length > 1,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Gainer,
      () =>
        this.bot
          .getMonsters()
          .some((c) => c.id === Tarantula && c.attack < 1800) &&
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Gainer, () =>
      this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && c.defense <= this.dynamicCard.defense),
    );
    this.addExecutor(ExecutorType.SpSummon, Sins, () =>
      this.bot.hasInMonstersZone(Gainer),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Sins,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Uru, () => this.control());
    this.addExecutor(ExecutorType.SpSummon, Twinbow);
    this.addExecutor(ExecutorType.Activate, Pin);
    this.addExecutor(ExecutorType.Summon, Sting);
    this.addExecutor(ExecutorType.Activate, Sting, () => {
      if (this.activateDescription === stringId(Sting, 0)) {
        this.ai.selectCard(this.has(Twinbow) ? Pin : Twinbow, Pin);
        return true;
      }
      const target = this.botDuel.currentChain.at(-1);
      const cost = this.spare();
      if (
        !this.opposingChain ||
        target == null ||
        target.location !== CardLocation.MonsterZone ||
        cost == null ||
        target.isDisabled()
      ) {
        return false;
      }
      this.ai.selectCard(cost);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      43422537,
      () =>
        this.bot.hasInHand(Uru) &&
        this.hasField() &&
        this.bot.getMonsterCount() >= 2 &&
        !this.bot.hasInMonstersZone(Uru),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Baby,
      () => this.bot.hasInHand(Pin) && this.has(Uru),
    );
    this.addExecutor(
      ExecutorType.MonsterSet,
      Baby,
      () => this.bot.getMonsterCount() === 0,
    );
    this.support();
  }

  spare() {
    return orderBy(
      this.bot
        .getMonsters()
        .filter((c) => c.isCode(Baby, Pin, Twinbow, Splitter)),
      up((c) => c.attack),
    )[0];
  }

  control() {
    const victim = orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup()),
      down((c) => c.attack),
    )[0];
    const cost = this.spare();
    if (
      victim == null ||
      cost == null ||
      !this.hasField() ||
      victim.attack < cost.attack
    ) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(victim);
    return true;
  }

  spider() {
    if (this.dynamicCard.location !== CardLocation.Grave) {
      if (
        this.bot
          .getMonsters()
          .filter((c) => c.isCode(Baby) && c.isFaceup() && c.level === 5)
          .length < 3
      ) {
        return false;
      }
      this.ai.selectCard(Baby);
      return true;
    }
    // Paying half LP increases the entire swarm's ATK only when behind or near parity.
    if (
      !this.bot.hasInMonstersZone(Tarantula) ||
      this.bot.lifePoints < 3000 ||
      this.enemy.lifePoints - Math.trunc(this.bot.lifePoints / 2) <=
        Math.abs(this.enemy.lifePoints - this.bot.lifePoints)
    ) {
      return false;
    }
    this.ai.selectCard(Tarantula);
    this.ai.selectNextCard(this.hasField() ? Uru : Splitter, Splitter, Baby);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      this.actor === Splitter &&
      cards.length >= min &&
      cards.every((c) => c.id === Baby)
    ) {
      return cards.slice(0, max);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RomanUruExecutor;
