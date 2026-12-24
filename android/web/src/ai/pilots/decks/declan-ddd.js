// How to play Declan - DDD.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, largest, orderBy, up } from "../lists.js";
const Kepler = 11609969;
const Necro = 72291412;
const Swirl = 45206713;
const Scale = 42382265;
const Lance = 67322708;
const Copernicus = 46796664;
const Gryphon = 28406301;
const Ragnarok = 74069667;
const Count = 5997110;
const Queen = 20715411;
const Allure = 1475311;
const Zero = 32665564;
const Gate = 46372010;
const Headhunt = 91781484;
const Orthros = 72181263;
const Darkness = 9030160;
const Genghis = 74583607;
const Alfred = 11852093;
const High = 16006416;
const Crisis = 71398055;
const Clovis = 70576413;
const Siegfried = 44852429;
const Caesar = 3758046;
const Solomon = 32232538;
const Tell = 71612253;
const Kali = 15939229;
const Machinex = 46593546;
const Zeus = 30998403;
const Gilgamesh = 9024198;
const Ash = 14558127;
const Fuwalos = 42141493;
const Purulia = 84192580;
const Droll = 94145021;
function isEngine(c) {
  return c.isCode(
    Kepler,
    Necro,
    Swirl,
    Scale,
    Lance,
    Copernicus,
    Gryphon,
    Ragnarok,
    Count,
    Queen,
    Orthros,
  );
}
function pick(cards, n, ...order) {
  return orderBy(
    cards,
    up((c) => {
      const i = order.indexOf(c.id);
      return i < 0 ? order.length : i;
    }),
  ).slice(0, n);
}

