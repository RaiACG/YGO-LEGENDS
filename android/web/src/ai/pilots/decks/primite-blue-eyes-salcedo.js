// How to play Primite Blue-Eyes - Salcedo.
import {
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  Zones,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, smallest, up } from "../lists.js";
const BlueEyes = 89631139;
const DeepEyes = 67886895;
const Phantom = 30397786;
const Sage = 8240199;
const Maiden = 17947697;
const SpiritLink = 42097666;
const SpiritDragon = 59822133;
const UltimateSpirit = 89604813;
const Lightstorm = 10515412;
const Wishes = 80326401;
const TrueLight = 62089826;
const Roar = 17725109;
const Majesty = 43219114;
const Mausoleum = 24382602;
const Lode = 56506740;
const Beryl = 63198739;
const Drill = 29095457;
const Spheres = 24361622;
function persistentBackrow(c) {
  return (
    c.hasType(CardType.Field) ||
    c.hasType(CardType.Continuous) ||
    c.hasType(CardType.Equip) ||
    c.hasType(CardType.Pendulum)
  );
}
function boss(c) {
  return (
    c.hasType(CardType.Fusion) ||
    c.hasType(CardType.Synchro) ||
    c.hasType(CardType.Xyz) ||
    c.hasType(CardType.Link) ||
    c.hasType(CardType.Ritual)
  );
}
const EvenlyMatched = 15693423;
const SilentLinks = [
  14558127, 59438930, 42141493, 94145021, 97268402, 10045474, 97045737,
];
function choose(cards, count, ...ids) {
  const chosen = orderBy(
    cards,
    up((c) => {
      const rank = ids.indexOf(c.id);
      return rank < 0 ? ids.length : rank;
    }),
  ).slice(0, count);
  return chosen;
}

