// How to play Edison Gladiator Beasts - Valenti.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const Bestiari = 41470137;
const Darius = 25924653;
const Equeste = 57731460;
const Laquari = 78868776;
const Murmillo = 5975022;
const Retiari = 612115;
const Samnite = 2619149;
const Secutor = 77642288;
const Gyzarus = 48156348;
const Heraklinos = 27346636;
const Chariot = 96216229;
const TestTiger = 92373006;
const Prisma = 89312388;
const RescueCat = 14878871;
const Stratos = 40044918;
const Stardust = 44508094;
const WarriorLady = 7572887;
const BlackGarden = 71645242;
const Gladiators = [
  Bestiari,
  Darius,
  Equeste,
  Laquari,
  Murmillo,
  Retiari,
  Samnite,
  Secutor,
  Gyzarus,
  Heraklinos,
];

export class EdisonGladiatorBeastExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 5318639, () =>
      this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(ExecutorType.Activate, 14087893, () =>
      this.defaultBookOfMoon(),
    );
    this.addExecutor(ExecutorType.Activate, 94192409, () =>
      this.defaultCompulsoryEvacuationDevice(),
    );
    this.addExecutor(ExecutorType.Activate, 53582587, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(ExecutorType.Activate, 41420027, () =>
      this.defaultSolemnJudgment(),
    );
    this.addExecutor(ExecutorType.Activate, 97077563, () =>
      this.defaultCallOfTheHaunted(),
    );
    this.addExecutor(ExecutorType.Activate, 29401950, () =>
      this.botDuel.lastSummonedCards.some((c) => c.controller === 1),
    );
    this.addExecutor(
      ExecutorType.Activate,
      44095762,
      () => this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      70342110,
      () => this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      64697231,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      58120309,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      59616123,
      () =>
        this.botDuel.lastChainPlayer === 1 &&
        this.botDuel.currentChain.at(-1)?.isTrap() === true,
    );
    this.addExecutor(ExecutorType.Activate, 12607053, () =>
      this.protectBattle(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Chariot,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, Stardust, () =>
      this.defaultStardustDragonEffect(),
    );
    this.addExecutor(ExecutorType.Activate, 32807846, () => {
      this.ai.selectCard(Stratos, Prisma, WarriorLady);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, RescueCat);
    this.addExecutor(ExecutorType.Activate, RescueCat);
    this.addExecutor(ExecutorType.Summon, Stratos);
    this.addExecutor(ExecutorType.Activate, Stratos);
    this.addExecutor(ExecutorType.Summon, Prisma);
    this.addExecutor(ExecutorType.Activate, Prisma);
    this.addExecutor(ExecutorType.SpSummon, TestTiger);
    this.addExecutor(ExecutorType.Activate, TestTiger);
    this.addExecutor(
      ExecutorType.SpSummon,
      Gyzarus,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Heraklinos,
      () => this.bot.hand.length > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      79229522,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Heraklinos,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Gyzarus,
      () =>
        this.activateDescription !== stringId(Gyzarus, 0) ||
        this.enemy.getFieldCount() > 0,
    );
    for (const code of [
      Laquari,
      Equeste,
      Darius,
      Samnite,
      Retiari,
      Bestiari,
      Murmillo,
      Secutor,
    ]) {
      this.addExecutor(ExecutorType.Summon, code);
      this.addExecutor(ExecutorType.Activate, code);
    }
    this.addExecutor(ExecutorType.Summon, WarriorLady);
    this.addExecutor(
      ExecutorType.Activate,
      WarriorLady,
      () =>
        this.enemy.battlingMonster != null &&
        this.enemy.battlingMonster.attack >= this.dynamicCard.attack,
    );
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  protectBattle() {
    const foe = this.enemy.battlingMonster;
    const ally = this.bot.battlingMonster;
    if (foe == null) {
      return false;
    }
    if (ally == null) {
      return foe.attack >= this.bot.lifePoints;
    }
    return (
      ally.isCode(Gladiators) &&
      (ally.isAttack() ? ally.attack <= foe.attack : ally.defense < foe.attack)
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const source = this.botDuel.currentChain.at(-1);
    if (source == null || source.controller !== 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (source.isCode(Gyzarus, Murmillo, Bestiari) && hint === 502) {
      const enemies = cards.filter((c) => c.controller === 1);
      const garden = source.isCode(Gyzarus)
        ? enemies.find((c) => c.isFaceup() && c.isCode(BlackGarden))
        : null;
      // One target clears the Field Spell without enabling Starlight Road.
      if (
        garden != null &&
        min <= 1 &&
        this.enemy.spellZone.some((c) => c != null && c.isFacedown())
      ) {
        return [garden];
      }
      const targets = orderBy(
        enemies,
        down((c) => c === garden || c.isFloodgate() || c.isMonsterDangerous()),
        down((c) => c.attack),
      ).slice(0, max);
      if (targets.length >= min) {
        return targets;
      }
    }
    let priority = null;
    if (source.isCode(Prisma)) {
      priority = [Gyzarus, Bestiari, Heraklinos, Laquari];
    } else if (source.isCode(Stratos) && hint === 506) {
      priority = [Prisma];
    } else if (source.isCode(RescueCat) && hint === 509) {
      priority = [Samnite, TestTiger];
    } else if (source.isCode(TestTiger) && hint === 507) {
      priority = [Prisma, Samnite, Retiari, Equeste, Laquari];
    } else if (
      source.isCode(Darius) &&
      hint === 509 &&
      cards.some((c) => c.location === CardLocation.Grave)
    ) {
      priority = [Bestiari, Laquari, Equeste];
    } else if (
      (source.isCode(Gladiators) || source.isCode(TestTiger)) &&
      hint === 509
    ) {
      priority = this.tagTargets();
    } else if (source.isCode(Equeste, Samnite) && hint === 506) {
      priority = [Chariot, TestTiger, Laquari, Darius];
    }
    if (priority != null) {
      const selected = [
        ...new Set(
          priority.flatMap((code) =>
            cards.filter((c) => c.controller === 0 && c.isCode(code)),
          ),
        ),
      ].slice(0, max);
      if (selected.length > 0 && selected.length >= min) {
        return selected;
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  tagTargets() {
    const choices = [];
    if (this.bot.hasInGraveyard(Bestiari)) {
      choices.push(Darius);
    }
    if (this.enemy.getSpells().length > 0) {
      choices.push(Bestiari);
    }
    if (this.enemy.getMonsters().some((c) => c.isFaceup())) {
      choices.push(Murmillo);
    }
    if (this.bot.hasInGraveyard(Chariot)) {
      choices.push(Equeste);
    }
    if (this.enemy.graveyard.some((c) => c.isMonster())) {
      choices.push(Retiari);
    }
    choices.push(...[Laquari, Samnite, Darius, Equeste, Secutor]);
    return [...new Set(choices)];
  }
}

export default EdisonGladiatorBeastExecutor;
