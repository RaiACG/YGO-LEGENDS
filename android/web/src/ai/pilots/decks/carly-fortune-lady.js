// How to play Carly Carmine - Fortune Lady.
import { Mausoleum } from "./dark-signer.js";
import { Prison } from "./dark-signer.js";
import { Reborn } from "./gx-zvillain.js";
import { SoulCharge } from "./gx-zvillain.js";
import {
  CardLocation,
  CardPosition,
  CardRace,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, groups, orderBy, up } from "../lists.js";
import { DarkSignerExecutor } from "./dark-signer.js";
const Past = 57869175;
const Light = 34471458;
const Water = 29088922;
const Fire = 71870152;
const Earth = 82971335;
const Wind = 82693917;
const Every = 70252926;
const Calling = 27895597;
const Future = 87902575;
const Aslla = 10875327;
const Vision = 91407982;
const Terraforming = 73628505;
const OneForOne = 2295440;
const Demise = 59750328;

export class CarlyFortuneLadyExecutor extends DarkSignerExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Vision, () => this.findStarter());
    this.addExecutor(
      ExecutorType.Activate,
      Future,
      () =>
        !this.futureLive &&
        this.bot.hasInHand(Light) &&
        !this.bot.hasInMonstersZone(Aslla) &&
        !(this.bot.hasInHand(Past) && this.canCall),
    );
    this.addExecutor(ExecutorType.Activate, OneForOne, () => this.fetchPast());
    this.addExecutor(ExecutorType.Summon, Light, () => this.futureLive);
    this.addExecutor(ExecutorType.Activate, Calling, () => this.callLady());
    this.addExecutor(ExecutorType.SpSummon, Every);
    this.addExecutor(ExecutorType.Activate, Past, () => this.reachSeven());
    this.addExecutor(
      ExecutorType.Summon,
      Past,
      () => !this.futureLive && (this.canCall || this.bodies(6) > 0),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Wind,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Mausoleum, () => {
      if (
        this.dynamicCard.location === CardLocation.Hand ||
        this.bot.lifePoints <= 1500 ||
        !this.bot.hasInHand(Earth) ||
        (this.bot.hasInHand(Past) && this.canCall)
      ) {
        return false;
      }
      this.ai.selectNumber(1000);
      this.ai.selectCard(Earth);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Water);
    this.addExecutor(ExecutorType.Summon, Fire, () => this.canCall);
    this.addExecutor(ExecutorType.Summon, Light, () => this.canCall);
    this.addExecutor(ExecutorType.Summon, Past, () => this.canCall);
    this.addExecutor(ExecutorType.Summon, Earth, () =>
      this.bot.getMonsters().some((m) => m.level < 4 && m.id !== Past),
    );
    this.addExecutor(ExecutorType.Activate, Light, () => {
      if (this.canCall || this.bot.hasInMonstersZone(Past)) {
        this.ai.selectCard(Earth, Fire, Water);
      } else {
        this.ai.selectCard(this.fireTarget ? Fire : Earth, Earth, Water);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Water);
    this.addExecutor(ExecutorType.Activate, Fire, () => this.aimAtMonster());
    this.addExecutor(ExecutorType.Activate, Wind);
    this.addExecutor(ExecutorType.Activate, Earth);
    this.addExecutor(ExecutorType.Activate, Every, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Wind, Fire, Light, Water, Earth, Past);
      } else {
        this.ai.selectYesNo(true);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Aslla);
    this.support();
    this.addExecutor(
      ExecutorType.Activate,
      Demise,
      () => this.bot.hand.length <= 3 && this.bot.deck.length >= 7,
    );
    // Keep an isolated small Lady out of Attack Position.
    this.addExecutor(ExecutorType.MonsterSet, () =>
      this.dynamicCard.isCode(Light, Past, Wind, Fire),
    );
  }

  get futureLive() {
    return this.bot.hasInSpellZone(Future, true, true);
  }

  get canCall() {
    return this.bot.hasInHand(Calling) || this.bot.hasInSpellZone(Calling);
  }

  get hasStarter() {
    return this.bot.hand.some((card) =>
      card.isCode(Light, Water, Wind, Fire, Past),
    );
  }

  get fireTarget() {
    return this.enemy
      .getMonsters()
      .some((m) => m.isFaceup() && m.attack > 0 && !m.isMonsterDangerous());
  }

  fetchPast() {
    if (this.bot.hasInMonstersZone(Past)) {
      return false;
    }
    // Save the Normal Summon for Light with Future Visions, or another Lady to tune.
    const withPartner = this.bot
      .getMonsters()
      .some((m) => m.isFaceup() && m.isCode(Water, Fire, Wind, Earth, Light));
    if (
      !withPartner &&
      !this.canCall &&
      !this.bot.hasInHand(Water) &&
      !(this.has(Future) && this.bot.hasInHand(Light))
    ) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand.filter(
        (m) =>
          m.hasType(CardType.Monster) &&
          (m.id !== Aslla ||
            (this.hasField() && (this.has(SoulCharge) || this.has(Reborn)))) &&
          (m.id !== Water ||
            this.canCall ||
            withPartner ||
            this.bot.hand.filter((x) => x.id === Water).length > 1) &&
          (m.id !== Light ||
            !this.has(Future) ||
            this.bot.hand.filter((x) => x.id === Light).length > 1),
      ),
      down((m) => this.bot.hand.filter((x) => x.id === m.id).length),
      up((m) => (m.isCode(Aslla, Past, Wind) ? 0 : 1)),
    )[0];
    if (cost == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(Past);
    return true;
  }

  findStarter() {
    if (this.dynamicCard.location !== CardLocation.Hand) {
      return true;
    }
    this.ai.selectYesNo(true);
    if (this.canCall) {
      this.ai.selectCard(this.futureLive ? Light : Past, Light, Water);
    } else if (
      this.hasStarter ||
      this.bot
        .getMonsters()
        .some(
          (m) =>
            m.isFaceup() && m.isCode(Past, Earth, Light, Fire, Water, Wind),
        )
    ) {
      this.ai.selectCard(Calling, Past, Light);
    } else if (this.has(Future)) {
      this.ai.selectCard(Light, Past);
    } else {
      this.ai.selectCard(Water, Wind, Past);
    }
    return true;
  }

  callLady() {
    if (this.bot.hasInMonstersZone(Past)) {
      this.ai.selectCard(Earth, Water, Fire);
    } else if (this.bodies(6) > 0) {
      this.ai.selectCard(Past, Water, Fire);
    } else if (this.fireTarget) {
      this.ai.selectCard(Fire, Water, Earth);
    } else {
      this.ai.selectCard(Water, Earth, Fire);
    }
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      hint === 501 &&
      min === 2 &&
      cards.length >= 2 &&
      cards.every((m) => m.location === CardLocation.Hand)
    ) {
      // Keep the first copy of a live pair. Soul Charge can recover a discarded monster.
      const keep = groups(cards, (m) => m.id).map((g) => g[0]);
      const haveBoss = this.bot.hasInHand(Aslla);
      const haveRevival =
        this.bot.hasInHand(Reborn) || this.bot.hasInHand(SoulCharge);
      return orderBy(
        cards,
        up((m) => {
          if (!keep.includes(m)) {
            return 0;
          }
          if (m.id === Aslla && haveRevival && !this.bot.hasInHand(Mausoleum)) {
            return 1;
          }
          if (m.id === Earth || m.id === Wind || m.id === Fire) {
            return 2;
          }
          if (
            m.isCode(Aslla, Mausoleum) &&
            haveBoss &&
            (this.has(Mausoleum) || this.bot.hasInHand(Terraforming))
          ) {
            return 10;
          }
          if (
            m.isCode(
              Vision,
              Calling,
              Past,
              Reborn,
              SoulCharge,
              Demise,
              55144522,
            )
          ) {
            return 9;
          }
          if (m.isCode(Prison, Future, Terraforming) && this.has(Mausoleum)) {
            return 3;
          }
          return 6;
        }),
      ).slice(0, 2);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  reachSeven() {
    if (this.activateDescription !== stringId(Past, 1)) {
      return true;
    }
    const partner = orderBy(
      this.bot
        .getMonsters()
        .filter(
          (c) => c.isFaceup() && c.isCode(Light, Fire, Water, Wind, Earth),
        ),
      down((c) => c.level),
    )[0];
    if (partner == null) {
      return false;
    }
    const gap = 7 - partner.level - this.dynamicCard.level;
    if (gap <= 0) {
      return false;
    }
    const banish = orderBy(
      this.bot.graveyard
        .concat(this.bot.hand)
        .filter((c) => c.hasRace(CardRace.Spellcaster)),
      up((c) => c.location !== CardLocation.Grave),
    ).slice(0, gap);
    if (banish.length < gap) {
      return false;
    }
    this.ai.selectCard(this.dynamicCard);
    this.ai.selectNextCard(banish);
    this.ai.selectOption(0);
    return true;
  }

  onSelectPosition(cardId, positions) {
    if (
      (cardId === Fire || cardId === Every || cardId === Earth) &&
      positions.includes(CardPosition.FaceUpAttack)
    ) {
      return CardPosition.FaceUpAttack;
    }
    return super.onSelectPosition(cardId, positions);
  }
}

export default CarlyFortuneLadyExecutor;
