// How to play Kalin Kessler - Infernity.
import {
  CardLocation,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const Archfiend = 99177923;
const Necro = 56209279;
const Sage = 46435376;
const Wildcat = 74148483;
const Mirage = 86197239;
const Conjurer = 48144778;
const Patriarch = 54320860;
const Apu = 46263076;
const Glyph = 44710391;
const Launcher = 66957584;
const Barrier = 9059700;
const Break = 51717541;
const Doom = 38904695;
const Dragon = 72896720;
const Eyes = 95453143;
const Ogre = 81020646;

export class KalinInfernityExecutor extends DefaultExecutor {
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
      this.ai.selectCard(Conjurer, Archfiend, Patriarch, Necro, Apu, Sage);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Glyph,
      () => !this.bot.hasInSpellZone(Glyph),
    );
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      this.ai.selectCard(
        this.bot.hasInGraveyard(Archfiend) ? Conjurer : Archfiend,
        Archfiend,
        Necro,
        Sage,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Launcher, () => this.useLauncher());
    this.addExecutor(ExecutorType.SpSummon, Wildcat, () => {
      this.ai.selectCard(Archfiend, Conjurer, Patriarch, Necro, Mirage, Sage);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Patriarch);
    this.addExecutor(ExecutorType.Activate, 83764718, () => {
      if (
        this.bot.hasInSpellZone(Glyph) &&
        this.bot.hasInGraveyard(Apu) &&
        !this.bot.hasInMonstersZone(Apu)
      ) {
        this.ai.selectCard(Apu);
      } else {
        this.ai.selectCard(
          Archfiend,
          Necro,
          Doom,
          Dragon,
          Eyes,
          Ogre,
          Sage,
          Wildcat,
        );
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Archfiend, () => this.search());
    this.addExecutor(ExecutorType.Activate, Necro, () => {
      this.ai.selectCard(Archfiend, Sage, Wildcat, Conjurer, Patriarch);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Conjurer);
    this.addExecutor(ExecutorType.Activate, Mirage, () => {
      // Avoid two copies targeting each other indefinitely.
      if (
        this.bot.graveyard.filter((c) =>
          c.isCode(Archfiend, Necro, Sage, Wildcat, Conjurer, Patriarch),
        ).length < 2
      ) {
        return false;
      }
      this.ai.selectCard(Archfiend, Necro, Sage, Wildcat, Patriarch, Conjurer);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Barrier,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ogre,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, Break, () => this.breakThreat());
    this.addExecutor(ExecutorType.Activate, Doom, () => this.doomTarget());
    this.addExecutor(ExecutorType.Activate, Dragon, () => this.doomTarget());
    this.addExecutor(ExecutorType.Activate, Eyes, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Apu);
        return true;
      }
      if (
        this.bot.hand.length > 0 ||
        !this.bot.hasInGraveyard(Necro) ||
        !this.bot.hasInGraveyard(Archfiend)
      ) {
        return false;
      }
      this.ai.selectCard(Necro);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Doom,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Ogre,
      () => this.botDuel.turn === 1 && !this.bot.hasInMonstersZone(Ogre),
    );
    this.addExecutor(ExecutorType.SpSummon, Dragon, () =>
      this.enemy.getMonsters().some((c) => c.attack >= 3000),
    );
    this.addExecutor(ExecutorType.SpSummon, Eyes);
    this.addExecutor(ExecutorType.SpSummon, Doom);
    this.addExecutor(ExecutorType.SpSummon, Dragon);
    this.addExecutor(
      ExecutorType.Summon,
      Apu,
      () => this.bot.hasInSpellZone(Glyph) && this.bot.getMonsterCount() >= 2,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Mirage,
      () =>
        this.bot.graveyard.filter((c) =>
          c.isCode(Archfiend, Necro, Sage, Wildcat, Conjurer, Patriarch),
        ).length >= 2,
    );
    this.addExecutor(ExecutorType.Summon, Necro, () =>
      this.bot.hasInGraveyard(Archfiend),
    );
    this.addExecutor(ExecutorType.Summon, Sage);
    this.addExecutor(ExecutorType.Summon, Archfiend);
    this.addExecutor(ExecutorType.Summon, Wildcat);
    this.addExecutor(ExecutorType.Summon, Patriarch);
    this.addExecutor(ExecutorType.Summon, Necro);
    this.addExecutor(ExecutorType.Summon, Conjurer);
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.bot.getSpellCountWithoutField() < 5 &&
        this.dynamicCard.isCode(Barrier, Break, 83764718, Glyph),
    );
    // Set interaction before using Sage to clear the residual hand.
    this.addExecutor(ExecutorType.Activate, Sage, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Conjurer, Archfiend, Patriarch, Necro);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  search() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    if (this.bot.getSpellCountWithoutField() >= 5) {
      return false;
    }
    const canExtend =
      this.bot.getMonsterCount() < 4 &&
      this.bot.graveyard.some((c) => c.isCode(Necro, Sage, Archfiend));
    this.ai.selectCard(
      canExtend ? Launcher : Barrier,
      Barrier,
      Break,
      Launcher,
    );
    return true;
  }

  useLauncher() {
    if (this.activateDescription === stringId(Launcher, 0)) {
      this.ai.selectCard(Archfiend, Conjurer, Patriarch, Wildcat, Necro, Sage);
    }
    if (this.activateDescription === stringId(Launcher, 1)) {
      this.ai.selectCard(Archfiend, Necro, Sage, Wildcat, Patriarch, Conjurer);
    }
    return true;
  }

  doomTarget() {
    const target = orderBy(
      this.enemy
        .getMonsters()
        .filter((c) => this.dynamicCard.id === Dragon || c.isFaceup()),
      down((c) => c.attack),
    )[0];
    if (target == null || this.dynamicCard.isDisabled()) {
      return false;
    }
    if (
      this.dynamicCard.id === Dragon &&
      target.isAttack() &&
      target.attack < 1900 &&
      this.botDuel.player === 0 &&
      this.botDuel.phase === DuelPhase.Main1
    ) {
      return false;
    }
    this.ai.selectCard(target);
    this.ai.selectYesNo(true);
    return true;
  }

  breakThreat() {
    const threat =
      orderBy(
        this.enemy.getMonsters(),
        down((c) => c.attack),
      )[0] ?? this.enemy.getSpells().find((c) => c.isFaceup());
    if (threat == null) {
      return false;
    }
    this.ai.selectCard(
      Break,
      Launcher,
      Barrier,
      Patriarch,
      Wildcat,
      Sage,
      Conjurer,
    );
    this.ai.selectNextCard(threat);
    return true;
  }
}

export default KalinInfernityExecutor;