export class PrimiteBlueEyesSalcedoExecutor extends DefaultExecutor {
  fuwalosLive = false;
  drollLive = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      59438930,
      () =>
        this.botDuel.lastChainPlayer === 1 &&
        this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      42141493,
      () =>
        this.botDuel.player === 1 &&
        this.botDuel.lastChainPlayer !== 0 &&
        !this.drollLive,
    );
    this.addExecutor(
      ExecutorType.Activate,
      94145021,
      () => this.botDuel.player === 1 && !this.fuwalosLive,
    );
    this.addExecutor(
      ExecutorType.Activate,
      97268402,
      () => this.botDuel.lastChainPlayer === 1 && this.defaultEffectVeiler(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      10045474,
      () =>
        this.botDuel.lastChainPlayer === 1 &&
        this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      97045737,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      UltimateSpirit,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, SpiritDragon, () =>
      this.spiritEffect(),
    );
    this.addExecutor(ExecutorType.Activate, Spheres, () =>
      this.spheresEffect(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Drill,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        (this.enemy.getFieldCount() > 0 &&
          (this.botDuel.player === 0 || this.botDuel.lastChainPlayer === 1)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Majesty,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Phantom);
    this.addExecutor(ExecutorType.Activate, Maiden);
    this.addExecutor(ExecutorType.Activate, DeepEyes);
    // Ranked openings that Normal Summoned both used Beryl first in 468 of 471 training games (119 of 121 later):
    // Beryl's Lode line reaches Mausoleum, whose extra summon still admits Sage, but not the reverse.
    this.addExecutor(ExecutorType.Summon, Sage, () => !this.berylSummonable());
    this.addExecutor(ExecutorType.Activate, Sage, () => this.sageEffect());
    this.addExecutor(ExecutorType.Activate, Wishes, () => {
      if (
        this.dynamicCard.location === CardLocation.Hand ||
        this.dynamicCard.location === CardLocation.SpellZone
      ) {
        this.ai.selectCard(BlueEyes, Maiden, DeepEyes, 94145021, 42141493);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, TrueLight);
    this.addExecutor(
      ExecutorType.Activate,
      Roar,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Activate, 93437091);
    this.addExecutor(ExecutorType.SpSummon, SpiritDragon);
    this.addExecutor(ExecutorType.SpSummon, Spheres, () =>
      this.summonSpheres(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      SpiritLink,
      () =>
        this.bot
          .getMonsters()
          .some(
            (c) => c.isFaceup() && c.isCode(Sage, Maiden, Beryl, 97268402),
          ) && !this.bot.hasInMonstersZone(SpiritLink),
    );
    // The client maps the generic on-summon effect prompt to -1.
    this.addExecutor(
      ExecutorType.Activate,
      SpiritLink,
      () =>
        this.activateDescription === -1 ||
        this.activateDescription === stringId(SpiritLink, 0) ||
        (!this.preserveSpiritLink() &&
          (this.bot.hasInGraveyard(BlueEyes) ||
            this.hand(BlueEyes) ||
            this.hand(Phantom))),
    );
    this.addExecutor(ExecutorType.Activate, Mausoleum);
    this.addExecutor(ExecutorType.Summon, Beryl);
    this.addExecutor(ExecutorType.Activate, Beryl);
    this.addExecutor(ExecutorType.Activate, Lode, () => {
      this.ai.selectAnnounceID(BlueEyes);
      return (
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Lode)
      );
    });
    this.addExecutor(
      ExecutorType.Activate,
      Lightstorm,
      () =>
        this.enemy.getFieldCount() > 0 ||
        this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Lightstorm,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(
          10045474,
          97045737,
          Drill,
          Majesty,
          TrueLight,
        ) && this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  onNewTurn() {
    this.drollLive = this.fuwalosLive = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      if (card.id === 42141493) {
        this.fuwalosLive = true;
      }
      if (card.id === 94145021) {
        this.drollLive = true;
      }
    }
    super.onChaining(player, card);
  }

  hand(id) {
    return this.bot.hand.some((c) => c.id === id);
  }

  preserveSpiritLink() {
    // A usable Lode supplies the second Dragon. Droll can strand Lode in hand.
    return (
      this.botDuel.player === 0 &&
      this.bot.hasInExtra(Spheres) &&
      this.main != null &&
      this.main.activableCards.some((c) => c.id === Lode) &&
      !this.bot
        .getMonsters()
        .some((c) => c.isFaceup() && c.isCode(Maiden, Sage))
    );
  }

  summonSpheres() {
    if (this.botDuel.turn > 1 && this.botDuel.phase !== DuelPhase.Main2) {
      return false;
    }
    const materials = orderBy(
      this.bot
        .getMonsters()
        .filter(
          (c) =>
            c.isFaceup() && c.isCode(SpiritLink, Beryl, BlueEyes, DeepEyes),
        ),
      up((c) => c.attack),
    ).slice(0, 2);
    if (materials.length !== 2) {
      return false;
    }
    this.ai.selectMaterials(materials);
    this.ai.selectPlace(Zones.z5 | Zones.z6);
    return true;
  }

  spheresEffect() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    if (this.botDuel.player !== 1 || this.botDuel.lastChainPlayer === 0) {
      return false;
    }
    const monsters = this.enemy.getMonsters().filter((c) => c.isFaceup());
    const engineSpell = this.botDuel.currentChain.some(
      (c) =>
        c.controller === 1 &&
        c.location === CardLocation.SpellZone &&
        c.isFaceup() &&
        persistentBackrow(c),
    );
    const threatened =
      this.botDuel.chainTargets.includes(this.dynamicCard) ||
      this.botDuel.phase === DuelPhase.BattleStep;
    if (
      !engineSpell &&
      !monsters.some(boss) &&
      monsters.length < 2 &&
      !(threatened && monsters.length > 0)
    ) {
      return false;
    }
    this.ai.selectCard(this.dynamicCard);
    return true;
  }

  berylSummonable() {
    return (
      this.main != null &&
      this.main.summonableCards.some((c) => c != null && c.id === Beryl)
    );
  }

  actor() {
    // The client keeps resolved links in CurrentChain until the chain ends and never reports the resolving
    // link. Opposing responses stacked above our effect (Mulcharmy, Ghost Ogre, Kuriboh) resolve first without
    // asking us anything, so a prompt belongs to our highest link that can still ask for one.
    const chain = this.botDuel.currentChain;
    const top = chain.at(-1);
    if (top != null && top.controller === 1 && top.id === EvenlyMatched) {
      return 0;
    }
    for (let i = chain.length - 1; i >= 0; --i) {
      const card = chain[i];
      if (
        card == null ||
        card.controller !== 0 ||
        SilentLinks.includes(card.id)
      ) {
        continue;
      }
      return card.id;
    }
    return 0;
  }

  spiritEffect() {
    if (this.activateDescription === stringId(SpiritDragon, 0)) {
      return this.botDuel.lastChainPlayer === 1;
    }
    return (
      this.botDuel.lastChainPlayer === 1 &&
      !this.bot.hasInMonstersZone(UltimateSpirit) &&
      (this.botDuel.chainTargets.includes(this.dynamicCard) ||
        this.bot.getMonsters().filter((c) => c.id === SpiritDragon).length > 1)
    );
  }

  sageEffect() {
    if (this.dynamicCard.location !== CardLocation.Hand) {
      this.ai.selectCard(
        this.hand(Maiden) || this.bot.hasInGraveyard(Maiden)
          ? 97268402
          : Maiden,
        Maiden,
        97268402,
      );
      return true;
    }
    const target = this.bot
      .getMonsters()
      .find((c) => c.isCode(Maiden, Sage, 97268402));
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  onSelectOption(options) {
    const best = stringId(
      TrueLight,
      this.bot.hasInGraveyard(BlueEyes) || this.hand(BlueEyes) ? 1 : 2,
    );
    if (options.includes(best)) {
      return options.indexOf(best);
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor = this.actor();
    if (actor === DeepEyes && hint === 506) {
      return choose(cards, min, !this.hand(Sage) ? Sage : Maiden, 97268402);
    }
    if (actor === Maiden && hint === 509) {
      return choose(cards, min, BlueEyes, Phantom);
    }
    if (actor === Sage && hint === 506) {
      return choose(
        cards,
        min,
        this.hand(Maiden) || this.bot.hasInGraveyard(Maiden)
          ? 97268402
          : Maiden,
      );
    }
    if ((actor === Sage || actor === Roar) && hint === 509) {
      return choose(
        cards,
        min,
        this.enemy.getMonsterCount() > 0 ? Phantom : BlueEyes,
        BlueEyes,
        Phantom,
      );
    }
    if (actor === Wishes) {
      return choose(
        cards,
        min,
        this.hand(Sage) ? Maiden : Sage,
        this.hand(Roar) || this.bot.hasInGraveyard(BlueEyes) ? Majesty : Roar,
        97268402,
        Maiden,
        TrueLight,
      );
    }
    if (actor === SpiritLink) {
      return choose(cards, min, Mausoleum, BlueEyes, Phantom);
    }
    if (actor === Mausoleum && hint === 504) {
      return choose(cards, min, BlueEyes);
    }
    if (actor === TrueLight) {
      const needBody =
        this.bot.getMonsters().every((c) => !c.isCode(BlueEyes, Phantom)) &&
        !this.hand(Roar);
      return choose(
        cards,
        min,
        needBody ? Roar : this.hand(Wishes) ? Majesty : Wishes,
        BlueEyes,
        Majesty,
      );
    }
    if (actor === Spheres && hint === 509) {
      return choose(
        cards,
        min,
        this.enemy.getMonsterCount() > 0 ? Phantom : Beryl,
        BlueEyes,
        Beryl,
      );
    }
    if (
      actor === Spheres &&
      cards.some((c) => c.controller === 1 && c.isFaceup())
    ) {
      return orderBy(
        cards.filter((c) => c.controller === 1 && c.isFaceup()),
        down(
          (c) => this.botDuel.currentChain.includes(c) && persistentBackrow(c),
        ),
        down((c) => boss(c)),
        down((c) => persistentBackrow(c)),
        down((c) => c.attack),
      ).slice(0, min);
    }
    if (actor === Lode) {
      if (hint === 509) {
        return orderBy(
          cards,
          down((c) => c.id === BlueEyes),
          down((c) => c.location === CardLocation.Grave),
        ).slice(0, min);
      }
      const needStarter =
        !this.hand(Beryl) &&
        this.bot.getMonsterCount() === 0 &&
        !this.bot.hasInGraveyard(Beryl);
      return choose(
        cards,
        min,
        needStarter || this.bot.hasInSpellZone(Drill) || this.hand(Drill)
          ? Beryl
          : Drill,
        Drill,
        BlueEyes,
      );
    }
    if (actor === Beryl) {
      return choose(
        cards,
        min,
        this.bot.hasInSpellZone(Lode) ? Drill : Lode,
        BlueEyes,
      );
    }
    if (actor === SpiritDragon) {
      return choose(cards, min, UltimateSpirit, Lightstorm, 33698022);
    }
    if (
      (actor === Majesty || actor === Drill || actor === Lightstorm) &&
      cards.some((c) => c.controller === 1)
    ) {
      return orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(
        0,
        smallest(Math, max, cards.filter((c) => c.controller === 1).length),
      );
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default PrimiteBlueEyesSalcedoExecutor;
