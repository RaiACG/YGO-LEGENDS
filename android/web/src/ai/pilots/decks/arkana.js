// How to play Arkana - Red Dark Magician.
import {
  CardLocation,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Red = 46986414;
const Magician = 46986414;
const Rod = 7084129;
const Souls = 97631303;
const Illusion = 12266229;
const Apprentice = 30603688;
const Circle = 47222536;
const Renewal = 9287078;
const Servant = 23020408;
const Eternal = 48680970;
const Knives = 63391643;
const Attack = 2314238;
const Curtain = 99789342;
const Veil = 82404868;
const Salvation = 95477924;

export class ArkanaExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Renewal,
      () =>
        this.threat != null &&
        (this.threat.attack >= 1700 ||
          this.bot.getMonsters().some((c) => c.isCode(Rod, Souls))),
    );
    this.addExecutor(ExecutorType.Activate, Circle, () => this.magicCircle());
    this.addExecutor(ExecutorType.Activate, Eternal, () => {
      if (
        !this.canRevive &&
        this.dynamicCard.isFacedown() &&
        this.enemy.getFieldCount() === 0
      ) {
        return false;
      }
      this.ai.selectCard(
        Red,
        Magician,
        this.enemy.getSpellCount() > 0 ? Attack : Knives,
        Knives,
      );
      return true;
    });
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
    this.addExecutor(ExecutorType.Activate, Illusion, () => {
      this.ai.selectCard(
        this.bot.hasInHand(Souls) ? Rod : Souls,
        Rod,
        Apprentice,
      );
      this.ai.selectNextCard(Illusion, Red, Magician);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Salvation,
      () =>
        this.bot.getFieldSpellCard() == null &&
        !this.bot.hasInSpellZone(Eternal),
    );
    this.addExecutor(ExecutorType.Summon, Rod);
    this.addExecutor(ExecutorType.Activate, Rod, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return false;
      }
      this.ai.selectCard(
        this.faceUp(Circle) ? Salvation : Circle,
        Servant,
        Knives,
        Eternal,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Souls, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        return false;
      }
      this.ai.selectCard(Red, Magician);
      this.ai.selectNextCard(Red, Magician);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Apprentice, () => {
      if (this.bot.getMonsterCount() > 0 && this.bot.battlingMonster != null) {
        return false;
      }
      this.ai.selectCard(Servant, Curtain, Salvation, Red, Magician);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Apprentice, () => {
      if (this.activateDescription !== stringId(Apprentice, 1)) {
        return true;
      }
      const our = this.bot.battlingMonster;
      const enemy = this.enemy.battlingMonster;
      if (our == null || enemy == null) {
        return false;
      }
      const gap =
        (enemy.isAttack() ? enemy.attack : enemy.defense) -
        (our.isAttack() ? our.attack : our.defense);
      return (
        (gap >= 0 && gap < 2000) ||
        (our.isAttack() &&
          enemy.isAttack() &&
          2000 - gap >= this.enemy.lifePoints)
      );
    });
    this.addExecutor(
      ExecutorType.Activate,
      Veil,
      () => this.bot.lifePoints > 1200,
    );
    this.addExecutor(ExecutorType.Activate, Servant, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return this.bot.deck.length > 1;
      }
      if (this.botDuel.player !== 0 || this.botDuel.phase !== DuelPhase.Main1) {
        return false;
      }
      this.ai.selectCard(this.faceUp(Circle) ? Eternal : Circle, Rod, Souls);
      return true;
    });
    // Curtain locks the whole turn. It is a rescue line for hands without a normal starter.
    this.addExecutor(
      ExecutorType.Activate,
      Curtain,
      () => this.bot.getMonsterCount() === 0 && this.bot.lifePoints > 1000,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Attack,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Knives, () => {
      if (this.threat == null) {
        return false;
      }
      this.ai.selectCard(this.threat);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpellSet,
      Eternal,
      () => !this.bot.hasInSpellZone(Eternal),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Renewal,
      () => this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get canRevive() {
    return this.bot.hand
      .concat(this.bot.graveyard)
      .some((c) => c.isCode(Red, Magician));
  }

  faceUp(id) {
    return this.bot.hasInSpellZone(id, true, true);
  }

  get threat() {
    return orderBy(
      this.enemy.getMonsters(),
      down((c) => (c.isFacedown() ? 1200 : c.attack)),
    )[0];
  }

  magicCircle() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.faceUp(Circle);
    }
    const target = this.threat ?? this.enemy.getSpells()[0];
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  onSelectOption(options) {
    let index = options.indexOf(stringId(Souls, 1));
    if (index >= 0) {
      return index;
    }
    index = options.indexOf(stringId(Eternal, this.canRevive ? 1 : 2));
    return index >= 0 ? index : super.onSelectOption(options);
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(Souls, 2) ||
      desc === stringId(Circle, 0) ||
      desc === stringId(Renewal, 0) ||
      desc === stringId(Salvation, 0) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      hint === 504 &&
      max === 1 &&
      cards.length > 0 &&
      cards.every((c) => c.location === CardLocation.MonsterZone)
    ) {
      return orderBy(
        cards,
        up((c) => (c.controller === 1 ? -c.attack : c.attack)),
      ).slice(0, 1);
    }
    if (
      hint === 509 &&
      max === 1 &&
      cards.some((c) => c.isCode(Red, Magician))
    ) {
      return cards.filter((c) => c.isCode(Red, Magician)).slice(0, 1);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ArkanaExecutor;
