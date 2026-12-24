// How to play Joey Wheeler - Red-Eyes and Hermos.
import {
  CardLocation,
  CardRace,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const Red = 74677422;
const Meteor = 27657173;
const Rocket = 30860696;
const Alligator = 4881365;
const Gearfried = 85651167;
const Jinzo = 40275470;
const Metal = 93969023;
const Wizard = 40235813;
const Dice = 76630812;
const Fang = 57135971;
const Insight = 92353449;
const Fusion = 6172122;
const Hermos = 46232525;
const Exceed = 17242022;
const Slash = 21140872;
const Sword = 19747827;
const Cannon = 46354113;
const Flare = 44405066;

export class JoeyWheelerExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Slash,
      () =>
        this.activateDescription !== stringId(Slash, 1) ||
        this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, Exceed, () => {
      this.ai.selectCard(Alligator, Jinzo, Red, Meteor, Rocket);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Jinzo);
    this.addExecutor(ExecutorType.Activate, Dice, () => this.roll());
    this.addExecutor(ExecutorType.Activate, Fang, () => this.chain());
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
    this.addExecutor(ExecutorType.Activate, Wizard, () => {
      if (
        this.enemy.getMonsterCount() > 0 &&
        this.bot.getMonsterCount() === 0
      ) {
        return true;
      }
      if (this.bot.getMonsterCount() > 0) {
        return false;
      }
      this.ai.selectCard(Alligator, Rocket, Dice);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Insight, () => {
      this.ai.selectCard(Meteor, Gearfried, Red);
      this.ai.selectNextCard(this.bot.hasInHand(Fusion) ? Fang : Fusion, Fang);
      return true;
    });
    // The Fusion spell imposes a full turn summon restriction. Use it before committing bodies.
    this.addExecutor(ExecutorType.Activate, Fusion, () => {
      this.ai.selectCard(Exceed, Slash);
      this.ai.selectMaterials([Red, Alligator, Jinzo, Rocket, Gearfried]);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Exceed, () => {
      if (this.enemyBoss == null) {
        return false;
      }
      this.ai.selectCard(this.enemyBoss);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Alligator, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        this.ai.selectCard(Wizard, Dice);
        this.ai.selectNextCard(Meteor, Red, Dice);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Alligator);
    this.addExecutor(ExecutorType.Activate, Rocket, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        this.ai.selectCard(Dice);
        if (this.enemyBoss != null) {
          this.ai.selectNextCard(this.enemyBoss);
        }
      } else {
        this.ai.selectCard(Gearfried, Rocket);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Meteor, () => {
      this.ai.selectCard(
        this.dynamicCard.location === CardLocation.Grave ? Fusion : Red,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 83764718, () => {
      this.ai.selectCard(Alligator, Exceed, Slash, Red, Jinzo, Rocket, Meteor);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Gearfried);
    this.addExecutor(ExecutorType.Summon, Rocket);
    this.addExecutor(ExecutorType.Activate, Gearfried, () =>
      this.activateDescription === stringId(Gearfried, 1)
        ? this.bot.hasInGraveyard(Red)
        : this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Metal, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Fang, Fusion, Insight);
      } else {
        this.ai.selectCard(Slash, Exceed, Gearfried, Red, Meteor);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Hermos, () => this.forge());
    this.addExecutor(ExecutorType.Activate, Sword, () => this.equip());
    this.addExecutor(ExecutorType.Activate, Cannon, () => this.equip());
    this.addExecutor(
      ExecutorType.SpSummon,
      Flare,
      () => this.botDuel.turn === 1 || this.botDuel.phase === DuelPhase.Main2,
    );
    this.addExecutor(ExecutorType.Activate, Flare);
    this.addExecutor(
      ExecutorType.SpellSet,
      Fang,
      () => !this.bot.hasInSpellZone(Fang),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Dice,
      () => !this.bot.hasInSpellZone(Dice),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get enemyBoss() {
    return orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup()),
      down((c) => c.attack),
    )[0];
  }

  get bearer() {
    return orderBy(
      this.bot
        .getMonsters()
        .filter((c) => c.isFaceup() && !c.isCode(Cannon, Sword)),
      down((c) => c.attack),
    )[0];
  }

  roll() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      if (this.enemyBoss == null) {
        return false;
      }
      this.ai.selectCard(this.enemyBoss);
      return true;
    }
    return this.botDuel.player === 0
      ? this.botDuel.turn > 1 && this.botDuel.phase === DuelPhase.BattleStart
      : this.enemy.battlingMonster != null;
  }

  chain() {
    if (this.dynamicCard.isFaceup()) {
      const threat = orderBy(
        this.enemy
          .getMonsters()
          .filter((c) => c.isFaceup() && c.hasType(CardType.Effect)),
        down((c) => c.attack),
      )[0];
      if (
        threat == null ||
        (threat.attack < 1500 && this.botDuel.player === 1)
      ) {
        return false;
      }
      this.ai.selectCard(threat);
    } else {
      if (this.enemy.getMonsterCount() === 0) {
        return false;
      }
      this.ai.selectCard(Slash, Red, Meteor, Gearfried, Exceed);
    }
    return true;
  }

  forge() {
    const target = this.bearer;
    if (target == null || target.attack < 1500) {
      return false;
    }
    const material = orderBy(
      this.bot.hand.filter(
        (c) =>
          c.isMonster() &&
          (c.hasRace(CardRace.Warrior) || c.hasRace(CardRace.Dragon)),
      ),
      down((c) => c.hasRace(CardRace.Warrior)),
    )[0];
    if (material == null) {
      return false;
    }
    this.ai.selectMaterials(material);
    this.ai.selectCard(material.hasRace(CardRace.Warrior) ? Cannon : Sword);
    return true;
  }

  equip() {
    if (this.bearer == null) {
      return false;
    }
    this.ai.selectCard(this.bearer);
    return true;
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(Rocket, 3) ||
      desc === stringId(Gearfried, 2) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectOption(options) {
    const mode =
      this.enemy.getMonsterCount() > 0 && this.bot.getMonsterCount() === 0
        ? 2
        : 1;
    const index = options.indexOf(stringId(Wizard, mode));
    return index >= 0 ? index : super.onSelectOption(options);
  }
}

export default JoeyWheelerExecutor;
