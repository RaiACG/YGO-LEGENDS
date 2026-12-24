// How to play Dogmatika Eldlich - VFD.
import { CardLocation, CardPosition, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const Lord = 95440946;
const Land = 31434645;
const Scarlet = 20612097;
const Conquistador = 20590515;
const Huaquero = 93191801;
const Prison = 20899496;
const Nadir = 1984618;
const Ecclesia = 60303688;
const Maximus = 95679145;
const Fleur = 69680031;
const Albaz = 68468459;
const Punishment = 82956214;
const Encounter = 29354228;
const Titaniklad = 41373230;
const Ntss = 80532587;
const Brigrand = 34848821;
const Gustav = 56910167;
const Liebe = 26096328;
const Alpha = 73304257;

export class VfdDogmatikaEldlichExecutor extends DefaultExecutor {
  searchedLand = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 38814750, () =>
      this.opponentMonster(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      14558127,
      () =>
        this.botDuel.lastChainPlayer === 1 &&
        this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(ExecutorType.Activate, 10045474, () =>
      this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(ExecutorType.Activate, Fleur, () => this.fleurdelis());
    this.addExecutor(ExecutorType.Activate, Punishment, () => this.punish());
    this.addExecutor(ExecutorType.Activate, Prison, () => this.iceDragon());
    this.addExecutor(ExecutorType.Activate, Scarlet, () => this.sanguine());
    this.addExecutor(ExecutorType.Activate, Conquistador, () =>
      this.goldenTrap(),
    );
    this.addExecutor(ExecutorType.Activate, Huaquero, () => this.goldenTrap());
    this.addExecutor(ExecutorType.Activate, Encounter, () => {
      this.ai.selectCard(Ecclesia, Fleur, Albaz, Maximus);
      this.ai.selectYesNo(true);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, 36956512, () =>
      this.defaultKaijuSpsummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, 63941210, () =>
      this.defaultKaijuSpsummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, Alpha);
    this.addExecutor(ExecutorType.Activate, Alpha, () => {
      const target = orderBy(
        this.enemy
          .getMonsters()
          .filter((m) => m.isFaceup() && m.attack >= 2700),
        down((m) => m.attack),
      )[0];
      if (target == null) {
        return false;
      }
      this.ai.selectCard(Alpha);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Land, () => this.cursedLand());
    this.addExecutor(ExecutorType.Activate, Lord, () => this.goldenLord());
    this.addExecutor(
      ExecutorType.Summon,
      Albaz,
      () =>
        this.bot.hand.length > 1 &&
        this.enemy.getMonsters().some((c) => c.isFaceup() && c.attack >= 2500),
    );
    this.addExecutor(ExecutorType.Activate, Albaz, () => {
      if (this.enemy.getMonsterCount() === 0) {
        return false;
      }
      this.ai.selectCard(Conquistador, Huaquero, Lord, Scarlet);
      this.ai.selectNextCard(Titaniklad, Brigrand);
      return true;
    });
    // Take the train finish before committing to a Dogmatika Extra Deck lock.
    this.addExecutor(
      ExecutorType.SpSummon,
      Gustav,
      () =>
        this.enemy.lifePoints <= 2000 ||
        this.enemy.getMonsters().some((m) => m.isFaceup() && m.attack >= 3500),
    );
    this.addExecutor(ExecutorType.Activate, Gustav);
    this.addExecutor(ExecutorType.SpSummon, Liebe, () =>
      this.bot.hasInMonstersZone(Gustav),
    );
    this.addExecutor(ExecutorType.Activate, Liebe);
    this.addExecutor(ExecutorType.Activate, Nadir, () => {
      this.ai.selectCard(
        this.enemy.getFieldCount() > 0 ? Ntss : Titaniklad,
        Titaniklad,
        Brigrand,
      );
      this.ai.selectNextCard(
        this.bot.hasInHand(Ecclesia) ? Maximus : Ecclesia,
        Fleur,
        Maximus,
      );
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Ecclesia);
    this.addExecutor(ExecutorType.Summon, Ecclesia);
    this.addExecutor(ExecutorType.Activate, Ecclesia, () => {
      this.ai.selectCard(
        this.bot.hasInHandOrInSpellZone(Punishment) ? Fleur : Punishment,
        Maximus,
        Fleur,
      );
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Maximus, () => {
      if (
        !this.bot.graveyard.some((c) =>
          c.isCode(Ntss, Brigrand, 60303245, 2220237),
        )
      ) {
        return false;
      }
      this.ai.selectCard(Ntss, 60303245, 2220237, Brigrand);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Maximus, () => {
      this.ai.selectCard(
        Titaniklad,
        this.enemy.getFieldCount() > 0 ? Ntss : Brigrand,
        98506199,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Titaniklad, () => {
      this.ai.selectCard(
        this.bot.hasInMonstersZone(Ecclesia) ? Fleur : Ecclesia,
        Fleur,
        Maximus,
      );
      this.ai.selectYesNo(true);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Brigrand,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Activate, Ntss, () => {
      const target = this.util.getBestEnemyCard(true);
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    });
    this.addExecutor(ExecutorType.SpellSet, () => this.dynamicCard.isTrap());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  onNewTurn() {
    this.searchedLand = false;
    super.onNewTurn();
  }

  opponentMonster() {
    return (
      this.botDuel.lastChainPlayer === 1 &&
      this.botDuel.currentChain.at(-1)?.isMonster() === true
    );
  }

  fleurdelis() {
    if (this.dynamicCard.location === CardLocation.MonsterZone) {
      return true;
    }
    if (
      this.opponentMonster() &&
      this.bot.getMonsters().some((c) => c.isCode(Ecclesia, Maximus))
    ) {
      this.ai.selectYesNo(true);
      this.ai.selectCard(this.botDuel.currentChain.at(-1));
      return true;
    }
    return this.botDuel.player === 0 && this.botDuel.turn > 1;
  }

  punish() {
    const target = orderBy(
      this.enemy.getMonsters().filter((m) => m.isFaceup()),
      down((m) => m.attack),
    )[0];
    if (target == null || this.botDuel.lastChainPlayer === 0) {
      return false;
    }
    this.ai.selectCard(target);
    this.ai.selectNextCard(
      this.enemy.getFieldCount() > 1 ? Ntss : Titaniklad,
      Titaniklad,
      Ntss,
      Gustav,
      Liebe,
    );
    return true;
  }

  iceDragon() {
    const target = orderBy(
      this.enemy.graveyard.filter((c) => c.isMonster()),
      down((c) =>
        this.enemy.getMonsters().some((m) => m.isFaceup() && m.race === c.race),
      ),
      down((c) => c.attack),
    )[0];
    if (target == null || this.botDuel.lastChainPlayer === 0) {
      return false;
    }
    const pair = this.enemy
      .getMonsters()
      .some((m) => m.isFaceup() && m.race === target.race);
    if (!pair && this.enemy.battlingMonster == null) {
      return false;
    }
    this.ai.selectCard(target);
    this.ai.selectYesNo(pair);
    return true;
  }

  cursedLand() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      this.ai.selectCard(Conquistador, Huaquero, Lord);
      return true;
    }
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.bot.hasInSpellZone(Land);
    }
    if (this.searchedLand || this.bot.lifePoints <= 800) {
      return false;
    }
    this.searchedLand = true;
    this.ai.selectCard(
      this.bot.hasInHand(Lord) ||
        this.bot.hasInGraveyard(Lord) ||
        this.bot.hasInMonstersZone(Lord)
        ? Conquistador
        : Lord,
      Huaquero,
      Lord,
    );
    return true;
  }

  goldenLord() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      const target = this.util.getBestEnemyCard(true);
      if (target == null) {
        return false;
      }
      this.ai.selectCard(
        Conquistador,
        Huaquero,
        Scarlet,
        Encounter,
        Prison,
        Punishment,
      );
      this.ai.selectNextCard(target);
      return true;
    }
    if (this.dynamicCard.location !== CardLocation.Grave) {
      return false;
    }
    // Sending used Eldland removes its attack restriction and loads an
    // End Phase trap. Set a spare trap first if no cost is available.
    this.ai.selectCard(Land, Conquistador, Huaquero, Scarlet, Encounter);
    this.ai.selectYesNo(true);
    this.ai.selectNextCard(Lord);
    return true;
  }

  sanguine() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      this.ai.selectCard(
        this.bot.hasInSpellZone(Conquistador) ? Huaquero : Conquistador,
        Huaquero,
      );
      return true;
    }
    if (this.botDuel.player === 0 && this.bot.hasInMonstersZone(Lord)) {
      return false;
    }
    this.ai.selectCard(Lord);
    this.ai.selectPosition(CardPosition.FaceUpAttack);
    return true;
  }

  goldenTrap() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      this.ai.selectCard(Scarlet);
      return true;
    }
    const defending = this.enemy.battlingMonster != null;
    if (!this.bot.hasInMonstersZone(Lord)) {
      return defending || this.util.isChainTarget(this.dynamicCard);
    }
    const remove = this.dynamicCard.id === Conquistador;
    const target = remove
      ? orderBy(
          this.enemy
            .getMonsters()
            .concat(this.enemy.getSpells())
            .filter((c) => c.isFaceup()),
          down((c) => c.attack),
        )[0]
      : orderBy(
          this.enemy.graveyard,
          down((c) => this.botDuel.chainTargets.includes(c)),
          down((c) => c.attack),
        )[0];
    if (target == null && !defending) {
      return false;
    }
    this.ai.selectPosition(
      remove ? CardPosition.FaceUpDefence : CardPosition.FaceUpAttack,
    );
    this.ai.selectYesNo(target != null);
    if (target != null) {
      this.ai.selectCard(target);
    }
    return true;
  }
}

export default VfdDogmatikaEldlichExecutor;
