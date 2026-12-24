// How to play Wind-Up - Toronto.
import {
  CardLocation,
  CardPosition,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
const Shark = 25484449;
const Rabbit = 42874792;
const Magician = 59297550;
const Rat = 57962537;
const Factory = 95714077;
const Guide = 10802915;
const Sangan = 26202165;
const Carrier = 81122844;
const Shock = 54719828;
const ThunderKing = 71564252;
const Zenmaines = 78156759;

export class TorontoWindUpExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 23434538, () =>
      this.defaultMaxxC(),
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
    this.addExecutor(
      ExecutorType.Activate,
      44095762,
      () => this.botDuel.player === 1 && this.defaultUniqueTrap(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      70342110,
      () => this.botDuel.player === 1 && this.defaultUniqueTrap(),
    );
    this.addExecutor(ExecutorType.Activate, 29401950, () =>
      this.defaultUniqueTrap(),
    );
    this.addExecutor(ExecutorType.Activate, 53582587, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(ExecutorType.Activate, 84749824, () =>
      this.defaultSolemnWarning(),
    );
    this.addExecutor(ExecutorType.Activate, 41420027, () =>
      this.defaultSolemnJudgment(),
    );
    this.addExecutor(ExecutorType.Activate, Factory, () => {
      if (
        this.dynamicCard.location === CardLocation.Hand ||
        !this.dynamicCard.isFaceup()
      ) {
        return true;
      }
      this.ai.selectCard(
        !this.bot.hasInHand(Shark) ? Shark : Magician,
        Rat,
        Rabbit,
      );
      return true;
    });
    // Magician chains to Shark from hand. Preserve three Level 4s when
    // possible. With Rabbit on board, lower Shark to enable Zenmaity.
    this.addExecutor(ExecutorType.Summon, Magician, () =>
      this.bot.hasInHand(Shark),
    );
    this.addExecutor(ExecutorType.Activate, Shark, () => this.adjustShark());
    this.addExecutor(ExecutorType.Activate, Magician, () => {
      this.ai.selectCard(
        this.bot.getMonsters().filter((c) => c.isCode(Magician)).length === 1
          ? Magician
          : Rabbit,
        Shark,
        Rabbit,
        Rat,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Rabbit, () => this.dodge());
    this.addExecutor(ExecutorType.Summon, Rat, () =>
      this.bot.graveyard.some((c) => c.isCode(Magician, Shark, Rabbit)),
    );
    this.addExecutor(ExecutorType.Activate, Rat, () => {
      this.ai.selectCard(
        this.bot.hasInHand(Shark) ? Magician : Rabbit,
        Shark,
        Magician,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Guide);
    this.addExecutor(ExecutorType.Activate, Guide, () => {
      this.ai.selectCard(Sangan, Guide);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Rabbit);
    this.addExecutor(ExecutorType.Summon, ThunderKing);
    this.addExecutor(ExecutorType.Activate, ThunderKing, () =>
      this.defaultTrap(),
    );
    this.addExecutor(ExecutorType.Summon, Rat, () => this.bot.hasInHand(Shark));
    this.addExecutor(ExecutorType.Summon, Shark);
    this.addExecutor(ExecutorType.MonsterSet, () =>
      this.dynamicCard.isCode(91133740, Sangan),
    );
    this.addExecutor(ExecutorType.Activate, 91133740, () => {
      const monster = this.util.getBestEnemyMonster(true);
      if (monster == null) {
        return false;
      }
      this.ai.selectCard(monster);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Sangan, () => {
      this.ai.selectCard(Guide, Rat, Magician, Rabbit);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 83764718, () => {
      this.ai.selectCard(Rat, Magician, Carrier, Shock);
      this.ai.selectPosition(CardPosition.FaceUpAttack);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Shock);
    this.addExecutor(
      ExecutorType.Activate,
      Shock,
      () => this.botDuel.turn === 1 || this.botDuel.phase === DuelPhase.Main2,
    );
    this.addExecutor(ExecutorType.SpSummon, Carrier);
    this.addExecutor(ExecutorType.Activate, Carrier, () => {
      if (this.activateDescription === stringId(Carrier, 1)) {
        return true;
      }
      this.ai.selectCard(Rabbit, Shark, Magician, Rat, Sangan);
      this.ai.selectNextCard(
        this.bot.hasInHand(Shark) ? Magician : Rat,
        Rabbit,
        Shark,
      );
      this.ai.selectPosition(CardPosition.FaceUpAttack);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      94119480,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 94119480, () => {
      const target = this.util.getBestEnemyCard(true);
      if (target == null) {
        return false;
      }
      this.ai.selectCard(Shark);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, 31386180);
    this.addExecutor(ExecutorType.Activate, 31386180);
    this.addExecutor(ExecutorType.SpSummon, 25341652, () =>
      this.util.isOneEnemyBetter(),
    );
    this.addExecutor(ExecutorType.Activate, 25341652, () =>
      this.enemy.getMonsters().some((c) => c.isAttack()),
    );
    this.addExecutor(ExecutorType.SpSummon, 28150174, () =>
      this.enemy.getMonsters().some((c) => !c.isAttack()),
    );
    this.addExecutor(ExecutorType.Activate, 28150174, () =>
      this.enemy.getMonsters().some((c) => !c.isAttack()),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      69610924,
      () => this.botDuel.turn > 1,
    );
    this.addExecutor(ExecutorType.Activate, 69610924);
    this.addExecutor(ExecutorType.SpSummon, Zenmaines);
    this.addExecutor(ExecutorType.Activate, Zenmaines);
    this.addExecutor(ExecutorType.Activate, 67169062);
    this.addExecutor(ExecutorType.Activate, 98645731, () => {
      this.ai.selectCard(Guide, Factory, Rabbit, ThunderKing, 84749824);
      return true;
    });
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  adjustShark() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    const others = this.bot
      .getMonsters()
      .filter((c) => c !== this.dynamicCard && c.isFaceup());
    if (others.filter((c) => c.level === 4).length >= 2) {
      return false;
    }
    if (others.some((c) => c.level === 3)) {
      this.ai.selectOption(1);
      return true;
    }
    if (!others.some((c) => c.level === 5 || c.isCode(Shark))) {
      return false;
    }
    this.ai.selectOption(0);
    return true;
  }

  dodge() {
    const save = this.bot
      .getMonsters()
      .find(
        (c) =>
          c.isCode(Magician, Shark, Rabbit, Rat) && this.util.isChainTarget(c),
      );
    if (
      save == null &&
      !(
        this.botDuel.player === 1 &&
        this.bot.hasInSpellZone(Factory) &&
        this.botDuel.phase === DuelPhase.End
      )
    ) {
      return false;
    }
    this.ai.selectCard(save ?? this.dynamicCard);
    return true;
  }
}

export default TorontoWindUpExecutor;
