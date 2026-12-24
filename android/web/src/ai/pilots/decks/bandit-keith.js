// How to play Bandit Keith - Barrel Dragon and Metalzoa.
import {
  CardLocation,
  CardRace,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, sum, up } from "../lists.js";
const Barrel = 81480460;
const MachineDragon = 27855495;
const Desperado = 76728962;
const Spider = 40634253;
const Raiders = 3113667;
const Limiter = 23171610;
const Zoa = 53753697;
const Metalzoa = 27268998;
const Claws = 83711531;
const Fullmetal = 80870883;
const Illusionist = 29157292;
const Incoming = 94661166;
const Max = 89812483;
const Coating = 91152455;
const Engine = 15216188;

export class BanditKeithExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Fullmetal, () => this.bossEffect());
    this.addExecutor(ExecutorType.Activate, Metalzoa, () => this.bossEffect());
    this.addExecutor(ExecutorType.Activate, Engine, () => {
      this.ai.selectCard(
        Fullmetal,
        Metalzoa,
        Desperado,
        MachineDragon,
        Barrel,
        Zoa,
        Spider,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Max, () => this.upgrade());
    this.addExecutor(ExecutorType.Activate, Coating, () => this.upgrade());
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      79571449,
      () => this.bot.deck.length > 3,
    );
    this.addExecutor(
      ExecutorType.Activate,
      18144506,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      53129443,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        (this.bot.getMonsterCount() === 0 ||
          (this.bot.hasInHand(Desperado) &&
            this.bot.hasInMonstersZone(MachineDragon))),
    );
    this.addExecutor(ExecutorType.Activate, Incoming, () => this.findEngine());
    this.addExecutor(ExecutorType.Activate, Raiders, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return !this.bot.hasInSpellZone(Raiders);
      }
      this.ai.selectCard(Barrel, MachineDragon, Desperado, Spider);
      return true;
    });
    // Take the free Normal Summon before Zoa fills the field.
    this.addExecutor(
      ExecutorType.Summon,
      MachineDragon,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, MachineDragon, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return true;
      }
      this.ai.selectCard(
        this.bot.hasInSpellZone(Raiders) ? Barrel : Desperado,
        Spider,
        Metalzoa,
        Fullmetal,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Illusionist);
    this.addExecutor(ExecutorType.Activate, Illusionist, () => {
      if (this.activateDescription === stringId(Illusionist, 1)) {
        // The Level increase applies on the opponent's turn.
        this.ai.selectRace(this.has(Zoa) ? CardRace.Dragon : CardRace.Fiend);
        return true;
      }
      return this.findTrap();
    });
    this.addExecutor(
      ExecutorType.Summon,
      Zoa,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Zoa, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInMonstersZone(Zoa)
        : this.findTrap(),
    );
    this.addExecutor(ExecutorType.Activate, Desperado, () => this.coinFlip());
    this.addExecutor(ExecutorType.Summon, Spider);
    this.addExecutor(ExecutorType.Activate, Spider, () => this.tradeSpider());
    this.addExecutor(
      ExecutorType.Activate,
      Barrel,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 83764718, () => {
      this.ai.selectCard(
        MachineDragon,
        Desperado,
        Barrel,
        Illusionist,
        Zoa,
        Spider,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Max, Coating, Engine) &&
        !this.set(this.dynamicCard.id) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Activate, Claws, () => this.playClaws());
    this.addExecutor(ExecutorType.Activate, Limiter, () =>
      this.doubleForDamage(),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  has(id) {
    return this.bot.hasInHand(id) || this.bot.hasInMonstersZone(id);
  }

  set(id) {
    return this.bot.getSpells().some((c) => c.isFacedown() && c.id === id);
  }

  get enemyBody() {
    return this.enemy.getMonsters().some((c) => c.isFaceup());
  }

  findEngine() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return this.enemy.getMonsters().some((c) => c.isDefense());
    }
    if (!this.has(Zoa)) {
      this.ai.selectCard(Zoa, Illusionist);
    } else if (!this.set(Max) && !this.bot.hasInHand(Max)) {
      this.ai.selectCard(Max, Metalzoa);
    } else {
      this.ai.selectCard(Claws, Fullmetal, Engine);
    }
    return true;
  }

  findTrap() {
    if (this.bot.getSpellCountWithoutField() >= 4) {
      return false;
    }
    if (!this.set(Max)) {
      this.ai.selectCard(Max, Engine, Coating);
    } else if (!this.set(Engine)) {
      this.ai.selectCard(Engine, Coating);
    } else if (!this.set(Coating)) {
      this.ai.selectCard(Coating);
    } else {
      return false;
    }
    return true;
  }

  bossEffect() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return this.findTrap();
    }
    if (this.botDuel.lastChainPlayer !== 1) {
      return false;
    }
    if (this.dynamicCard.id === Fullmetal) {
      return true;
    }
    const target = orderBy(
      this.enemy
        .getMonsters()
        .filter((c) => c.isFaceup() && !this.botDuel.chainTargets.includes(c)),
      down((c) => c.attack),
    )[0];
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  upgrade() {
    if (
      this.botDuel.currentChain.some((c) => c != null && c.isCode(Max, Coating))
    ) {
      return false;
    }
    const body = orderBy(
      this.bot
        .getMonsters()
        .filter((c) => c.isFaceup() && c.isCode(Illusionist, Zoa, Claws)),
      down((c) => this.botDuel.chainTargets.includes(c)),
      up((c) => c.attack),
    )[0];
    if (body == null) {
      return false;
    }
    this.ai.selectCard(body);
    if (this.dynamicCard.id === Coating || body.hasRace(CardRace.Dragon)) {
      this.ai.selectNextCard(Fullmetal, Metalzoa);
    } else {
      this.ai.selectNextCard(Metalzoa, Fullmetal);
    }
    return true;
  }

  playClaws() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      const fodder = this.bot
        .getSpells()
        .find((c) => c.isFacedown() && c.isCode(Engine, Coating));
      if (fodder == null || !this.set(Max)) {
        return false;
      }
      this.ai.selectCard(fodder);
    } else {
      this.ai.selectCard(Engine, Coating, Max);
    }
    return true;
  }

  coinFlip() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    if (this.dynamicCard.location === CardLocation.Grave) {
      this.ai.selectCard(MachineDragon, Barrel);
      return true;
    }
    return (
      this.enemyBody &&
      (this.botDuel.player === 1 ||
        this.dynamicCard.attacked ||
        this.enemy
          .getMonsters()
          .some((c) => c.isFaceup() && c.attack >= this.dynamicCard.attack))
    );
  }

  tradeSpider() {
    if (this.activateDescription === stringId(Spider, 1)) {
      return true;
    }
    const target = orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup()),
      down((c) => c.attack),
    )[0];
    if (
      target == null ||
      (target.attack < 1800 && !this.bot.hasInHand(Desperado))
    ) {
      return false;
    }
    this.ai.selectCard(Spider);
    this.ai.selectNextCard(target);
    return true;
  }

  doubleForDamage() {
    if (
      this.botDuel.player !== 0 ||
      this.botDuel.turn === 1 ||
      this.botDuel.phase !== DuelPhase.Main1
    ) {
      return false;
    }
    const machines = this.bot
      .getMonsters()
      .filter((c) => c.isAttack() && c.hasRace(CardRace.Machine));
    const damage = sum(machines, (c) => c.attack);
    const blockers = sum(this.enemy.getMonsters(), (c) =>
      c.isAttack() ? c.attack : 2500,
    );
    return (
      damage - blockers < this.enemy.lifePoints &&
      (damage * 2 - blockers >= this.enemy.lifePoints ||
        (damage >= 4000 && this.set(Engine)))
    );
  }

  onSelectYesNo(desc) {
    if (desc === stringId(MachineDragon, 3)) {
      return this.enemy.getMonsterCount() > 0;
    }
    if (
      desc === stringId(Max, 2) ||
      desc === stringId(Coating, 1) ||
      desc === stringId(Fullmetal, 2) ||
      desc === stringId(Illusionist, 2) ||
      desc === stringId(Engine, 2) ||
      desc === stringId(Engine, 3)
    ) {
      return true;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length > 0 && cards.every((c) => c != null)) {
      if (hint === 502 || hint === 514) {
        const enemies = orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => (c.isFacedown() ? 1200 : c.attack)),
        ).slice(0, max);
        if (enemies.length >= min) {
          return enemies;
        }
      }
      if (
        hint === 501 &&
        cards.every(
          (c) => c.controller === 0 && c.location === CardLocation.Hand,
        )
      ) {
        return orderBy(
          cards,
          down((c) => c.id === Desperado),
          down((c) => c.id === Barrel),
          up((c) => c.isCode(Max, MachineDragon, Zoa, Incoming)),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default BanditKeithExecutor;
