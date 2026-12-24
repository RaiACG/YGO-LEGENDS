// How to play Tengu Plant - Toronto.
import { CardType, DuelPhase, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
const Dandy = 15341821;
const Tengu = 10028593;
const Lonefire = 48686504;
const Bulb = 67441435;
const Spore = 11747708;
const Debris = 14943837;
const Sangan = 26202165;
const Guide = 10802915;
const Soldier = 72989439;
const Formula = 50091196;
const Librarian = 90953320;
const Scrap = 76774528;
const Trishula = 52687916;
const Brionac = 50321796;
const Rose = 73580471;
const ThunderKing = 71564252;
const Caius = 9748752;

export class TorontoPlantExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 23434538, () =>
      this.defaultMaxxC(),
    );
    this.addExecutor(ExecutorType.Activate, 97268402, () =>
      this.defaultEffectVeiler(),
    );
    this.addExecutor(ExecutorType.Activate, 19613556, () =>
      this.defaultHeavyStorm(),
    );
    this.addExecutor(ExecutorType.Activate, 5318639, () =>
      this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(ExecutorType.Activate, 53129443, () =>
      this.defaultDarkHole(),
    );
    this.addExecutor(ExecutorType.Activate, 14087893, () =>
      this.defaultBookOfMoon(),
    );
    this.addExecutor(ExecutorType.Activate, 73915051, () =>
      this.defaultScapegoat(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      64697231,
      () => this.enemy.hand.length >= 4,
    );
    this.addExecutor(ExecutorType.Activate, 84749824, () =>
      this.defaultSolemnWarning(),
    );
    this.addExecutor(ExecutorType.Activate, 41420027, () =>
      this.defaultSolemnJudgment(),
    );
    this.addExecutor(ExecutorType.Activate, 53582587, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(ExecutorType.Activate, 97077563, () =>
      this.defaultCallOfTheHaunted(),
    );
    this.addExecutor(ExecutorType.Activate, 44330098);
    this.addExecutor(
      ExecutorType.Activate,
      98045062,
      () =>
        this.botDuel.player === 1 &&
        this.botDuel.phase > DuelPhase.Main1 &&
        this.defaultBookOfMoon(),
    );
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      if (this.bot.hasInGraveyard(Dandy) && this.bot.hasInGraveyard(Bulb)) {
        return false;
      }
      return this.pick(Dandy, Bulb, Spore);
    });
    this.addExecutor(ExecutorType.Activate, 2295440, () => {
      if (
        !this.bot.hasInHand(Dandy) &&
        this.bot.getMonsterCount() === 0 &&
        !this.bot.hasInHand(Tengu)
      ) {
        return false;
      }
      this.ai.selectCard(Dandy, Spore, Bulb);
      this.ai.selectNextCard(Bulb, Spore);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      37520316,
      () =>
        this.bot.getMonsters().some((c) => c.hasType(CardType.Tuner)) &&
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 83764718, () => {
      this.ai.selectCard(Trishula, Scrap, Soldier, Librarian, Lonefire, Bulb);
      return true;
    });
    // Revive Dandylion for a Level 7 Synchro and keep its Tokens for Formula.
    this.addExecutor(ExecutorType.Summon, Debris, () =>
      this.bot.hasInGraveyard(Dandy),
    );
    this.addExecutor(ExecutorType.Activate, Debris, () =>
      this.pick(Dandy, Lonefire, Bulb),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Caius,
      () =>
        this.enemy.getFieldCount() > 0 &&
        this.bot
          .getMonsters()
          .some((c) => c.attack === 0 || c.isCode(Tengu, Dandy, Sangan)),
    );
    this.addExecutor(ExecutorType.Activate, Caius, () => this.enemyTarget());
    this.addExecutor(ExecutorType.Summon, Guide);
    this.addExecutor(ExecutorType.Activate, Guide, () =>
      this.pick(Sangan, Guide),
    );
    this.addExecutor(ExecutorType.Activate, Sangan, () =>
      this.pick(Debris, Lonefire, Dandy, 97268402),
    );
    this.addExecutor(ExecutorType.Summon, Lonefire);
    this.addExecutor(ExecutorType.Activate, Lonefire, () => {
      this.ai.selectCard(Dandy, Lonefire);
      this.ai.selectNextCard(
        this.bot.getMonsterCount() > 1 ? Bulb : Dandy,
        Dandy,
        Spore,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Tengu);
    this.addExecutor(ExecutorType.Summon, ThunderKing);
    this.addExecutor(ExecutorType.Activate, ThunderKing, () =>
      this.defaultTrap(),
    );
    this.addExecutor(
      ExecutorType.Summon,
      () =>
        this.dynamicCard.isCode(Bulb, Spore, Debris) &&
        this.bot.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Bulb,
      () => this.bot.getMonsterCount() > 0 && this.bot.deck.length > 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Spore,
      () => this.bot.getMonsterCount() > 0 && this.pick(Lonefire, Dandy, Bulb),
    );
    this.addExecutor(ExecutorType.MonsterSet, () =>
      this.dynamicCard.isCode(Dandy, Sangan, 23205979),
    );
    this.addExecutor(ExecutorType.SpSummon, Soldier);
    this.addExecutor(
      ExecutorType.Activate,
      Soldier,
      () =>
        this.activateDescription === stringId(72989439, 2) ||
        ((this.util.isOneEnemyBetterThanValue(2999, false) ||
          this.botDuel.phase === DuelPhase.Main2) &&
          this.enemyTarget()),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Trishula,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Trishula);
    this.addExecutor(
      ExecutorType.SpSummon,
      Rose,
      () => this.enemy.getFieldCount() > this.bot.getFieldCount(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rose,
      () => this.enemy.getFieldCount() > this.bot.getFieldCount(),
    );
    this.addExecutor(ExecutorType.SpSummon, Formula);
    this.addExecutor(
      ExecutorType.Activate,
      Formula,
      () => this.botDuel.player === 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Librarian);
    this.addExecutor(ExecutorType.SpSummon, 26593852);
    this.addExecutor(ExecutorType.SpSummon, 44508094);
    this.addExecutor(ExecutorType.Activate, 44508094, () =>
      this.defaultStardustDragonEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, Scrap);
    this.addExecutor(ExecutorType.Activate, Scrap, () => {
      const cost = this.bot
        .getMonsters()
        .find((c) => c.isCode(Tengu, Sangan, Dandy) || c.attack === 0);
      const target = this.util.getBestEnemyCard();
      if (target == null || cost == null) {
        return false;
      }
      this.ai.selectCard(cost);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Brionac,
      () => this.bot.hand.length > 0 && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Brionac, () => {
      const target = this.util.getBestEnemyCard();
      if (target == null || this.bot.hand.length === 0) {
        return false;
      }
      this.ai.selectCard(Dandy, Bulb, Spore);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, 69610924);
    this.addExecutor(
      ExecutorType.Activate,
      69610924,
      () => this.botDuel.player === 0,
    );
    this.addExecutor(ExecutorType.SpSummon, 84013237, () =>
      this.util.isOneEnemyBetter(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      84013237,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      67169062,
      () => this.bot.graveyard.filter((c) => c.isMonster()).length >= 5,
    );
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  pick(...ids) {
    this.ai.selectCard(ids);
    return true;
  }

  enemyTarget() {
    const threat = this.util.getBestEnemyCard();
    if (threat == null) {
      return false;
    }
    this.ai.selectCard(threat);
    return true;
  }
}

export default TorontoPlantExecutor;
