// How to play Kite - Galaxy-Eyes.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Orbital = 91714772;
const Delta = 47051709;
const Soldier = 46659709;
const Infinity = 18294799;
const Seventh = 7477101;
const Primal = 45710945;
const Afterglow = 62968263;
const Emperor = 73478096;
const Jumper = 97639441;
const Wizard = 98555327;
const Summoner = 863795;
const Photon = 93717133;
const Change = 54725177;
const Expedition = 60222582;
const Hundred = 897409;
const Trance = 63956833;
const Transmigration = 8038143;
const Eternal = 82162616;
const Dragluxion = 44698398;
const Galaxy = 85747929;
const Lord = 8165596;
const Hope = 63767246;
const Tachyon = 88177324;
const Nova = 58069384;
const CyberInfinity = 10443957;
const Prime = 31801517;
const Neo = 48348921;
const Howling = 28331069;
const Armor = 39030163;
const Cipher = 18963306;
const Blade = 2530830;
const Zeus = 90448279;
const Ash = 14558127;
const Imperm = 10045474;
const Droll = 94145021;
const Fuwalos = 42141493;
function pick(cards, n, ...order) {
  return orderBy(
    cards,
    up((c) => {
      const i = order.indexOf(c.id);
      return i < 0 ? order.length : i;
    }),
  ).slice(0, n);
}

