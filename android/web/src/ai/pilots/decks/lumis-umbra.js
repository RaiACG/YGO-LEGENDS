// How to play Lumis & Umbra - Masked Beast.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Beast = 49064413;
const Gardius = 48948935;
const Remnants = 22610082;
const Tiki = 13676474;
const Melchid = 86569121;
const Manju = 95492061;
const Rabbit = 85138716;
const Curse = 94377247;
const Art = 46052429;
const Mastery = 14386013;
const Brutality = 82432018;
const Rebellion = 16195942;
const Sin = 80796456;

export class LumisUmbraExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    // Protect a committed Ritual Summon through the opponent's Battle Phase.
    this.addExecutor(
      ExecutorType.Activate,
      44095762,
      () => this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      44095762,
      () => !this.bot.hasInSpellZone(44095762),
    );
    this.addExecutor(ExecutorType.Activate, Gardius, () => this.takeMonster());
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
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
    this.addExecutor(ExecutorType.Activate, 13048472);
    this.addExecutor(
      ExecutorType.Activate,
      Remnants,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(
      ExecutorType.Activate,
      79571449,
      () => this.bot.deck.length > 3,
    );
    this.addExecutor(ExecutorType.Activate, 4031928, () => this.takeMonster());
    this.addExecutor(ExecutorType.Activate, Mastery, () => this.findBoss());
    this.addExecutor(ExecutorType.Activate, 911883, () => {
      this.ai.selectCard(Melchid, Tiki);
      return true;
    });
    // Resolve Rabbit before Advanced Ritual Art consumes the second copy of a Normal Monster.
    this.addExecutor(
      ExecutorType.Summon,
      Rabbit,
      () => this.has(Gardius) || !this.has(Manju),
    );
    this.addExecutor(ExecutorType.Activate, Rabbit, () => {
      this.ai.selectCard(Tiki, Melchid);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Manju);
    this.addExecutor(ExecutorType.Activate, Manju, () => {
      this.ai.selectCard(this.has(Beast) ? Art : Beast, Curse, Beast, Art);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Rabbit);
    this.addExecutor(ExecutorType.Summon, Melchid);
    this.addExecutor(ExecutorType.Summon, Tiki);
    this.addExecutor(ExecutorType.SpSummon, Gardius, () =>
      this.summonGardius(),
    );
    this.addExecutor(ExecutorType.Activate, Art, () => {
      this.ai.selectCard(Beast);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Curse, () => this.summonBeast());
    this.addExecutor(
      ExecutorType.SpSummon,
      Sin,
      () => this.threat == null && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Sin, () => {
      const target = orderBy(
        this.enemy.getMonsters(),
        down((c) => (c.isFacedown() ? 2000 : c.attack)),
      )[0];
      if (target == null) {
        return true;
      }
      this.ai.selectCard(target);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Rebellion,
      () => this.threat != null && this.threat.attack >= 1600,
    );
    this.addExecutor(ExecutorType.Activate, Rebellion, () =>
      this.takeMonster(),
    );
    this.addExecutor(ExecutorType.Activate, Brutality, () => {
      const boss = orderBy(
        this.bot
          .getMonsters()
          .filter((c) => c.isFaceup() && c.isAttack() && c.owner === 0),
        down((c) => c.attack),
      )[0];
      if (boss == null || boss.attack < 2000) {
        return false;
      }
      this.ai.selectCard(boss);
      return true;
    });
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
    // Refill only after the Ritual or Des Gardius has spent the Tribute material.
    this.addExecutor(
      ExecutorType.Activate,
      59750328,
      () => this.bot.hand.length <= 3 && this.bot.deck.length >= 7,
    );
  }

  has(id) {
    return this.bot.hasInHand(id);
  }

  get maskInDeck() {
    return (
      this.bot.getSpells().filter((c) => c.id === Remnants).length +
        this.bot.graveyard.filter((c) => c.id === Remnants).length +
        this.bot.hand.filter((c) => c.id === Remnants).length <
      2
    );
  }

  get threat() {
    return orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup()),
      down((c) => c.attack),
    )[0];
  }

  takeMonster() {
    const target = this.threat;
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  findBoss() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return false;
    }
    const ritual = this.has(Curse) || this.has(Art);
    if (this.has(Gardius) && (!ritual || this.has(Beast))) {
      return false;
    }
    const target = ritual && !this.has(Beast) ? Beast : Gardius;
    const cost = orderBy(
      this.bot.hand.filter((c) => c !== this.dynamicCard),
      down((c) => this.bot.hand.filter((x) => x.id === c.id).length > 1),
      down((c) => c.id === Brutality || (c.id === Beast && !ritual)),
      up((c) => c.isCode(911883, Rabbit, Gardius, Manju, Curse, Art)),
    )[0];
    if (cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(target);
    return true;
  }

  summonGardius() {
    // Trade small bodies or a borrowed monster. Do not replace a permanent 3200 ATK boss.
    const bodies = this.bot
      .getMonsters()
      .filter((c) => c.owner !== 0 || c.attack < 2000);
    return bodies.length >= 2 && bodies.some((c) => c.isCode(Melchid, Tiki));
  }

  summonBeast() {
    if (
      this.bot.hasInMonstersZone(Gardius) &&
      this.maskInDeck &&
      this.threat != null &&
      this.threat.attack >= 1800
    ) {
      // Gardius tributed from the field can steal the best opposing monster.
      this.ai.selectCard(Beast);
      this.ai.selectMaterials(
        this.bot.getMonsters().find((c) => c.id === Gardius),
      );
      return true;
    }
    const fodder =
      this.bot.hand.filter((c) => c.isCode(Melchid, Tiki, Manju, Rabbit))
        .length +
      this.bot
        .getMonsters()
        .filter((c) => c.isCode(Melchid, Tiki, Manju, Rabbit)).length;
    if (
      fodder < 2 &&
      !this.has(Gardius) &&
      this.bot.hand.filter((c) => c.id === Beast).length < 2
    ) {
      return false;
    }
    this.ai.selectCard(Beast);
    this.ai.selectNextCard(Melchid, Tiki, Manju, Rabbit, Beast, Gardius);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length > 0 && cards.every((c) => c != null)) {
      if (
        hint === 500 &&
        min > 0 &&
        cards.every((c) => c.location === CardLocation.MonsterZone) &&
        cards.some((c) => c.isCode(Tiki, Melchid)) &&
        this.has(Gardius)
      ) {
        return orderBy(
          cards,
          down((c) => c.isCode(Tiki, Melchid)),
          up((c) => c.owner === 0),
          up((c) => c.attack),
        ).slice(0, min);
      }
      if (
        hint === 501 &&
        min >= 2 &&
        cards.every((c) => c.location === CardLocation.Hand)
      ) {
        return orderBy(
          cards,
          down((c) => c.id === Brutality),
          down((c) => c.isCode(Melchid, Tiki)),
          up((c) => c.isCode(Gardius, Rabbit, Art, Curse, Beast)),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Brutality, 0)) {
      return this.bot.lifePoints > 2000;
    }
    return super.onSelectYesNo(desc);
  }
}

export default LumisUmbraExecutor;
