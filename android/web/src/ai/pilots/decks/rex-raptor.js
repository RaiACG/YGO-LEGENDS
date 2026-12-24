// How to play Rex Raptor - Dino King Rex.
import {
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, sum, up } from "../lists.js";
const Double = 55349196;
const Mighty = 81743801;
const Rex = 94119974;
const Black = 38670435;
const Conductor = 18940556;
const Ovi = 44335251;
const Petite = 82946847;
const Baby = 36042004;
const Arch = 98022050;
const Misc = 38572779;
const Jurassic = 99531088;
const Dig = 47325505;
const Beta = 23969415;
const Pill = 38179121;
const Link = 41999284;
const Gardna = 2220237;
const Dolkka = 42752141;

export class RexRaptorExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Dolkka,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, Conductor, () => this.flip());
    this.addExecutor(ExecutorType.Activate, Petite, () => {
      this.ai.selectCard(Mighty, Ovi, Double, Black);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Baby, () => {
      this.ai.selectCard(Ovi, Misc, Rex);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Mighty);
    this.addExecutor(ExecutorType.Activate, Double, () => {
      // This effect can target either field, so require an opposing target below the threshold.
      const total = sum(
        this.bot
          .getMonsters()
          .filter(
            (c) =>
              c.isFaceup() &&
              c.isCode(
                Double,
                Mighty,
                Rex,
                Black,
                Conductor,
                Ovi,
                Petite,
                Baby,
                Arch,
                Misc,
              ),
          ),
        (c) => c.attack,
      );
      return this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && c.attack < total);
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
    this.addExecutor(
      ExecutorType.Activate,
      18144506,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Jurassic, () => this.power());
    this.addExecutor(ExecutorType.Activate, Dig, () => {
      this.ai.selectCard(
        this.freeNormal && !this.bot.hasInHand(Double) ? Double : Ovi,
        Misc,
        Petite,
        Arch,
      );
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Double);
    this.addExecutor(ExecutorType.Summon, Mighty, () => this.freeNormal);
    this.addExecutor(ExecutorType.Summon, Black, () => this.freeNormal);
    this.addExecutor(ExecutorType.Activate, Misc, () => this.protect());
    this.addExecutor(ExecutorType.Summon, Ovi);
    this.addExecutor(ExecutorType.Activate, Ovi, () => this.search());
    this.addExecutor(ExecutorType.Summon, Arch, () => this.hatch);
    this.addExecutor(ExecutorType.Activate, Arch, () => {
      if (!this.hatch) {
        return false;
      }
      this.ai.selectCard(Petite, Baby);
      this.ai.selectNextCard(Pill, Beta);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Link, () => {
      if (!this.bot.hasInMonstersZone(Arch)) {
        return false;
      }
      this.ai.selectMaterials(Arch);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Gardna,
      () => this.bot.hasInMonstersZone(Link) && this.bot.hasInHand(Pill),
    );
    this.addExecutor(ExecutorType.Activate, Pill, () => {
      this.ai.selectCard(Link, Baby, Petite, Arch, Rex, Double);
      this.ai.selectNextCard(Conductor, Mighty, Black);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Conductor);
    this.addExecutor(ExecutorType.Activate, Beta, () => {
      const small = orderBy(
        this.bot.hand
          .concat(this.bot.getMonsters())
          .filter((c) => c.isMonster() && c.attack <= 1600),
        up((c) => c.attack),
      ).slice(0, 2);
      if (small.length !== 2) {
        return false;
      }
      this.ai.selectCard(small);
      this.ai.selectNextCard(Mighty, Black);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Rex);
    this.addExecutor(ExecutorType.Summon, Misc);
    this.addExecutor(
      ExecutorType.SpSummon,
      Dolkka,
      () => this.botDuel.turn === 1 || this.botDuel.phase === DuelPhase.Main2,
    );
    this.addExecutor(ExecutorType.MonsterSet, Petite);
    this.addExecutor(ExecutorType.MonsterSet, Baby);
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get freeNormal() {
    return this.bot.hasInSpellZone(Jurassic, true, true);
  }

  get hatch() {
    return this.bot.hand
      .concat(this.bot.getMonsters())
      .some((c) => c.isCode(Petite, Baby));
  }

  power() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.freeNormal;
    }
    if (this.bot.hasInHand(Mighty)) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand.filter((c) => c.isMonster() && !c.isCode(Conductor, Ovi)),
      down((c) => c.isCode(Misc, Rex, Double)),
    )[0];
    if (cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(Mighty, Double);
    return true;
  }

  search() {
    if (this.activateDescription === stringId(Ovi, 1)) {
      const egg = this.bot
        .getMonsters()
        .find((c) => c.isFaceup() && c.isCode(Petite, Baby));
      if (egg == null) {
        return false;
      }
      this.ai.selectCard(egg);
      this.ai.selectNextCard(Mighty, Black, Double, Rex);
      return true;
    }
    this.ai.selectCard(
      this.bot.hasInHand(Misc) || this.bot.hasInGraveyard(Misc)
        ? Conductor
        : Misc,
      Petite,
      Mighty,
    );
    return true;
  }

  protect() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return (
        this.botDuel.lastChainPlayer === 1 ||
        (this.botDuel.player === 0 && this.hatch)
      );
    }
    if (!this.hatch) {
      return false;
    }
    this.ai.selectNumber(1);
    this.ai.selectCard(Arch);
    return true;
  }

  flip() {
    if (this.activateDescription === stringId(Conductor, 1)) {
      return true;
    }
    if (
      !this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && !c.hasType(CardType.Link))
    ) {
      return false;
    }
    if (
      !this.hatch &&
      this.botDuel.lastChainPlayer !== 1 &&
      !this.enemy.getMonsters().some((c) => c.isFaceup() && c.attack >= 3000)
    ) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand
        .concat(this.bot.getMonsters())
        .filter((c) => c.isMonster() && c.id !== Conductor && c.attack <= 1800),
      down((c) => c.isCode(Baby, Petite)),
      up((c) => c.attack),
    )[0];
    if (cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    return true;
  }

  onSelectOption(options) {
    if (options.includes(1190) && options.includes(1191)) {
      return options.indexOf(1190);
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (hint === 502 && cards.some((c) => c.controller === 1)) {
      const hits = orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(0, max);
      if (hits.length >= min) {
        return hits;
      }
    }
    if (hint === 503 && min === 1 && max > 1 && this.hatch) {
      return orderBy(
        cards,
        down((c) => c.id === Misc),
      ).slice(0, 1);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RexRaptorExecutor;
