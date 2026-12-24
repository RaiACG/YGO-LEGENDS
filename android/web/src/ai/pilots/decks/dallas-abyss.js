// How to play Burning Abyss - Dallas.
import { CardLocation, DuelPhase, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
const Graff = 20758643;
const Scarm = 84764038;
const Cir = 57143342;
const Dante = 83531441;
const Guide = 10802915;
const Raiza = 73125233;
const Pleiades = 73964868;
const Astral = 45950291;

export class DallasAbyssExecutor extends DefaultExecutor {
  graffUsed = false;
  cirUsed = false;
  scarmUsed = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 70368879);
    this.addExecutor(ExecutorType.Activate, 12580477, () =>
      this.defaultRaigeki(),
    );
    this.addExecutor(ExecutorType.Activate, 5318639, () =>
      this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(ExecutorType.Activate, 84749824, () =>
      this.defaultSolemnWarning(),
    );
    this.addExecutor(ExecutorType.Activate, 78474168, () =>
      this.defaultBreakthroughSkill(),
    );
    this.addExecutor(ExecutorType.Activate, 94192409, () =>
      this.defaultCompulsoryEvacuationDevice(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      34507039,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      5851097,
      () =>
        this.botDuel.player === 1 &&
        this.bot.getMonsterCount() > 0 &&
        (this.botDuel.lastChainPlayer === 1 ||
          this.enemy.getMonsterCount() > 0),
    );
    this.addExecutor(ExecutorType.Activate, 71587526, () => this.disrupt(true));
    this.addExecutor(ExecutorType.Activate, 63356631, () =>
      this.disrupt(false),
    );
    // Detach a live Graff for another body, then use Cir to recycle Dante.
    this.addExecutor(ExecutorType.Activate, Dante, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return this.pick(Cir, Graff, Scarm);
      }
      if (this.bot.deck.length < 5) {
        return false;
      }
      this.ai.selectNumber(this.bot.deck.length > 8 ? 3 : 1);
      return this.pick(this.discardOrder());
    });
    this.addExecutor(ExecutorType.Activate, Guide, () =>
      this.pick(Graff, Scarm, Cir),
    );
    this.addExecutor(ExecutorType.Activate, Graff, () => this.useFiend(Graff));
    this.addExecutor(ExecutorType.Activate, Cir, () => this.useFiend(Cir));
    this.addExecutor(ExecutorType.Activate, Scarm, () => this.useFiend(Scarm));
    this.addExecutor(ExecutorType.Activate, 81439173, () =>
      this.pick(this.discardOrder()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      1475311,
      () =>
        this.bot.hand.filter((c) => c.isCode(Graff, Scarm, Cir, Guide)).length >
          1 && this.pick(Scarm, Cir, Graff),
    );
    this.addExecutor(ExecutorType.Summon, Guide);
    this.addExecutor(ExecutorType.Summon, Raiza, () => {
      if (this.enemy.getFieldCount() === 0) {
        return false;
      }
      const cost = this.bot
        .getMonsters()
        .find((c) => c.isCode(Scarm, Graff, Cir, 41386308));
      if (cost == null) {
        return false;
      }
      this.ai.selectCard(cost);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Raiza, () => this.bounce());
    this.addExecutor(
      ExecutorType.Summon,
      () => this.dynamicCard.isCode(Graff, Scarm, Cir) && this.cleanBoard(),
    );
    this.addExecutor(ExecutorType.SpSummon, Dante);
    this.addExecutor(ExecutorType.Activate, Astral, () => {
      if (
        this.dynamicCard.location !== CardLocation.Hand &&
        this.dynamicCard.location !== CardLocation.SpellZone
      ) {
        return false;
      }
      if (!this.bot.hasInMonstersZone(Dante)) {
        return false;
      }
      this.ai.selectCard(Dante);
      this.ai.selectNextCard(Pleiades);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Pleiades, () => {
      const threat = this.util.getBestEnemyCard();
      if (
        threat == null ||
        (this.botDuel.player === 1 &&
          this.botDuel.lastChainPlayer !== 1 &&
          this.enemy.getMonsterCount() === 0)
      ) {
        return false;
      }
      this.ai.selectCard(Dante, Graff, Scarm);
      this.ai.selectNextCard(threat);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      72167543,
      () =>
        this.botDuel.phase === DuelPhase.Main2 && !this.bot.hasInHand(Astral),
    );
    this.addExecutor(
      ExecutorType.Summon,
      41386308,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, 41386308, () =>
      this.pick(Scarm, Graff, Cir),
    );
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  onNewTurn() {
    super.onNewTurn();
    this.graffUsed = this.cirUsed = this.scarmUsed = false;
  }

  cleanBoard() {
    return this.bot
      .getMonsters()
      .every((c) => c.isCode(Graff, Cir, Scarm, Dante));
  }

  discardOrder() {
    return [
      !this.graffUsed ? Graff : 0,
      !this.cirUsed && this.bot.hasInGraveyard(Dante) ? Cir : 0,
      !this.scarmUsed ? Scarm : 0,
      Graff,
      Scarm,
      Cir,
    ];
  }

  pick(...ids) {
    this.ai.selectCard(ids);
    return true;
  }

  useFiend(id) {
    if (this.dynamicCard.location === CardLocation.Hand) {
      if (
        !this.cleanBoard() ||
        (this.bot.getMonsterCount() === 0 && this.bot.hasInHand(Guide))
      ) {
        return false;
      }
      if (id === Graff && this.bot.hand.some((c) => c.isCode(Cir, Scarm))) {
        return false;
      }
    }
    if (id === Graff) {
      this.graffUsed = true;
    }
    if (id === Cir) {
      this.cirUsed = true;
    }
    if (id === Scarm) {
      this.scarmUsed = true;
    }
    if (this.dynamicCard.location !== CardLocation.Grave) {
      return true;
    }
    if (id === Graff) {
      return this.cleanBoard() && this.pick(Cir, Scarm);
    }
    if (id === Cir) {
      return this.pick(Dante, Graff, Scarm);
    }
    return this.pick(Guide, Graff, Cir);
  }

  bounce() {
    const target = this.util.getBestEnemyCard();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  disrupt(monsterOnly) {
    if (this.bot.hand.length === 0 || !this.defaultUniqueTrap()) {
      return false;
    }
    const target = monsterOnly
      ? this.util.getBestEnemyMonster(true)
      : this.util.getBestEnemyCard();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(this.discardOrder());
    this.ai.selectNextCard(target);
    return true;
  }
}

export default DallasAbyssExecutor;