export class DeclanDddExecutor extends DefaultExecutor {
  drew = false;
  madeScales = false;
  triedExtraPendulum = false;
  gilgameshPick = 0;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () => this.theirTurn && this.botDuel.lastChainPlayer !== 0 && !this.drew,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Purulia,
      () => this.theirTurn && this.botDuel.lastChainPlayer !== 0 && !this.drew,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.theirTurn && !this.drew,
    );
    this.addExecutor(ExecutorType.Activate, Machinex, () => this.theirLink);
    this.addExecutor(
      ExecutorType.Activate,
      Siegfried,
      () =>
        this.theirLink &&
        this.last != null &&
        this.last.location === CardLocation.SpellZone,
    );
    this.addExecutor(
      ExecutorType.Activate,
      High,
      () =>
        !this.theirLink ||
        this.last == null ||
        this.last.location === CardLocation.SpellZone,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Headhunt,
      () =>
        (this.theirLink &&
          this.last != null &&
          this.last.location === CardLocation.MonsterZone) ||
        (this.theirTurn &&
          this.enemy.getMonsters().some((c) => c.attack >= 2500)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Darkness,
      () => this.theirTurn && this.hasScales,
    );
    this.addExecutor(ExecutorType.Activate, Zeus, () => this.useZeus());
    this.addExecutor(
      ExecutorType.Activate,
      Crisis,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Kali,
      () =>
        this.enemy.getSpellCountWithoutField() >
        this.bot.getSpellCountWithoutField(),
    );
    this.addExecutor(ExecutorType.Activate, Gilgamesh);
    this.addExecutor(ExecutorType.Activate, Clovis);
    this.addExecutor(ExecutorType.Activate, Genghis);
    this.addExecutor(ExecutorType.Activate, Solomon);
    this.addExecutor(
      ExecutorType.Activate,
      Caesar,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.battlingMonster != null,
    );
    this.addExecutor(ExecutorType.Activate, Tell);
    this.addExecutor(
      ExecutorType.Activate,
      Alfred,
      () =>
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        this.bodyCount >= 3,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Gate,
      () => this.inSpell || !this.bot.hasInSpellZone(Gate),
    );
    this.addExecutor(ExecutorType.Activate, Kepler, () => this.inMonster);
    this.addExecutor(ExecutorType.Summon, Kepler);
    this.addExecutor(ExecutorType.Summon, Copernicus);
    this.addExecutor(
      ExecutorType.Activate,
      Copernicus,
      () => this.inMonster || this.inSpell,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Queen,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        (this.needLow && this.bodyCount === 0 && !this.bot.hasInHand(Swirl)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Gryphon,
      () => !this.isScale && !this.inSpell,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Scale,
      () =>
        !this.isScale &&
        (this.inMonster || this.dynamicCard.location === CardLocation.Hand),
    );
    this.addExecutor(ExecutorType.Activate, Count, () => !this.isScale);
    this.addExecutor(
      ExecutorType.Activate,
      Zero,
      () =>
        !this.inSpell ||
        this.bot.hasInSpellZone(Queen) ||
        (this.bodyCount >= 1 && !this.bot.hasInMonstersZone(Solomon)),
    );
    this.addExecutor(ExecutorType.Activate, Swirl);
    this.addExecutor(ExecutorType.Activate, Necro);
    this.addExecutor(
      ExecutorType.Activate,
      Lance,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Orthros,
      () =>
        !this.isScale &&
        (!this.inSpell || this.enemy.getSpellCountWithoutField() > 0),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ragnarok,
      () =>
        this.inMonster ||
        (this.inSpell && this.bot.lifePoints > 1000) ||
        (this.needHigh && !this.needLow),
    );
    this.addExecutor(ExecutorType.Activate, Allure, () =>
      this.bot.hand.some((c) => isEngine(c)),
    );
    this.addExecutor(ExecutorType.SpSummon, Solomon);
    this.addExecutor(ExecutorType.SpSummon, Siegfried);
    this.addExecutor(ExecutorType.SpSummon, Clovis);
    this.addExecutor(
      ExecutorType.SpSummon,
      Gilgamesh,
      () => !this.madeScales && !this.hasScales && this.bodyCount >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      () => this.inSpell && this.dynamicCard.hasType(CardType.Pendulum),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Crisis,
      () => this.enemy.getMonsterCount() >= 2,
    );
    this.addExecutor(ExecutorType.SpSummon, Caesar);
    this.addExecutor(ExecutorType.SpSummon, Tell, () =>
      this.bot.hasInMonstersZone(Caesar),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Zeus,
      () => this.bodyCount >= 3 && !this.bot.hasInMonstersZone(Zeus),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Kali,
      () => this.enemy.getFieldCount() >= 2 && this.botDuel.turn > 1,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Machinex,
      () =>
        this.bot
          .getMonsters()
          .some((c) =>
            c.isCode(
              Solomon,
              Caesar,
              Tell,
              Gilgamesh,
              Alfred,
              Genghis,
              Queen,
              Ragnarok,
            ),
          ) || this.theirTurn,
    );
    this.addExecutor(ExecutorType.Summon, () =>
      this.dynamicCard.isCode(Gryphon, Orthros, Scale, Lance, Swirl, Necro),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Kepler,
      () => this.isScale && this.needHigh && !this.needLow,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Scale,
      () => this.isScale && this.needHigh,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Gryphon,
      () => this.isScale && this.needLow,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Headhunt, Darkness) &&
        this.bot.getSpellCountWithoutField() < 5,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  useZeus() {
    if (this.dynamicCard.isDisabled()) {
      return false;
    }
    if (this.theirLink) {
      return true;
    }
    // Persona Dragon can negate the ignition effect for the rest of the turn.
    // The core may still offer it while the same Contract remains on the field.
    if (
      this.theirTurn ||
      this.triedExtraPendulum ||
      !this.hasScales ||
      !this.bot.hasInSpellZone(Zero)
    ) {
      return false;
    }
    this.triedExtraPendulum = true;
    return true;
  }

  get theirLink() {
    return this.botDuel.lastChainPlayer === 1;
  }

  get theirTurn() {
    return this.botDuel.player === 1;
  }

  get last() {
    return this.botDuel.currentChain.at(-1);
  }

  get inMonster() {
    return this.dynamicCard.location === CardLocation.MonsterZone;
  }

  get inSpell() {
    return this.dynamicCard.location === CardLocation.SpellZone;
  }

  get isScale() {
    return (
      this.dynamicCard.location === CardLocation.Hand &&
      (this.activateDescription === 1160 || this.activateDescription === 0)
    );
  }

  get needLow() {
    return !this.bot.spellZone.some(
      (c) =>
        c != null &&
        c.isFaceup() &&
        c.isCode(Queen, Count, Copernicus, Gryphon, Orthros),
    );
  }

  get needHigh() {
    return !this.bot.spellZone.some(
      (c) => c != null && c.isFaceup() && c.isCode(Kepler, Scale, Ragnarok),
    );
  }

  get hasScales() {
    return !this.needHigh && !this.needLow;
  }

  get bodyCount() {
    return this.bot
      .getMonsters()
      .filter(
        (c) =>
          isEngine(c) ||
          c.isCode(Solomon, Caesar, Tell, Gilgamesh, Clovis, Alfred, Genghis),
      ).length;
  }

  get gateLive() {
    return this.bot.hasInSpellZone(Gate) || this.bot.hasInHand(Gate);
  }

  get zeroLive() {
    return this.bot.hasInSpellZone(Zero) || this.bot.hasInHand(Zero);
  }

  onNewTurn() {
    this.drew = this.madeScales = this.triedExtraPendulum = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      if (card.isCode(Fuwalos, Purulia, Droll)) {
        this.drew = true;
      }
      if (card.id === Gilgamesh) {
        this.madeScales = true;
        this.gilgameshPick = 0;
      }
    }
    super.onChaining(player, card);
  }

  onSelectOption(options) {
    const add = options.indexOf(stringId(Kepler, 1));
    if (add >= 0) {
      return add;
    }
    return super.onSelectOption(options);
  }

  onSelectPendulumSummon(cards, max) {
    return orderBy(
      cards,
      down((c) => c.isCode(Ragnarok, Count)),
      down((c) => c.isCode(Gryphon, Copernicus, Kepler)),
      down((c) => c.attack),
    ).slice(0, max);
  }

  onSelectXyzMaterial(cards, min, max) {
    return pick(
      cards,
      min,
      Tell,
      Solomon,
      Caesar,
      Gilgamesh,
      Alfred,
      Genghis,
      Gryphon,
      Copernicus,
      Scale,
      Queen,
      Ragnarok,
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
    if (cards.every((c) => c.location === CardLocation.Deck)) {
      if (actor === Kepler || actor === Queen || actor === Caesar) {
        return pick(
          cards,
          min,
          !this.gateLive ? Gate : !this.zeroLive ? Zero : Darkness,
          Zero,
          Gate,
          Darkness,
        );
      }
      if (actor === Gate || actor === Count || actor === Solomon) {
        if (!this.bot.hasInHand(Kepler) && this.bodyCount === 0) {
          return pick(cards, min, Kepler, Count, Queen);
        }
        if (
          !this.bot.hasInHand(Gryphon) &&
          !this.bot.hasInMonstersZone(Gryphon)
        ) {
          return pick(cards, min, Gryphon, Scale, Queen, Count);
        }
        return pick(
          cards,
          min,
          !this.zeroLive ? Queen : Scale,
          Swirl,
          Count,
          Copernicus,
        );
      }
      if (actor === Gilgamesh) {
        if (this.gilgameshPick++ === 0) {
          return pick(cards, largest(Math, 1, min), Queen, Copernicus, Gryphon);
        }
        return pick(cards, largest(Math, 1, min), Scale, Ragnarok, Kepler);
      }
      if (actor === Copernicus || actor === Tell) {
        return pick(
          cards,
          min,
          this.gateLive || this.zeroLive ? Lance : Necro,
          Necro,
          Gryphon,
        );
      }
      if (actor === Zero) {
        return pick(
          cards,
          min,
          this.gateLive && this.zeroLive ? Count : Kepler,
          Copernicus,
          Kepler,
          Gryphon,
        );
      }
      if (actor === Gryphon) {
        return pick(cards, min, Headhunt, Scale, Queen);
      }
    }
    if (
      cards.every((c) => c.location === CardLocation.Extra) &&
      (actor === Swirl || actor === Necro || actor === Alfred)
    ) {
      return pick(cards, min, Genghis, High, Alfred, Crisis);
    }
    if (
      cards.every((c) => c.location === CardLocation.Grave) &&
      (actor === Clovis ||
        actor === Ragnarok ||
        actor === Genghis ||
        actor === High)
    ) {
      return pick(
        cards,
        min,
        Gryphon,
        Count,
        Kepler,
        Copernicus,
        Lance,
        Siegfried,
        Gilgamesh,
      );
    }
    if (cards.every((c) => c.location === CardLocation.Hand)) {
      if (actor === Swirl && hint === 509) {
        return pick(cards, min, Count, Kepler, Copernicus, Ragnarok, Gryphon);
      }
      if (actor === Allure) {
        return orderBy(
          cards,
          down((c) => this.bot.hand.filter((x) => x.id === c.id).length > 1),
          down((c) => c.isCode(Ragnarok, Queen, Orthros)),
          up((c) => c.isCode(Kepler, Gryphon)),
        ).slice(0, min);
      }
      if (
        actor === Count ||
        actor === Swirl ||
        this.dynamicCard?.id === Count ||
        actor === Gryphon
      ) {
        return pick(
          cards,
          min,
          Necro,
          Lance,
          Swirl,
          Gryphon,
          Ragnarok,
          Orthros,
        );
      }
    }
    if (
      cards.every(
        (c) =>
          c.controller === 0 &&
          (c.location === CardLocation.MonsterZone ||
            c.location === CardLocation.SpellZone),
      )
    ) {
      if (actor === Zero) {
        return pick(
          cards,
          min,
          Queen,
          Kepler,
          Scale,
          Copernicus,
          Gilgamesh,
          Caesar,
        );
      }
      if (actor === Lance || actor === Machinex || actor === Zeus) {
        return pick(cards, min, Zero, Gate, Darkness);
      }
    }
    if (
      cards.every((c) => c.controller === 1) &&
      (actor === Headhunt ||
        actor === Siegfried ||
        actor === Queen ||
        actor === Ragnarok ||
        actor === Orthros)
    ) {
      return orderBy(
        cards,
        down((c) => this.botDuel.currentChain.includes(c)),
        down((c) => c.attack),
      ).slice(0, min);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default DeclanDddExecutor;
