// How to play Genesys Ranked Mimighoul.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, largest, orderBy, up } from "../lists.js";
const Flower = 82933935;
const Slime = 80551022;
const Dragon = 81522098;
const Archfiend = 50415441;
const Armor = 11677278;
const Fairy = 43066927;
const Master = 55537983;
const Panther = 84824728;
const Maker = 13204145;
const Dungeon = 86809440;
const Room = 59293853;
const Herder = 45951104;
const Giant = 16955631;
const Throne = 42940335;
const Ripple = 56410769;
const F0 = 41522092;
const Robin = 72971064;
const Thrush = 19369609;
const Book = 14087893;
const Bringer = 54261514;
const Crow = 24508238;
const Ogre = 59438930;
const Purge = 97045737;
const Gifts = [Flower, Slime, Dragon, Archfiend, Fairy, Armor];

export class RankedMimighoulExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Ogre, () =>
      this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Crow,
      () =>
        this.theirChain &&
        this.pick(
          this.botDuel.chainTargets.findLast(
            (c) => c.controller === 1 && c.location === CardLocation.Grave,
          ),
        ),
    );
    this.addExecutor(ExecutorType.Activate, Purge, () => this.theirChain);
    this.addExecutor(
      ExecutorType.Activate,
      91800273,
      () => this.bot.graveyard.length === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      91800273,
      () => this.bot.graveyard.length === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Herder,
      () =>
        this.enemy.getMonsterCount() > 1 &&
        this.pick(this.enemy.getMonsters().find((a) => this.alliedGift(a))),
    );
    // Hidden hand cards have a face-down position flag even when the field spell is playable.
    this.addExecutor(
      ExecutorType.Activate,
      Dungeon,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Dungeon),
    );
    this.addExecutor(ExecutorType.Summon, Dragon);
    this.addExecutor(
      ExecutorType.Activate,
      Dragon,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.enemySet ||
        this.threat,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Maker,
      () => this.dynamicCard.location !== CardLocation.Grave || this.canFlip,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Master,
      () =>
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        this.activateDescription !== stringId(Master, 1) ||
        this.worthFlipping(),
    );
    this.addExecutor(ExecutorType.Activate, Flower);
    this.addExecutor(ExecutorType.Activate, Slime);
    this.addExecutor(
      ExecutorType.Activate,
      Archfiend,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        this.activateDescription !== stringId(Archfiend, 2) ||
        this.canFlip,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Panther,
      () => this.dynamicCard.location === CardLocation.Hand || this.canFlip,
    );
    this.addExecutor(ExecutorType.Activate, Fairy);
    this.addExecutor(ExecutorType.Activate, Armor);
    this.addExecutor(ExecutorType.Summon, Archfiend, () => this.canFlip);
    this.addExecutor(ExecutorType.Summon, Master);
    this.addExecutor(ExecutorType.Summon, Panther);
    this.addExecutor(
      ExecutorType.Summon,
      () =>
        this.dynamicCard.isCode(Gifts) &&
        this.bot.getMonsters().some((c) => c.isFaceup() && c.level === 1),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Giant,
      () => !this.bot.hasInMonstersZone(Giant),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Giant,
      () =>
        this.activateDescription !== stringId(Giant, 2) ||
        (this.enemySet &&
          this.enemy
            .getMonsters()
            .concat(this.enemy.getSpells())
            .some((c) => c.isFaceup())),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Throne,
      () =>
        !this.bot.hasInMonstersZone(Throne) &&
        !this.bot.hasInMonstersZone(Master),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Throne,
      () => !this.bot.hasInMonstersZone(Master) || this.threat,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Ripple,
      () => this.canFlip && !this.bot.hasInMonstersZone(Ripple),
    );
    this.addExecutor(ExecutorType.Activate, Ripple, () => this.worthFlipping());
    this.addExecutor(
      ExecutorType.SpSummon,
      Robin,
      () => !this.bot.hasInMonstersZone(Robin),
    );
    this.addExecutor(ExecutorType.Activate, Robin, () => this.threat);
    this.addExecutor(
      ExecutorType.SpSummon,
      Thrush,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Thrush,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      F0,
      () =>
        !this.bot.hasInMonstersZone(F0) &&
        (!this.enemySet || !this.bot.hasInMonstersZone(Giant)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      F0,
      () => this.theirChain || this.threat,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Room,
      () =>
        this.dynamicCard.location !== CardLocation.Grave &&
        (this.botDuel.player === 1 ||
          this.botDuel.chainTargets.includes(this.dynamicCard)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Book,
      () =>
        this.botDuel.player === 1 &&
        this.threat &&
        this.pick(this.util.getBestEnemyMonster()),
    );
    this.addExecutor(ExecutorType.Activate, Bringer, () => this.useBringer());
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Room, Book, Purge, Bringer) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get enemySet() {
    return this.enemy.getMonsters().some((c) => c.isFacedown());
  }

  have(id) {
    return this.bot.hasInHand(id) || this.bot.hasInSpellZone(id);
  }

  alliedGift(c) {
    return (
      c.controller === 1 && c.owner === 0 && c.isFacedown() && c.isCode(Gifts)
    );
  }

  get canFlip() {
    return this.enemy.getMonsters().some((a) => this.alliedGift(a));
  }

  get threat() {
    return this.enemy
      .getMonsters()
      .some((c) => c.isFaceup() && !c.isDisabled());
  }

  get theirChain() {
    return (
      this.botDuel.lastChainPlayer === 1 && this.botDuel.currentChain.length > 0
    );
  }

  pick(target) {
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  worthFlipping() {
    if (!this.canFlip) {
      return false;
    }
    // A single gift under Dungeon keeps the opposing normal summon and new attackers locked.
    return (
      this.botDuel.player === 0 ||
      !this.bot.hasInSpellZone(Dungeon) ||
      this.enemy.getMonsters().filter((c) => c.isFacedown()).length > 1 ||
      (this.enemy
        .getMonsters()
        .some((c) => this.alliedGift(c) && c.isCode(Dragon)) &&
        this.threat)
    );
  }

  useBringer() {
    const target = this.util.getBestEnemyMonster();
    const own = orderBy(
      this.bot.getMonsters().filter((c) => c.isFaceup() && c.level === 1),
      up((c) => c.attack),
    )[0];
    if (target == null || own == null || target.attack <= own.attack) {
      return false;
    }
    this.ai.selectCard(own);
    this.ai.selectNextCard(target);
    return true;
  }

  onSelectOption(options) {
    for (const card of [Flower, Slime, Armor, Fairy, Room]) {
      const index = card === Slime ? 3 : 2;
      const own = options.indexOf(stringId(card, index));
      const away = options.indexOf(stringId(card, index + 1));
      if (own >= 0 && away >= 0) {
        return this.enemySet ? own : away;
      }
    }
    return super.onSelectOption(options);
  }

  onSelectYesNo(desc) {
    if (
      desc === stringId(Maker, 2) ||
      desc === stringId(Flower, 4) ||
      desc === stringId(Slime, 2)
    ) {
      return true;
    }
    if (desc === stringId(Room, 4)) {
      return this.threat;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || max < 1 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const fromDeck = cards.every(
      (c) => c.controller === 0 && c.location === CardLocation.Deck,
    );
    const makerReveal =
      fromDeck && min === 2 && max === 2 && cards.every((c) => c.isCode(Gifts));
    if (makerReveal) {
      const order = this.threat
        ? [Dragon, Flower, Slime, Archfiend, Fairy, Armor]
        : [Slime, Flower, Archfiend, Dragon, Fairy, Armor];
      const pair = order
        .map((id) => cards.find((c) => c.isCode(id)))
        .filter((c) => c != null)
        .slice(0, 2);
      if (pair.length === 2) {
        return pair;
      }
    }
    if (
      min <= 1 &&
      cards.some((a) => this.alliedGift(a)) &&
      (hint === 516 || hint === 522 || cards.every((c) => c.isFacedown()))
    ) {
      const gift = orderBy(
        cards.filter((a) => this.alliedGift(a)),
        down((c) => this.threat && c.isCode(Dragon)),
        down((c) => c.isCode(Slime, Flower)),
      )[0];
      return [gift];
    }
    if (fromDeck && min === 1 && max === 1) {
      const giantSearch =
        this.botDuel.currentChain.length === 1 &&
        this.botDuel.currentChain[0].isCode(Giant);
      const order = [
        !this.have(Dungeon) ? Dungeon : 0,
        giantSearch && !this.have(Room) ? Room : 0,
        !this.have(Maker) && this.botDuel.player === 0 ? Maker : 0,
        !this.have(Room) ? Room : 0,
        !this.bot.hasInHand(Dragon) ? Dragon : 0,
        !this.bot.hasInHand(Flower) ? Flower : 0,
        Slime,
        Archfiend,
        Fairy,
        Armor,
        Master,
        Maker,
        Dragon,
      ];
      const pick = order
        .filter((id) => id !== 0)
        .map((id) => cards.find((c) => c.isCode(id)))
        .find((c) => c != null);
      if (pick != null) {
        return [pick];
      }
    }
    if (
      this.botDuel.currentChain.length === 1 &&
      this.botDuel.currentChain[0].isCode(Maker) &&
      min === 1 &&
      max === 1 &&
      cards.every((c) => c.controller === 0 && c.location === CardLocation.Hand)
    ) {
      const best =
        cards.find((c) => c.isCode(Archfiend) && this.enemySet) ??
        cards.find((c) => c.isCode(Dragon));
      if (best != null) {
        return [best];
      }
    }
    if (
      hint === 502 &&
      cards.filter((c) => c.controller === 1 && c.isFaceup()).length >=
        largest(Math, min, 1)
    ) {
      return orderBy(
        cards.filter((c) => c.controller === 1 && c.isFaceup()),
        down((c) => c.attack),
      ).slice(0, max);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedMimighoulExecutor;