export class KiteGalaxyExecutor extends DefaultExecutor {
  photonBattles = new Set();
  drew = false;
  usedDragluxion = false;
  orbitalPick = 0;
  constructor(ai, duel) {
    super(ai, duel);

    let opponent;
    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Imperm,
      () => this.theirLink && this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () =>
        this.botDuel.player === 1 &&
        this.botDuel.lastChainPlayer !== 0 &&
        !this.drew,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1 && !this.drew,
    );
    this.addExecutor(
      ExecutorType.Activate,
      CyberInfinity,
      () =>
        this.theirLink ||
        (this.botDuel.player === 0 &&
          this.botDuel.currentChain.length === 0 &&
          this.enemy.getMonsters().some((c) => c.isFaceup() && c.isAttack())),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Hope,
      () =>
        this.theirLink ||
        (this.enemy.battlingMonster != null &&
          this.enemy.battlingMonster.attack < this.dynamicCard.attack),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Lord,
      () => this.theirLink || this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Transmigration,
      () => this.theirLink,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Eternal,
      () => this.botDuel.player === 1 && this.bot.hasInMonstersZone(Galaxy),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Howling,
      () =>
        this.theirLink ||
        (this.botDuel.player === 0 && this.botDuel.currentChain.length === 0),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Zeus,
      () =>
        this.enemy.getFieldCount() > this.bot.getFieldCount() &&
        this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(ExecutorType.Activate, Prime);
    this.addExecutor(
      ExecutorType.Activate,
      Neo,
      () => this.enemy.getMonsterCount() > 0 || this.botDuel.turn > 1,
    );
    this.addExecutor(ExecutorType.Activate, Afterglow);
    this.addExecutor(
      ExecutorType.Activate,
      Tachyon,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Cipher,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Blade,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Armor,
      () => this.enemy.getFieldCount() > 0,
    );
    // A negated Photon Dragon can be offered the same optional effect again in this battle.
    this.addExecutor(
      ExecutorType.Activate,
      Photon,
      () =>
        !this.dynamicCard.isDisabled() &&
        this.enemy.battlingMonster != null &&
        ((opponent = this.enemy.battlingMonster), true) &&
        opponent.attack >= this.dynamicCard.attack &&
        this.photonBattles.add([this.dynamicCard, opponent]),
    );
    this.addExecutor(ExecutorType.Activate, Change);
    this.addExecutor(ExecutorType.Activate, Emperor);
    this.addExecutor(
      ExecutorType.Activate,
      Jumper,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.bot.lifePoints <= 3500,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Seventh,
      () => this.bot.hand.length >= 2,
    );
    this.addExecutor(ExecutorType.Activate, Orbital);
    this.addExecutor(ExecutorType.Activate, Hundred);
    this.addExecutor(ExecutorType.Activate, Infinity);
    this.addExecutor(ExecutorType.Activate, Delta);
    this.addExecutor(ExecutorType.Activate, Primal);
    this.addExecutor(ExecutorType.Activate, Galaxy);
    this.addExecutor(ExecutorType.Activate, Dragluxion);
    this.addExecutor(ExecutorType.SpSummon, Afterglow);
    this.addExecutor(ExecutorType.Summon, Delta);
    this.addExecutor(
      ExecutorType.SpSummon,
      Galaxy,
      () => !this.bot.hasInMonstersZone(Galaxy),
    );
    this.addExecutor(ExecutorType.Activate, Expedition);
    this.addExecutor(
      ExecutorType.Activate,
      Soldier,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        this.bot.hand.some((c) =>
          c.isCode(Emperor, Jumper, Photon, Wizard, Summoner, Change, Delta),
        ) ||
        this.eights === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Summoner,
      () =>
        this.activateDescription !== stringId(Summoner, 1) ||
        this.bot.getMonsters().some((c) => c.id === Soldier),
    );
    this.addExecutor(ExecutorType.Summon, Summoner, () =>
      this.bot.graveyard.some((c) => c.hasType(CardType.Monster)),
    );
    this.addExecutor(ExecutorType.Summon, Wizard);
    this.addExecutor(ExecutorType.Activate, Wizard, () =>
      this.activateDescription === stringId(Wizard, 0)
        ? this.eights === 1 || this.bot.hasInHand(Expedition)
        : this.eights < 2,
    );
    this.addExecutor(ExecutorType.SpSummon, Nova);
    this.addExecutor(ExecutorType.SpSummon, CyberInfinity, () =>
      this.bot.hasInMonstersZone(Nova),
    );
    this.addExecutor(ExecutorType.SpSummon, Neo, () =>
      this.bot.hasInMonstersZone(Prime),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Prime,
      () =>
        this.botDuel.turn > 1 &&
        this.bot.getMonsters().some((c) => c.isCode(Afterglow, Photon)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Dragluxion,
      () => !this.bot.hasInMonstersZone(Dragluxion) && !this.usedDragluxion,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Lord,
      () => !this.bot.hasInMonstersZone(Lord),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Hope,
      () => !this.bot.hasInMonstersZone(Hope),
    );
    this.addExecutor(ExecutorType.SpSummon, Prime, () => this.botDuel.turn > 1);
    this.addExecutor(
      ExecutorType.Activate,
      Trance,
      () => this.bot.lifePoints > 2000,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Cipher,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Armor,
      () =>
        this.bot.hasInMonstersZone(Cipher) && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Blade,
      () => this.bot.hasInMonstersZone(Armor) && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Howling,
      () =>
        this.bot.hasInMonstersZone(Dragluxion) &&
        !this.bot.hasInMonstersZone(Howling),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Change,
      () =>
        this.enemy.getMonsters().some((c) => c.attack >= 2000) &&
        this.bot
          .getMonsters()
          .some((c) => c.attack >= 2000 && !c.hasType(CardType.Xyz)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Zeus,
      () => this.enemy.getFieldCount() > this.bot.getFieldCount(),
    );
    this.addExecutor(ExecutorType.Summon, Summoner);
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Eternal, Imperm, Transmigration) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get theirLink() {
    return this.botDuel.lastChainPlayer === 1;
  }

  get eights() {
    return this.bot
      .getMonsters()
      .filter((c) => c.level === 8 && !c.hasType(CardType.Xyz)).length;
  }

  onNewTurn() {
    this.photonBattles.clear();
    this.drew = this.usedDragluxion = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      if (card.isCode(Droll, Fuwalos)) {
        this.drew = true;
      }
      if (card.id === Orbital) {
        this.orbitalPick = 0;
      }
      if (card.id === Dragluxion) {
        this.usedDragluxion = true;
      }
    }
    super.onChaining(player, card);
  }

  onSelectXyzMaterial(cards, min, max) {
    return pick(
      cards,
      min,
      Afterglow,
      Photon,
      Emperor,
      Soldier,
      Primal,
      Delta,
      Cipher,
      Armor,
      Dragluxion,
    );
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor =
      this.botDuel.currentChain.findLast((c) => c.controller === 0)?.id ??
      this.dynamicCard?.id ??
      0;
    if (cards.every((c) => c.location === CardLocation.Overlay)) {
      return pick(cards, min, Afterglow, Emperor, Soldier, Primal, Delta);
    }
    if (cards.every((c) => c.location === CardLocation.Deck)) {
      if (actor === Seventh) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Infinity) ? Orbital : Infinity,
          Orbital,
          Primal,
        );
      }
      if (actor === Infinity) {
        return pick(cards, min, Afterglow, Photon, Primal);
      }
      if (actor === Hundred) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Expedition) ? Emperor : Jumper,
          Emperor,
          Photon,
        );
      }
      if (actor === Jumper) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Expedition) ? Eternal : Expedition,
          Trance,
          Hundred,
        );
      }
      if (actor === Orbital) {
        // Two distinct selection prompts, then choose which of that pair goes to hand.
        if (cards.length <= 2 || this.orbitalPick++ > 0) {
          return pick(
            cards,
            min,
            Primal,
            Summoner,
            Soldier,
            Afterglow,
            Wizard,
            Change,
            Photon,
          );
        }
        return pick(
          cards,
          min,
          this.bot.hasInHand(Expedition) || this.bot.hasInMonstersZone(Soldier)
            ? Emperor
            : Jumper,
          Jumper,
          Emperor,
          Delta,
        );
      }
      if (actor === Expedition) {
        return pick(
          cards,
          min,
          this.eights === 1 || this.bot.hasInMonstersZone(Emperor)
            ? Afterglow
            : Soldier,
          Primal,
          Photon,
        );
      }
      if (actor === Soldier) {
        return pick(
          cards,
          min,
          !this.bot.hasInHand(Orbital) &&
            !this.bot.graveyard.some((c) => c.id === Orbital)
            ? Orbital
            : Summoner,
          Primal,
          Afterglow,
          Wizard,
        );
      }
      if (actor === Primal) {
        return pick(cards, min, Transmigration);
      }
      if (actor === Galaxy || actor === Dragluxion) {
        if (
          !this.bot.hasInHand(Primal) &&
          !this.bot.hasInMonstersZone(Primal)
        ) {
          return pick(cards, min, Primal, Afterglow, Transmigration);
        }
        return pick(
          cards,
          min,
          this.bot.hasInHand(Afterglow) ? Eternal : Afterglow,
          Transmigration,
          Expedition,
        );
      }
      if (actor === Lord) {
        return pick(cards, min, Afterglow, Orbital, Delta, Photon);
      }
      if (actor === Wizard) {
        return pick(cards, min, Orbital, Expedition, Summoner);
      }
      if (actor === Howling) {
        return pick(cards, min, Photon, Change, Emperor);
      }
    }
    if (
      cards.every(
        (c) => c.location === CardLocation.Extra && c.controller === 0,
      )
    ) {
      if (actor === Seventh) {
        return pick(cards, min, Tachyon);
      }
      if (actor === Eternal) {
        return pick(cards, min, Lord, Howling, Tachyon);
      }
      if (actor === Dragluxion) {
        return pick(
          cards,
          min,
          this.bot.hasInMonstersZone(Hope) ? Tachyon : Hope,
          Tachyon,
          Cipher,
          Howling,
        );
      }
    }
    if (cards.every((c) => c.location === CardLocation.Hand)) {
      if (actor === Soldier || this.dynamicCard?.id === Soldier) {
        return pick(
          cards,
          min,
          Emperor,
          Jumper,
          Photon,
          Change,
          Wizard,
          Summoner,
          Delta,
        );
      }
      if (actor === Seventh) {
        return orderBy(
          cards,
          down((c) => this.bot.hand.filter((h) => h.id === c.id).length > 1),
          down((c) => c.isCode(Emperor, Jumper, Photon, Change)),
          up((c) => c.id === Orbital),
        ).slice(0, min);
      }
    }
    if (
      actor === Summoner &&
      cards.every((c) => c.location === CardLocation.Grave)
    ) {
      return pick(
        cards,
        min,
        this.eights === 1 ? Photon : Delta,
        Emperor,
        Primal,
        Delta,
        Wizard,
      );
    }
    if (actor === Eternal && cards.some((c) => c.id === Galaxy)) {
      return pick(cards, min, Galaxy);
    }
    if (actor === CyberInfinity && cards.some((c) => c.controller === 1)) {
      return orderBy(
        cards,
        down((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(0, min);
    }
    if (
      cards.every((c) => c.controller === 1) &&
      (actor === Cipher ||
        actor === Blade ||
        actor === Armor ||
        actor === Change ||
        actor === Hundred)
    ) {
      return orderBy(
        cards,
        down((c) => c.attack),
      ).slice(0, min);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default KiteGalaxyExecutor;
