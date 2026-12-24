// How to play Pegasus - Toon World.
import {
  CardLocation,
  CardPosition,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy, sum, up } from "../lists.js";
import { RankedToonExecutor } from "./ranked-toon.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Soldier = 28711704;
const ToonMagician = 21296502;
const Harpie = 64116319;
const Relinquished = 64631466;
const Ritual = 41426869;
const Prep = 13048472;
const Fusion = 78063197;
const Illusionist = 89785779;
const Millennium = 41578483;
const Thousand = 63519819;
const Instant = 1845204;

export class PegasusToonExecutor extends RankedToonExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.executors.splice(
      0,
      0,
      planned(ExecutorType.Activate, 55144522, () => this.bot.deck.length >= 3),
    );
    // Use Shadow Toon before stealing or tributing its target.
    this.executors.splice(
      1,
      0,
      planned(ExecutorType.Activate, 6958551, () => this.takeStrongest()),
    );
    this.executors.splice(
      2,
      0,
      planned(ExecutorType.Activate, Millennium, () => this.answerMonster()),
    );
    this.executors.splice(
      3,
      0,
      planned(ExecutorType.Activate, Illusionist, () => this.useIllusionist()),
    );
    this.executors.splice(
      4,
      0,
      planned(ExecutorType.Activate, Prep, () => {
        this.ai.selectCard(Ritual);
        this.ai.selectNextCard(Relinquished);
        return true;
      }),
    );
    this.addExecutor(ExecutorType.Activate, 33453260, () =>
      this.takeStrongest(),
    );
    this.addExecutor(ExecutorType.Activate, 27699122, () => {
      this.ai.selectCard(Soldier, ToonMagician, Harpie);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Soldier,
      () => sum(this.bot.getMonsters(), (c) => c.attack) < 3000,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Harpie,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(ExecutorType.Activate, ToonMagician, () => {
      this.ai.selectCard(89997728, 91500017, 7293697, Harpie);
      if (this.activateDescription === stringId(ToonMagician, 1)) {
        this.ai.selectNextCard(6958551, 27699122, 53094821);
      } else {
        this.ai.selectNextCard(Soldier, 72921536, Harpie);
      }
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Soldier,
      () => this.enemy.lifePoints > 3000 && this.takeStrongest(),
    );
    this.addExecutor(ExecutorType.Activate, Ritual, () => this.ritualSummon());
    this.addExecutor(ExecutorType.Activate, Relinquished, () =>
      this.takeStrongest(),
    );
    this.addExecutor(ExecutorType.Activate, Fusion, () => this.eyesFusion());
    this.addExecutor(ExecutorType.Activate, Instant, () => this.instantEyes());
    this.addExecutor(ExecutorType.Activate, Thousand, () =>
      this.takeStrongest(),
    );
    // Keep an emergency blocker if no Toon or Ritual line was available.
    this.addExecutor(
      ExecutorType.MonsterSet,
      Illusionist,
      () =>
        this.bot.getMonsterCount() === 0 &&
        !this.bot.hasInHand(Ritual) &&
        !this.bot.hasInHand(Fusion),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.id === 53094821 &&
        this.bot.getSpellCountWithoutField() < 4,
    );
  }

  onSelectPosition(cardId, positions) {
    // The shared pilot sees a printed zero. A Ritual Summon before battle
    // can immediately borrow the strongest opposing monster's ATK.
    if (
      cardId === Relinquished &&
      this.botDuel.player === 0 &&
      this.botDuel.turn > 1 &&
      this.botDuel.phase === DuelPhase.Main1 &&
      positions.includes(CardPosition.FaceUpAttack) &&
      this.enemy.getMonsters().some((c) => c.isFaceup() && c.attack > 0)
    ) {
      return CardPosition.FaceUpAttack;
    }
    return super.onSelectPosition(cardId, positions);
  }

  takeStrongest() {
    let monster = orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup() && c.attack > 0),
      down((c) => c.attack),
    )[0];
    if (monster == null && this.dynamicCard.isCode(Relinquished, Thousand)) {
      monster = this.enemy
        .getMonsters()
        .find((c) => c.isFaceup() && c.hasType(CardType.Effect));
    }
    if (monster == null) {
      return false;
    }
    this.ai.selectCard(monster);
    return true;
  }

  ritualSummon() {
    if (
      this.bot.getSpellCountWithoutField() > 3 ||
      this.bot.getMonsterCount() >= 5
    ) {
      return false;
    }
    if (
      this.enemy.getMonsterCount() === 0 &&
      !this.bot.hasInHand(Illusionist) &&
      !this.bot.hasInGraveyard(Illusionist) &&
      !this.bot.hasInHand(Fusion)
    ) {
      return false;
    }
    this.ai.selectCard(Relinquished);
    return true;
  }

  onSelectRitualTribute(cards, sum, min, max) {
    // Illusionist returns to hand on the Ritual Summon and becomes a second removal option.
    if (sum === 1 && min <= 1 && max >= 1) {
      const tribute = orderBy(
        cards.filter((c) => c != null && c.level > 0),
        down((c) => c.id === Illusionist),
        down((c) => c.location === CardLocation.Hand),
        up((c) => c.attack),
      )[0];
      if (tribute != null) {
        return [tribute];
      }
    }
    return super.onSelectRitualTribute(cards, sum, min, max);
  }

  answerMonster() {
    if (
      this.botDuel.lastChainPlayer !== 1 ||
      this.bot.getSpellCountWithoutField() >= 5
    ) {
      return false;
    }
    // Negating the activated name takes priority over the largest ATK gain.
    // The equip prompt chooses among the engine’s legal field and GY targets.
    return true;
  }

  useIllusionist() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    if (
      this.bot.getSpellCountWithoutField() >= 5 ||
      this.botDuel.currentChain.some((c) => c?.id === Millennium)
    ) {
      return false;
    }
    return (
      this.botDuel.player === 0 ||
      this.botDuel.lastChainPlayer === 1 ||
      this.botDuel.phase >= DuelPhase.BattleStart
    );
  }

  eyesFusion() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return this.bot.getSpellCountWithoutField() < 5;
    }
    if (
      this.bot.hasInMonstersZone(Relinquished) &&
      !this.bot.hasInGraveyard(Relinquished) &&
      !this.bot.hasInHand(Relinquished) &&
      this.bot.getMonsters().some((c) => c.id === Relinquished && c.attack > 0)
    ) {
      return false;
    }
    this.ai.selectCard(Millennium);
    return true;
  }

  instantEyes() {
    // Instant Fusion expires this turn. Thousand-Eyes also prevents friendly attacks.
    if (
      this.bot.lifePoints <= 1000 ||
      this.bot.getSpellCountWithoutField() > 3 ||
      this.bot.getMonsterCount() >= 5 ||
      this.enemy.getMonsterCount() === 0
    ) {
      return false;
    }
    if (
      !this.bot.hasInHand(Illusionist) &&
      !this.bot.hasInGraveyard(Illusionist)
    ) {
      if (
        this.botDuel.phase === DuelPhase.Main1 &&
        this.botDuel.turn > 1 &&
        this.bot.getMonsters().some((c) => c.isAttack() && c.attack > 0)
      ) {
        return false;
      }
      this.ai.selectCard(Thousand);
    } else {
      this.ai.selectCard(Millennium);
    }
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      hint === 518 &&
      max === 1 &&
      cards.length > 0 &&
      cards.every((c) => c != null && c.controller === 1)
    ) {
      const source = this.botDuel.currentChain.findLast(
        (c) => c != null && c.controller === 1,
      );
      return orderBy(
        cards,
        down((c) => source != null && c.id === source.id),
        down((c) => c.location === CardLocation.MonsterZone),
        down((c) => c.attack),
      ).slice(0, 1);
    }
    if (
      hint === 514 &&
      max === 1 &&
      cards.length > 0 &&
      cards.every(
        (c) =>
          c != null &&
          c.controller === 0 &&
          c.isCode(Relinquished, Millennium, Thousand),
      )
    ) {
      return orderBy(
        cards,
        down((c) => c.id === Millennium),
      ).slice(0, 1);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Harpie, 1)) {
      if (this.enemy.getSpellCount() === 0) {
        return false;
      }
      this.ai.selectCard(this.enemy.getSpells());
      return true;
    }
    return super.onSelectYesNo(desc);
  }
}

export default PegasusToonExecutor;
