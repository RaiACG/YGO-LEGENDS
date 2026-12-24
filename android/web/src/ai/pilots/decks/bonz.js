// How to play Bonz - Pumpking and the Haunted.
import {
  CardLocation,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const King = 81684048;
const Pumpking = 29155212;
const Hair = 54077752;
const Army = 18078153;
const Mammoth = 80461466;
const Mezuki = 92826944;
const Gozuki = 52467217;
const Fort = 16734927;
const Field = 80749819;
const Call = 97077563;
const Haunted = 97077563;
const Breath = 75527221;
const Vortex = 42138622;
const Great = 17856505;
const Sheridan = 32302078;

export class BonzExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Vortex,
      () =>
        this.botDuel.lastChainPlayer === 1 && this.enemy.getMonsterCount() >= 2,
    );
    this.addExecutor(ExecutorType.Activate, Haunted);
    this.addExecutor(ExecutorType.Activate, Call, () => this.revive());
    this.addExecutor(ExecutorType.Activate, Army);
    this.addExecutor(ExecutorType.Activate, Pumpking);
    this.addExecutor(ExecutorType.Activate, Mammoth, () => this.remove());
    this.addExecutor(ExecutorType.Activate, Breath, () => {
      if (
        this.dynamicCard.location === CardLocation.Grave ||
        this.threat == null
      ) {
        return false;
      }
      this.ai.selectCard(this.threat);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      79571449,
      () => this.bot.deck.length > 3,
    );
    this.addExecutor(ExecutorType.Activate, Fort, () => {
      if (this.bot.getMonsterCount() === 0) {
        this.ai.selectCard(
          this.bot.hasInHand(King) && this.missingField ? Field : King,
          Hair,
        );
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Hair, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        this.ai.selectCard(this.missingField ? Field : Fort, Call);
      } else if (this.threat != null) {
        this.ai.selectCard(this.threat);
      }
      return true;
    });
    // Leave a printed Call for the King to set and use immediately.
    this.addExecutor(ExecutorType.Activate, King, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        this.ai.selectCard(Call);
        this.ai.selectNextCard(King, Army, Mezuki, Mammoth, Pumpking);
      } else {
        this.ai.selectCard(
          this.enemy.getFieldCount() > 0 ? Mammoth : Pumpking,
          Mammoth,
          Army,
          Hair,
        );
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Field, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return !this.bot.hasInSpellZone(Field);
      }
      if (this.threat == null) {
        return false;
      }
      this.ai.selectCard(this.threat);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 81439173, () => this.bury());
    this.addExecutor(ExecutorType.Summon, Gozuki);
    this.addExecutor(
      ExecutorType.Activate,
      Gozuki,
      () => this.dynamicCard.location !== CardLocation.Grave && this.bury(),
    );
    this.addExecutor(ExecutorType.Activate, Mezuki, () => this.revive());
    this.addExecutor(ExecutorType.Activate, 83764718, () => this.revive());
    this.addExecutor(ExecutorType.Summon, Mezuki);
    this.addExecutor(
      ExecutorType.SpSummon,
      Great,
      () =>
        this.enemy.getFieldCount() > 0 ||
        (!this.bot.hasInMonstersZone(Great) &&
          (this.botDuel.turn === 1 || this.botDuel.phase === DuelPhase.Main2)),
    );
    this.addExecutor(ExecutorType.Activate, Great, () => this.bounce());
    this.addExecutor(
      ExecutorType.SpSummon,
      Sheridan,
      () => this.enemy.getFieldCount() > 0 && this.bot.hasInMonstersZone(Great),
    );
    this.addExecutor(ExecutorType.Activate, Sheridan, () =>
      this.activateDescription === stringId(Sheridan, 0) ? this.remove() : true,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Call,
      () => !this.bot.hasInSpellZone(Call),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Haunted,
      () => !this.bot.hasInSpellZone(Haunted),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Vortex,
      () => this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Breath,
      () => this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get threat() {
    return orderBy(
      this.enemy.getMonsters(),
      down((c) => (c.isFacedown() ? 1200 : c.attack)),
    )[0];
  }

  get missingField() {
    return !this.bot.hasInHand(Field) && !this.bot.hasInSpellZone(Field);
  }

  bury() {
    this.ai.selectCard(
      this.bot.hasInGraveyard(King) ? Mezuki : King,
      Army,
      Mammoth,
    );
    return true;
  }

  revive() {
    this.ai.selectCard(King, Great, Mammoth, Pumpking, Hair, Army, Gozuki);
    return true;
  }

  remove() {
    const target = this.threat ?? this.enemy.getSpells()[0];
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  bounce() {
    if (this.activateDescription === stringId(Great, 1)) {
      this.ai.selectCard(Fort, Call, Breath);
      return true;
    }
    const targets = orderBy(
      this.enemy.getMonsters().concat(this.enemy.getSpells()),
      down((c) => (c.isFacedown() ? 1200 : c.attack)),
    ).slice(0, 2);
    if (targets.length === 0) {
      return false;
    }
    this.ai.selectCard(targets);
    return true;
  }

  onSelectYesNo(desc) {
    return (
      desc === stringId(Field, 2) ||
      (desc === stringId(Fort, 3) && this.bot.deck.length > 3) ||
      super.onSelectYesNo(desc)
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min === 2 && hint === 501) {
      return orderBy(
        cards,
        down((c) => c.isCode(King, Army, Mezuki)),
        down((c) => c.isCode(Mammoth, Pumpking)),
      ).slice(0, min);
    }
    if (cards.length > 0 && cards.every((c) => c.isCode(Call, Haunted))) {
      return orderBy(
        cards,
        down((c) => c.id === Call),
      ).slice(0, max);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default BonzExecutor;
