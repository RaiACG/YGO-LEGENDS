// How to play Dr. Faker - Heart-eartH.
import { Charity } from "./gx-zvillain.js";
import { prefer } from "./gx-zvillain.js";
import { CardLocation, CardPosition, ExecutorType } from "../constants.js";
import { down, orderBy, sum } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Ogre = 18698739;
const Lord = 44682448;
const Golem = 28968609;
const Slayer = 35595518;
const Heart = 23998625;
const Dragon = 97403510;
const Draglubion = 28400508;
const Hope = 63767246;
const Doom = 90126061;
const Fortress = 50449881;
const Numeron = 57314798;
const Imsety = 84941194;
const Hapi = 47330808;
const Duamutef = 11335209;
const Falcon = 74725513;
const Sarcophagus = 16528181;
const Walls = 26984177;

export class FakerHeartEarthExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Heart);
    this.addExecutor(
      ExecutorType.Activate,
      Dragon,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Hope, () => this.opposingChain);
    this.addExecutor(ExecutorType.Activate, Ogre);
    this.addExecutor(ExecutorType.SpSummon, Slayer);
    this.addExecutor(
      ExecutorType.Activate,
      Slayer,
      () => this.enemy.getSpellCount() > 0 && this.bot.hand.length > 1,
    );
    this.addExecutor(ExecutorType.Activate, Imsety);
    this.addExecutor(
      ExecutorType.Activate,
      Walls,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Walls),
    );
    this.addExecutor(ExecutorType.Activate, Sarcophagus, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInSpellZone(Sarcophagus)
        : this.bot
            .getMonsters()
            .filter((c) => c.isCode(Imsety, Hapi, Duamutef, Falcon)).length +
            this.bot.graveyard.filter((c) =>
              c.isCode(Imsety, Hapi, Duamutef, Falcon),
            ).length <
            2 || this.enemy.battlingMonster != null,
    );
    for (const horus of [Imsety, Hapi, Duamutef, Falcon]) {
      this.addExecutor(ExecutorType.SpSummon, horus);
      if (horus !== Imsety) {
        this.addExecutor(ExecutorType.Activate, horus);
      }
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Lord,
      () =>
        this.bot.lifePoints > 2400 &&
        (this.bodies(5) > 0 ||
          this.bot.hasInHand(Golem) ||
          this.bot.hand.filter((c) => c.id === Lord).length > 1),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Golem,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        (this.dynamicCard.location === CardLocation.Grave
          ? this.bot.hasInMonstersZone(Heart)
          : this.enemy.getFieldCount() > 0),
    );
    this.addExecutor(ExecutorType.SpSummon, Heart);
    this.addExecutor(ExecutorType.SpSummon, Doom);
    this.addExecutor(ExecutorType.Activate, Doom);
    this.addExecutor(ExecutorType.SpSummon, Fortress);
    this.addExecutor(ExecutorType.Activate, Fortress, () => this.attackingTurn);
    // Draglubion also reaches Number 92 before an empty Number 53 can be destroyed.
    this.addExecutor(
      ExecutorType.SpSummon,
      Draglubion,
      () =>
        !this.bot.hasInMonstersZone(Dragon) &&
        !this.bot.hasInMonstersZone(Draglubion),
    );
    this.addExecutor(ExecutorType.SpSummon, Hope);
    this.addExecutor(
      ExecutorType.Activate,
      Draglubion,
      () =>
        !this.bot.hasInMonstersZone(Dragon) &&
        (!this.attackingTurn ||
          (this.enemy.getMonsterCount() > 0 &&
            sum(this.bot.getMonsters(), (c) => c.attack) <
              this.enemy.lifePoints)),
    );
    this.addExecutor(ExecutorType.Activate, Numeron);
    this.support();
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        this.actor === Draglubion &&
        cards.every(
          (c) =>
            c.location === CardLocation.Extra ||
            c.location === CardLocation.Grave,
        )
      ) {
        return prefer(cards, min, Dragon, Doom, Hope, Numeron);
      }
      if (this.actor === Golem && cards.some((c) => c.controller === 1)) {
        return orderBy(
          cards,
          down((c) => c.controller === 1),
          down((c) => c.attack),
        ).slice(0, min);
      }
      if (
        this.actor === Charity ||
        (cards.every((c) => c.location === CardLocation.Hand) &&
          (this.actor === Imsety ||
            this.actor === Walls ||
            this.actor === Sarcophagus ||
            this.actor === Slayer))
      ) {
        return prefer(
          cards,
          min,
          Duamutef,
          Hapi,
          Falcon,
          Golem,
          Lord,
          Walls,
          Imsety,
        );
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Walls) {
          return prefer(cards, min, Imsety, Hapi);
        }
        if (this.actor === Sarcophagus) {
          return prefer(
            cards,
            min,
            !this.bot.hasInGraveyard(Imsety) && !this.has(Imsety)
              ? Imsety
              : Hapi,
            Duamutef,
            Falcon,
          );
        }
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  onSelectPosition(cardId, positions) {
    if (cardId === Dragon && positions.includes(CardPosition.FaceUpAttack)) {
      return CardPosition.FaceUpAttack;
    }
    return super.onSelectPosition(cardId, positions);
  }

  reposition() {
    return this.dynamicCard.id === Dragon && !this.dynamicCard.isDisabled()
      ? this.dynamicCard.isDefense()
      : super.reposition();
  }

  onSelectAttackTarget(attacker, defenders) {
    if (attacker.id === Dragon && !attacker.isDisabled()) {
      const target = orderBy(
        defenders.filter((c) => c.isFaceup() && c.getDefensePower() > 0),
        down((c) => c.getDefensePower()),
      )[0];
      if (target != null) {
        return this.ai.attack(attacker, target);
      }
    }
    return super.onSelectAttackTarget(attacker, defenders);
  }
}

export default FakerHeartEarthExecutor;
