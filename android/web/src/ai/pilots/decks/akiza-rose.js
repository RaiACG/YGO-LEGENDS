// How to play Akiza Izinski - Black Rose Dragon.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const White = 12213463;
const Red = 26118970;
const Blue = 98884569;
const Rox = 93708824;
const Fairy = 44125452;
const Girl = 29177818;
const Witch = 17720747;
const RuddyWitch = 29107423;
const Garden = 69053263;
const Shoot = 69167267;
const Cloister = 84335863;
const BlackRose = 73580471;
const Ruddy = 40139997;
const Bramble = 6560411;
const Moonlight = 33698022;
const Maiden = 53325667;
const Rage = 33955120;

export class AkizaRoseExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Cloister, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return !this.hasField();
      }
      this.ai.selectCard(Rox, Red, Girl, Blue, White);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Garden, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        return true;
      }
      if (this.bot.hasInSpellZone(Garden)) {
        return false;
      }
      this.ai.selectYesNo(true);
      this.ai.selectCard(
        !this.has(White) && (this.has(Rox) || this.has(Red) || this.has(Girl))
          ? White
          : Rox,
        Red,
        White,
        Blue,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Summon,
      RuddyWitch,
      () =>
        !this.has(Witch) &&
        !this.has(Fairy) &&
        !this.bot.hasInGraveyard(Witch) &&
        !this.bot.hasInGraveyard(Fairy) &&
        this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, RuddyWitch, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(BlackRose, Ruddy);
      } else {
        this.ai.selectCard(Witch);
        this.ai.selectNextCard(Fairy);
        this.ai.selectYesNo(true);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Witch);
    this.addExecutor(ExecutorType.Activate, Fairy);
    this.addExecutor(ExecutorType.Activate, Girl);
    this.addExecutor(ExecutorType.Activate, White, () => {
      this.ai.selectCard(Red, Rox, Blue);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Red, () => {
      this.ai.selectCard(Rox, White, Blue);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Blue, () => {
      this.ai.selectCard(BlackRose, Bramble, Maiden, Girl);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Rox, () => {
      this.ai.selectCard(
        this.has(Garden) || this.bodies(7) > 0 ? Shoot : Garden,
        Shoot,
        Blue,
      );
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, White);
    this.addExecutor(ExecutorType.Summon, Rox);
    this.addExecutor(ExecutorType.Summon, Red);
    this.addExecutor(
      ExecutorType.Summon,
      Girl,
      () => this.has(White) || this.bodies(4) > 0,
    );
    this.addExecutor(ExecutorType.Summon, White);
    this.addExecutor(ExecutorType.Summon, Blue);
    this.addExecutor(ExecutorType.Summon, Witch);
    this.addExecutor(ExecutorType.SpSummon, BlackRose, () => this.clearBoard());
    this.addExecutor(ExecutorType.Activate, BlackRose, () => {
      if (this.activateDescription === stringId(BlackRose, 0)) {
        return this.clearBoard();
      }
      const target = this.enemy.getMonsters().find((c) => c.isDefense());
      if (target == null) {
        return false;
      }
      this.ai.selectCard(Girl, Fairy, RuddyWitch);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Bramble);
    this.addExecutor(ExecutorType.Activate, Bramble, () => {
      if (this.dynamicCard.location !== CardLocation.Grave) {
        return this.clearBoard();
      }
      this.ai.selectCard(Girl, RuddyWitch);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Moonlight,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Moonlight, () =>
      this.aimAtMonster(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Ruddy,
      () => this.attackingTurn || !this.bot.hasInMonstersZone(Bramble),
    );
    this.addExecutor(ExecutorType.Activate, Ruddy, () => {
      if (this.activateDescription === stringId(Ruddy, 1)) {
        return this.opposingChain;
      }
      const destroy =
        this.enemy.getMonsterCount() + this.enemy.getSpellCount() >=
        this.bot.getMonsterCount() + this.bot.getSpellCount();
      this.ai.selectYesNo(destroy);
      return destroy || this.enemy.graveyard.length > this.bot.graveyard.length;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      BlackRose,
      () => !this.clearBoard(),
    );
    this.addExecutor(ExecutorType.SpSummon, Rage);
    this.addExecutor(ExecutorType.Activate, Rage, () => {
      this.ai.selectCard(Girl, Maiden);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Maiden);
    this.addExecutor(ExecutorType.Activate, Maiden, () => {
      this.ai.selectCard(Ruddy, BlackRose, Bramble, Rox);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Shoot, () => {
      if (
        this.dynamicCard.location !== CardLocation.Grave &&
        this.botDuel.player === 1
      ) {
        return false;
      }
      this.ai.selectCard(
        this.bodies(3) > 0 ? White : Rox,
        Red,
        Blue,
        White,
        BlackRose,
      );
      return true;
    });
    this.support(Shoot);
  }

  hasField() {
    return this.bot.hasInSpellZone(Cloister) || this.bot.hasInSpellZone(Garden);
  }

  clearBoard() {
    const garden = this.bot.hasInSpellZone(Garden);
    if (garden && this.enemy.lifePoints <= 2400) {
      return true;
    }
    const threats = this.enemy.getMonsterCount() + this.enemy.getSpellCount();
    const own = this.bot.getMonsterCount() + this.bot.getSpellCount();
    return threats > 0 && (threats >= own || (garden && threats + 2 >= own));
  }
}

export default AkizaRoseExecutor;
