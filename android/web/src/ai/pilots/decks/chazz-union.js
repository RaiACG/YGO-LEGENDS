// How to play Chazz - A-to-Z.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const Head = 62651957;
const X = 70860415;
const Y = 6355563;
const Z = 33744268;
const A = 30012506;
const B = 77411244;
const C = 3405259;
const Driver = 99249638;
const Pilot = 89357740;
const Gear = 79538761;
const Controller = 2133971;
const ABC = 1561110;
const XYZ = 75748977;
const Gadget = 40216089;
const Activation = 38527680;
const Hangar = 66399653;
const Reactivation = 12524259;
const Base = 46181000;
const Regulus = 10604644;
const Discolosseum = 84792926;
const Rotation = 73468603;
const Terraforming = 73628505;
const Soldier = 46659709;
const Photon = 85747929;
const Nova = 58069384;
const Infinity = 10443957;
const Rabbit = 1528054;
const Statue = 44822037;
const Goddess = 98127546;
const Lyna = 9839945;
const Book = 35480699;
const Droplet = 24299458;
const Nibiru = 27204311;

export class ChazzUnionExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      94145021,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Nibiru,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() >= 2 &&
        !this.bot.hasInMonstersZone(ABC) &&
        !this.bot.hasInMonstersZone(Infinity),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Book,
      () =>
        this.enemy.getMonsterCount() >= 2 && this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Statue,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(ExecutorType.Activate, Rabbit);
    this.addExecutor(
      ExecutorType.Activate,
      Regulus,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, ABC, () => this.banishOrDestroy());
    this.addExecutor(ExecutorType.Activate, XYZ, () => this.banishOrDestroy());
    this.addExecutor(ExecutorType.Activate, Infinity, () => this.useInfinity());
    this.addExecutor(
      ExecutorType.Activate,
      Droplet,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        (this.botDuel.lastChainPlayer === 1 ||
          (this.botDuel.player === 0 &&
            this.enemy.getMonsters().some((c) => c.attack >= 2500))),
    );
    this.addExecutor(ExecutorType.Activate, Activation);
    this.addExecutor(
      ExecutorType.Activate,
      Terraforming,
      () => !this.hangarReady() || !this.bot.hasInHand(Discolosseum),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rotation,
      () => !this.hangarReady(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Discolosseum,
      () => !this.bot.hasInSpellZone(Hangar) || this.bot.hasInMonstersZone(ABC),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Hangar,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Hangar),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Base,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Base),
    );
    this.addExecutor(ExecutorType.Activate, X);
    this.addExecutor(
      ExecutorType.Activate,
      Driver,
      () =>
        this.dynamicCard.location === CardLocation.SpellZone &&
        this.activateDescription === stringId(Driver, 2),
    );
    this.addExecutor(ExecutorType.Activate, A, () => this.useUnion());
    this.addExecutor(ExecutorType.Activate, B, () => this.useUnion());
    this.addExecutor(ExecutorType.Activate, C, () => this.useUnion());
    this.addExecutor(ExecutorType.Activate, Y, () => this.useUnion());
    this.addExecutor(ExecutorType.Activate, Z, () => this.useUnion());
    this.addExecutor(ExecutorType.Activate, Pilot, () => this.useUnion());
    this.addExecutor(ExecutorType.Activate, Gear, () => this.useUnion());
    this.addExecutor(ExecutorType.Summon, X);
    this.addExecutor(ExecutorType.Summon, B);
    this.addExecutor(ExecutorType.Summon, C);
    this.addExecutor(ExecutorType.Summon, A);
    this.addExecutor(ExecutorType.Summon, Y);
    this.addExecutor(ExecutorType.Summon, Z);
    this.addExecutor(ExecutorType.Summon, Head);
    this.addExecutor(ExecutorType.Summon, Gear);
    this.addExecutor(ExecutorType.Summon, Pilot);
    this.addExecutor(
      ExecutorType.Activate,
      Reactivation,
      () => this.botDuel.player === 0 || this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.SpSummon, Infinity);
    this.addExecutor(ExecutorType.SpSummon, Nova);
    this.addExecutor(ExecutorType.Activate, Gadget);
    this.addExecutor(ExecutorType.Activate, Controller);
    this.addExecutor(ExecutorType.SpSummon, Controller, () => {
      // Never use a live ABC, XYZ or Infinity for the intermediate Fusion.
      if (
        this.hasBoss() ||
        (!this.bot.hasInMonstersZone(Y) && !this.bot.hasInMonstersZone(Z))
      ) {
        return false;
      }
      this.ai.selectMaterials([Y, Gadget, Z, X, B, C, A]);
      this.ai.selectCard(Y, Z, Gadget, X, B, C, A);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, ABC);
    this.addExecutor(ExecutorType.SpSummon, XYZ);
    this.addExecutor(ExecutorType.SpSummon, Gadget, () => {
      if (!this.bot.hasInMonstersZone(B) || !this.twoMaterials()) {
        return false;
      }
      this.ai.selectMaterials([B, X, C, A, Gear]);
      this.ai.selectCard(B, X, C, A, Gear);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Soldier, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        // Keep both Soldiers until we can pay a separate discard for each copy.
        if (
          ![C, A, B, Y, Z, Head, Driver, Nibiru, X, Pilot, Gear].some((id) =>
            this.bot.hasInHand(id),
          )
        ) {
          return false;
        }
        this.ai.selectCard(C, A, B, Y, Z, Head, Driver, Nibiru, X, Pilot, Gear);
      }
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Photon, () => this.twoMaterials());
    this.addExecutor(
      ExecutorType.Activate,
      Photon,
      () => this.activateDescription !== stringId(Photon, 1),
    );
    this.addExecutor(ExecutorType.SpSummon, Rabbit, () => this.twoMaterials());
    this.addExecutor(
      ExecutorType.SpSummon,
      Lyna,
      () => this.twoMaterials() && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Lyna);
    this.addExecutor(
      ExecutorType.SpSummon,
      Goddess,
      () =>
        this.enemy.getMonsters().some((c) => c.attack > 3000) &&
        this.twoMaterials(),
    );
    this.addExecutor(ExecutorType.SpellSet, Book);
    this.addExecutor(ExecutorType.SpellSet, Reactivation);
    this.addExecutor(ExecutorType.SpellSet, Droplet);
    this.addExecutor(ExecutorType.SpellSet, Statue);
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  hangarReady() {
    return this.bot.hasInHand(Hangar) || this.bot.hasInSpellZone(Hangar);
  }

  present(card) {
    return (
      this.bot.hasInHand(card) ||
      this.bot.hasInMonstersZone(card) ||
      this.bot.hasInGraveyard(card)
    );
  }

  hasBoss() {
    return this.bot
      .getMonsters()
      .some((c) => c.isCode(ABC, XYZ, Regulus, Infinity));
  }

  twoMaterials() {
    const bodies = this.bot
      .getMonsters()
      .filter((c) => c.isCode(X, Y, Z, A, B, C, Head, Pilot, Gear));
    if (bodies.length < 2) {
      return false;
    }
    this.ai.selectMaterials(bodies);
    return true;
  }

  useUnion() {
    // Unequip for a body, resolve Y/Z on summon, and allow the graveyard triggers.
    // The generic equip ignition would immediately undo the field we just built.
    return (
      this.dynamicCard.location !== CardLocation.MonsterZone ||
      (this.dynamicCard.isCode(Y, Z) &&
        this.activateDescription === stringId(this.dynamicCard.id, 0))
    );
  }

  banishOrDestroy() {
    if (this.activateDescription === stringId(this.dynamicCard.id, 1)) {
      return (
        this.dynamicCard.id === XYZ &&
        this.dynamicCard.location === CardLocation.Grave
      );
    }
    const pick =
      orderBy(
        this.enemy.getMonsters(),
        down((c) => c.attack),
      )[0] ?? this.enemy.getSpells()[0];
    if (pick == null) {
      return false;
    }
    this.ai.selectCard(Head, Driver, C, A, B, Y, Z, Base, Hangar, Book);
    this.ai.selectNextCard(pick);
    return true;
  }

  useInfinity() {
    if (this.botDuel.currentChain.length > 0) {
      return this.botDuel.lastChainPlayer === 1;
    }
    const pick = orderBy(
      this.enemy.getMonsters().filter((c) => c.isAttack()),
      down((c) => c.attack),
    )[0];
    if (pick == null) {
      return false;
    }
    this.ai.selectCard(pick);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const effect = this.botDuel.currentChain.at(-1);
    if (
      effect?.controller !== 0 ||
      min > 1 ||
      max !== 1 ||
      cards.length === 0 ||
      cards.some((c) => c == null)
    ) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const deck = cards.some((c) => c.location === CardLocation.Deck);
    let order = null;
    if (effect.id === Activation) {
      order = [Head, X, B, A, C, Y];
    } else if (effect.id === Rotation || effect.id === Terraforming) {
      order = [
        this.hangarReady() ? Discolosseum : Hangar,
        71650854,
        Discolosseum,
      ];
    } else if (effect.id === X) {
      order = [B, Y, C, A, Z];
    } else if (effect.id === B && deck) {
      order = [
        this.bot.hasInMonstersZone(Gadget) && !this.present(Y)
          ? Y
          : !this.present(C)
            ? C
            : A,
        this.bot.hasInMonstersZone(Controller) && !this.present(Z) ? Z : C,
        Y,
        A,
        B,
        Z,
        Gear,
      ];
    } else if (effect.id === Hangar && deck && hint === 506) {
      order = [this.bot.hasInMonstersZone(Controller) ? Z : B, Y, A, C, Z];
    } else if ((effect.id === Hangar || effect.id === Reactivation) && deck) {
      order = [Driver, B, !this.present(A) ? A : C, C, A, Z];
    } else if (effect.id === Driver) {
      order = [!this.present(A) ? A : !this.present(C) ? C : B, B, Y, Z, C];
    } else if (effect.id === Gadget || effect.id === C || effect.id === Base) {
      order = [Y, Z, B, A, C, X];
    } else if (effect.id === Controller && deck) {
      order = [
        this.hangarReady() ? Reactivation : Hangar,
        Activation,
        Reactivation,
        Base,
      ];
    } else if (effect.id === Controller) {
      order = [Z, Y, C, A, B];
    } else if (effect.id === Y || effect.id === A) {
      order = [B, X, C, A, Z];
    } else if (effect.id === Z) {
      order = [Y, B, X, A, C];
    } else if (effect.id === Photon || effect.id === Soldier) {
      order = [Soldier];
    } else if (effect.id === Discolosseum) {
      order = [Regulus];
    } else if (effect.id === XYZ) {
      order = [ABC, XYZ];
    }
    if (order != null) {
      for (const id of order) {
        const pick = cards.find((c) => c.id === id);
        if (pick != null) {
          return [pick];
        }
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ChazzUnionExecutor;
