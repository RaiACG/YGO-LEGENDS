// How to play Hand Artifact Traptrix - Croatia.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { orderBy, up } from "../lists.js";
const Fire = 68535320;
const Ice = 95929069;
const Moralltach = 85103922;
const Beagalltach = 12697630;
const Sanctum = 12444060;
const Ignition = 29223325;
const Myrmeleo = 91812341;
const Dionaea = 45803070;
const ThunderKing = 71564252;
const Bottomless = 29401950;
const Nightmare = 29616929;
const Pleiades = 73964868;
const Cardcar = 45812361;
const Exciton = 46772449;

export class CroatiaHatExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 70368879);
    this.addExecutor(
      ExecutorType.Activate,
      34507039,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, 84749824, () =>
      this.defaultSolemnWarning(),
    );
    this.addExecutor(ExecutorType.Activate, 53582587, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(ExecutorType.Activate, 78474168, () =>
      this.defaultBreakthroughSkill(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      70342110,
      () => this.botDuel.player === 1 && this.defaultUniqueTrap(),
    );
    this.addExecutor(ExecutorType.Activate, Bottomless, () =>
      this.defaultUniqueTrap(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Nightmare,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, Ignition, () =>
      this.breakArtifact(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      5318639,
      () => this.breakArtifact() || this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(ExecutorType.Activate, Sanctum, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return this.chooseEnemy();
      }
      if (
        this.botDuel.player !== 1 ||
        (this.enemy.getMonsterCount() === 0 &&
          !this.util.isChainTarget(this.dynamicCard))
      ) {
        return false;
      }
      this.ai.selectCard(
        this.bot.hasInSpellZone(Moralltach) ? Beagalltach : Moralltach,
        Moralltach,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Moralltach,
      () =>
        this.dynamicCard.location === CardLocation.Grave || this.chooseEnemy(),
    );
    this.addExecutor(ExecutorType.Activate, Beagalltach, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return true;
      }
      if (!this.bot.hasInSpellZone(Moralltach)) {
        return false;
      }
      this.ai.selectCard(Moralltach);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 97077563, () => {
      if (this.botDuel.player !== 1 || this.enemy.getFieldCount() === 0) {
        return false;
      }
      this.ai.selectCard(
        this.enemy.getMonsterCount() > 0 ? Moralltach : Myrmeleo,
        Myrmeleo,
        Moralltach,
        Fire,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Dionaea, () =>
      this.bot.hasInGraveyard(Myrmeleo),
    );
    this.addExecutor(ExecutorType.Activate, Dionaea, () => {
      this.ai.selectCard(Myrmeleo, Bottomless, Nightmare);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Myrmeleo);
    this.addExecutor(ExecutorType.Activate, Myrmeleo, () => {
      if (this.activateDescription === stringId(Myrmeleo, 1)) {
        return this.selectBackrow();
      }
      this.ai.selectCard(
        this.bot.hasInHand(Bottomless) || this.bot.hasInSpellZone(Bottomless)
          ? Nightmare
          : Bottomless,
        Nightmare,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Summon,
      Fire,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Ice,
      () => this.enemy.getSpells().length > 0,
    );
    this.addExecutor(ExecutorType.Activate, Fire, () => {
      const monster = this.util.getBestEnemyMonster();
      if (monster == null) {
        return false;
      }
      this.ai.selectCard(monster);
      this.ai.selectYesNo(true);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Ice, () => this.selectBackrow());
    this.addExecutor(ExecutorType.SpSummon, Pleiades);
    this.addExecutor(ExecutorType.Activate, Pleiades, () => {
      const target = this.util.getBestEnemyCard();
      if (
        target == null ||
        (this.botDuel.player === 1 &&
          this.botDuel.lastChainPlayer !== 1 &&
          this.enemy.getMonsterCount() === 0)
      ) {
        return false;
      }
      this.ai.selectCard(Moralltach, Beagalltach);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Exciton, () =>
      this.defaultEvilswarmExcitonKnightSummon(),
    );
    this.addExecutor(ExecutorType.Activate, Exciton, () =>
      this.defaultEvilswarmExcitonKnightEffect(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      48739166,
      () =>
        this.util.isOneEnemyBetter() &&
        this.enemy.getMonsters().some((c) => c.isAttack()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      48739166,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      21044178,
      () =>
        !this.bot.hasInMonstersZone(Fire) && !this.bot.hasInMonstersZone(Ice),
    );
    this.addExecutor(
      ExecutorType.Activate,
      21044178,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(ExecutorType.Activate, 98645731, () => {
      this.ai.selectCard(
        Myrmeleo,
        Sanctum,
        Fire,
        Ignition,
        ThunderKing,
        Bottomless,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      98672567,
      () =>
        this.botDuel.turn === 1 ||
        this.enemy.getMonsterCount() > this.bot.getMonsterCount(),
    );
    this.addExecutor(ExecutorType.Summon, ThunderKing);
    this.addExecutor(ExecutorType.Activate, ThunderKing, () =>
      this.defaultTrap(),
    );
    this.addExecutor(ExecutorType.MonsterSet, () =>
      this.dynamicCard.isCode(Fire, Ice),
    );
    this.addExecutor(ExecutorType.Summon, Dionaea);
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(
          Sanctum,
          Ignition,
          Moralltach,
          Bottomless,
          Nightmare,
        ) && this.bot.getSpellCountWithoutField() < 5,
    );
    this.addExecutor(ExecutorType.SpellSet, () => this.defaultSpellSet());
    this.addExecutor(
      ExecutorType.Summon,
      Cardcar,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Cardcar,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  chooseEnemy() {
    const target = this.util.getBestEnemyCard(true);
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  selectBackrow() {
    const target = this.util.getBestEnemySpell();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    this.ai.selectYesNo(true);
    return true;
  }

  breakArtifact() {
    let target =
      this.botDuel.player === 1 && this.enemy.getMonsterCount() > 0
        ? this.bot
            .getSpells()
            .find((c) => c.isCode(Moralltach) && !c.isFaceup())
        : null;
    if (target == null && this.dynamicCard.isCode(Ignition)) {
      target = this.util.getBestEnemySpell();
    }
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    if (this.dynamicCard.isCode(Ignition)) {
      this.ai.selectNextCard(Moralltach, Beagalltach);
    }
    return true;
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(Fire, 1) ||
      desc === stringId(Ice, 1) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectAttackTarget(attacker, defenders) {
    const safe = super.onSelectAttackTarget(attacker, defenders);
    if (
      safe != null ||
      !attacker.isCode(Fire, Ice) ||
      (attacker.isCode(Ice) && !this.enemy.getSpells().length > 0)
    ) {
      return safe;
    }
    // Only accept a losing battle if it unlocks removal, and preserve an LP buffer.
    const trade = orderBy(
      defenders.filter(
        (c) =>
          c.isFaceup() &&
          c.isAttack() &&
          c.attack > attacker.attack &&
          c.attack - attacker.attack + 800 < this.bot.lifePoints,
      ),
      up((c) => c.attack),
    )[0];
    return trade == null ? null : this.ai.attack(attacker, trade);
  }
}

export default CroatiaHatExecutor;
