// How to play Antinomy - T.G. Halberd Cannon.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const Rocket = 77392987;
const Screw = 11234702;
const Tank = 74627016;
const Raptor = 48633301;
const Gear = 94350039;
const Fish = 30348744;
const Limiter = 28189908;
const Clear = 54573517;
const Close = 2339825;
const Over = 68989420;
const Guardian = 99937842;
const Recipro = 62560742;
const Cannon = 97836203;
const Blade = 51447164;

export class AntinomyHalberdExecutor extends DefaultExecutor {
  usedOver = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(ExecutorType.Activate, 79571449, () => {
      if (this.bot.deck.length <= 3) {
        return false;
      }
      this.ai.selectCard(Tank, Screw, Fish, Raptor, Clear, Close);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      18144506,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      12580477,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 85106525, () => {
      this.ai.selectCard(Rocket);
      return !this.bot.hasInHand(Rocket) && !this.has(Rocket);
    });
    this.addExecutor(ExecutorType.Activate, Limiter, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Gear, Rocket, Screw);
        this.ai.selectOption(0);
      } else {
        this.ai.selectCard(Screw, Tank, Fish, Raptor, Clear);
        this.ai.selectNextCard(
          Gear,
          this.bot.hasInHand(Rocket) ? Raptor : Rocket,
          Tank,
          Screw,
        );
      }
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Clear,
      () =>
        this.dynamicCard.location === CardLocation.Hand &&
        !this.bot.hasInSpellZone(Clear),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Close,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, Cannon, () => {
      if (this.activateDescription === stringId(Cannon, 1)) {
        this.ai.selectCard(Blade);
        return true;
      }
      if (this.activateDescription === stringId(Cannon, 2)) {
        return this.botDuel.lastChainPlayer === 1;
      }
      return this.botDuel.player === 1;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Blade,
      () =>
        this.dynamicCard.location === CardLocation.Removed ||
        (this.activateDescription === stringId(Blade, 0) &&
          this.botDuel.lastChainPlayer === 1),
    );
    this.addExecutor(ExecutorType.SpSummon, Cannon);
    this.addExecutor(ExecutorType.Activate, Rocket, () => {
      if (this.dynamicCard.isDisabled()) {
        return false;
      }
      if (this.activateDescription === stringId(Rocket, 1)) {
        this.ai.selectCard(
          this.has(Guardian) ? Gear : Screw,
          Screw,
          Gear,
          Tank,
        );
        return true;
      }
      this.ai.selectCard(Rocket);
      this.ai.selectNextCard(Screw, Tank);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Screw, () => {
      if (
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        this.dynamicCard.isDisabled()
      ) {
        return false;
      }
      this.ai.selectCard(Rocket, Raptor, Fish, Tank);
      return true;
    });
    // Rocket -> Screw -> Over Dragonar. Revive both materials for a Level 5 Synchro Tuner.
    this.addExecutor(
      ExecutorType.SpSummon,
      Over,
      () => !this.usedOver && !this.has(Over),
    );
    this.addExecutor(ExecutorType.Activate, Over, () => {
      if (this.dynamicCard.location === CardLocation.MonsterZone) {
        this.usedOver = true;
        this.ai.selectCard(Screw, Rocket, Gear, Raptor, Tank, Fish);
      }
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Guardian,
      () => !this.has(Guardian),
    );
    this.addExecutor(ExecutorType.Activate, Guardian, () =>
      this.guardianEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, Recipro, () => !this.has(Recipro));
    this.addExecutor(ExecutorType.Activate, Recipro, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return true;
      }
      if (
        !this.has(Blade) ||
        !this.bot.hasInGraveyard(Guardian) ||
        !this.bot.hasInGraveyard(Over)
      ) {
        return false;
      }
      this.ai.selectCard(Blade);
      this.ai.selectYesNo(true);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Rocket);
    this.addExecutor(ExecutorType.Activate, 2295440, () => {
      this.ai.selectCard(Tank, Fish, Raptor, Screw);
      this.ai.selectNextCard(this.has(Guardian) ? Gear : Rocket, Tank, Raptor);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Screw, () => !this.has(Screw));
    this.addExecutor(ExecutorType.SpSummon, Gear);
    this.addExecutor(ExecutorType.Activate, Gear, () => {
      this.ai.selectCard(Rocket, Raptor, Fish, Tank, Screw);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Raptor);
    this.addExecutor(ExecutorType.Activate, Raptor, () => {
      this.ai.selectCard(Rocket, Screw, Gear);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Tank);
    this.addExecutor(ExecutorType.Activate, Tank);
    this.addExecutor(ExecutorType.Activate, Fish, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return true;
      }
      const enemy = orderBy(
        this.enemy.getMonsters(),
        down((c) => c.attack),
      )[0];
      if (enemy == null) {
        return false;
      }
      this.ai.selectCard(enemy);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Raptor);
    this.addExecutor(ExecutorType.Summon, Fish);
    this.addExecutor(ExecutorType.Activate, 83764718, () => {
      this.ai.selectCard(
        Cannon,
        Guardian,
        Over,
        this.has(Guardian) ? Gear : Screw,
        Rocket,
        Tank,
      );
      return true;
    });
    this.addExecutor(ExecutorType.SpellSet, Close);
    this.addExecutor(
      ExecutorType.Activate,
      59750328,
      () => this.bot.hand.length <= 4 && this.bot.deck.length > 5,
    );
    // If the extra Level 2 cannot be made, finish with the two Level 5s.
    this.addExecutor(ExecutorType.SpSummon, Blade);
    this.addExecutor(ExecutorType.SpSummon, 95973569);
    this.addExecutor(ExecutorType.SpSummon, 90953320);
    this.addExecutor(ExecutorType.SpSummon, 24943456);
    this.addExecutor(
      ExecutorType.SpSummon,
      98558751,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 98558751, () => {
      const target = this.enemy.getSpells()[0];
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  has(id) {
    return this.bot.hasInMonstersZone(id);
  }

  guardianEffect() {
    if (this.activateDescription === stringId(Guardian, 2)) {
      if (!this.has(Over)) {
        return false;
      }
      this.ai.selectCard(Cannon, Blade);
      return true;
    }
    const tuner = this.has(Gear) || this.has(Tank) || this.bot.hasInHand(Gear);
    this.ai.selectCard(
      tuner ? Rocket : Tank,
      Rocket,
      Raptor,
      Tank,
      Gear,
      Screw,
    );
    return true;
  }

  onNewTurn() {
    super.onNewTurn();
    this.usedOver = false;
  }
}

export default AntinomyHalberdExecutor;
