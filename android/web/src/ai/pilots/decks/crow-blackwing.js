// How to play Crow Hogan - Blackwing.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Simoon = 81470373;
const Sudri = 70465810;
const Vata = 71187462;
const Gale = 2009101;
const Kris = 81105204;
const Bora = 49003716;
const Whirlwind = 91351370;
const Feather = 7602800;
const Shamal = 8571567;
const Chinook = 34976176;
const Oroshi = 73652465;
const Raikiri = 16051717;
const Dragon = 9012916;
const Winged = 9012916;
const Nothung = 95040215;
const Armor = 54082269;
const Assault = 73218989;
const Boreastorm = 10602628;
const Silverwind = 33236860;

export class CrowBlackwingExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Whirlwind, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        this.ai.selectCard(
          !this.has(Sudri) && this.bot.hasInMonstersZone(Simoon)
            ? Sudri
            : !this.has(Vata)
              ? Vata
              : !this.has(Gale)
                ? Gale
                : Bora,
          Vata,
          Bora,
          Gale,
          Chinook,
          Oroshi,
        );
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Feather, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        this.ai.selectCard(Gale, Vata, Bora, Kris, Sudri);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Shamal, () => {
      if (this.dynamicCard.location !== CardLocation.Grave) {
        return !this.has(Feather);
      }
      if (this.bot.lifePoints <= 700) {
        return false;
      }
      this.ai.selectCard(Gale, Kris, Bora, Chinook, Vata);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Simoon, () => {
      this.ai.selectCard(Bora, Oroshi, Chinook, Kris, Shamal, Gale, Vata);
      this.ai.selectOption(0);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Sudri);
    this.addExecutor(ExecutorType.Activate, Sudri, () => {
      if (this.activateDescription !== stringId(Sudri, 0)) {
        return false;
      }
      this.ai.selectCard(
        !this.has(Vata) ? Vata : !this.has(Feather) ? Shamal : Chinook,
        Chinook,
        Feather,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Kris);
    this.addExecutor(ExecutorType.Summon, Bora);
    this.addExecutor(ExecutorType.Summon, Gale);
    this.addExecutor(ExecutorType.Summon, Vata);
    this.addExecutor(ExecutorType.SpSummon, Vata);
    this.addExecutor(ExecutorType.Activate, Vata, () => {
      this.ai.selectCard(Simoon, Sudri, Chinook);
      this.ai.selectNextCard(Dragon);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Gale);
    this.addExecutor(ExecutorType.Activate, Gale, () => this.aimAtMonster());
    this.addExecutor(ExecutorType.SpSummon, Kris);
    this.addExecutor(ExecutorType.SpSummon, Bora);
    this.addExecutor(ExecutorType.Activate, Chinook, () => {
      const target = this.botDuel.currentChain.at(-1);
      if (
        !this.opposingChain ||
        target == null ||
        target.location !== CardLocation.MonsterZone ||
        target.isDisabled()
      ) {
        return false;
      }
      this.ai.selectCard(target);
      this.ai.selectNextCard(Boreastorm, Nothung);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Raikiri, () => this.occupied());
    this.addExecutor(ExecutorType.Activate, Raikiri, () => {
      const targets = orderBy(
        this.enemy.getMonsters(),
        down((c) => c.attack),
      ).concat(this.enemy.getSpells());
      if (targets.length === 0) {
        return false;
      }
      this.ai.selectCard(targets);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Assault,
      () =>
        this.bot.graveyard.some((c) => c.id === Boreastorm) &&
        this.bot
          .getMonsters()
          .concat(this.bot.graveyard)
          .some((c) => c.id === Dragon),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Assault,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() > this.bot.getMonsterCount() &&
        this.enemy.lifePoints > 700,
    );
    this.addExecutor(ExecutorType.SpSummon, Armor);
    this.addExecutor(ExecutorType.Activate, Armor, () => {
      if (this.activateDescription === stringId(Armor, 0)) {
        return this.aimAtMonster();
      }
      return this.enemy.getMonsterCount() > 0;
    });
    this.addExecutor(ExecutorType.SpSummon, Nothung);
    this.addExecutor(ExecutorType.Activate, Nothung);
    this.addExecutor(
      ExecutorType.SpSummon,
      Oroshi,
      () => this.bodies(6) + this.bodies(7) > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Silverwind,
      () => this.enemy.getMonsterCount() > 1,
    );
    this.addExecutor(ExecutorType.Activate, Silverwind, () =>
      this.aimAtMonster(),
    );
    this.addExecutor(ExecutorType.SpSummon, Winged);
    this.addExecutor(ExecutorType.Activate, Winged);
    this.addExecutor(ExecutorType.Activate, Dragon, () => this.aimAtMonster());
    this.addExecutor(ExecutorType.SpSummon, Raikiri);
    this.addExecutor(ExecutorType.SpSummon, Boreastorm);
    this.support();
  }

  occupied() {
    return this.enemy.getMonsterCount() + this.enemy.getSpellCount() > 0;
  }
}

export default CrowBlackwingExecutor;
