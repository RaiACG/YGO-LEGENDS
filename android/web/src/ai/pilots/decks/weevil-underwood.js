// How to play Weevil Underwood - Great Moth and Insect Queen.
import {
  CardLocation,
  CardRace,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Eclosion = 38578076;
const Moth = 48579379;
const Queen = 41456841;
const Parasite = 14457896;
const Cocoon = 77840540;
const Armor = 3084730;
const Goki = 17535764;
const Knight = 35052053;
const Park = 58012707;
const Resonance = 96938986;
const Dozer = 76039636;
const Antlion = 39078434;
const Almiraj = 60303245;
const GreatInsect = 87804747;
const Pico = 97273514;

export class WeevilUnderwoodExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 23434538, () =>
      this.defaultMaxxC(),
    );
    this.addExecutor(ExecutorType.Activate, Eclosion);
    this.addExecutor(ExecutorType.Activate, Queen, () => this.ruleHive());
    this.addExecutor(ExecutorType.Activate, Goki, () => {
      this.ai.selectCard(Knight, Resonance);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Resonance, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(
          this.bot.hasInHand(Eclosion) ? Dozer : Eclosion,
          Dozer,
          Queen,
        );
      } else {
        this.ai.selectCard(Goki, Armor, Knight);
      }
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
      () => this.bot.deck.length > 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      73628505,
      () => !this.bot.hasInHand(Park) && !this.bot.hasInSpellZone(Park),
    );
    this.addExecutor(ExecutorType.Activate, Park, () => this.useBallpark());
    this.addExecutor(
      ExecutorType.Activate,
      GreatInsect,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      this.ai.selectCard(Goki, Armor, Knight);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Eclosion);
    this.addExecutor(ExecutorType.Activate, Parasite, () =>
      this.equipParasite(),
    );
    this.addExecutor(ExecutorType.Activate, Cocoon, () => this.evolve());
    this.addExecutor(ExecutorType.Activate, Antlion, () => this.ambush());
    this.addExecutor(ExecutorType.Summon, Antlion, () => this.hasCocoon);
    this.addExecutor(ExecutorType.Summon, Resonance);
    this.addExecutor(ExecutorType.Summon, Goki);
    this.addExecutor(ExecutorType.Summon, Knight);
    this.addExecutor(ExecutorType.Summon, Antlion);
    this.addExecutor(ExecutorType.Activate, Armor, () => this.equipArmor());
    this.addExecutor(ExecutorType.SpSummon, Almiraj, () => {
      const material = this.bot
        .getMonsters()
        .find((c) => c.isCode(Goki, Resonance) && c.isFaceup());
      if (
        material == null ||
        (this.hasCocoon && material.equipCards.length > 0)
      ) {
        return false;
      }
      this.ai.selectMaterials(material);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Dozer, () => !this.canEclose);
    this.addExecutor(ExecutorType.Activate, Dozer);
    this.addExecutor(ExecutorType.SpSummon, Pico, () => this.linkInsects());
    this.addExecutor(ExecutorType.Activate, Pico, () => this.equipFromDeck());
    this.addExecutor(ExecutorType.SpSummon, GreatInsect, () => {
      const body = orderBy(
        this.bot
          .getMonsters()
          .filter(
            (c) =>
              c.isFaceup() &&
              c.defense >= 2000 &&
              c.equipCards.length > 0 &&
              !c.isCode(Queen, Moth, Eclosion),
          ),
        up((c) => c.attack),
      )[0];
      if (body == null) {
        return false;
      }
      this.ai.selectCard(body);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpellSet,
      Cocoon,
      () => !this.bot.hasInSpellZone(Cocoon),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get hasCocoon() {
    return this.bot.hasInHand(Cocoon) || this.bot.hasInSpellZone(Cocoon);
  }

  get canEclose() {
    return (
      this.bot.hasInHand(Eclosion) &&
      this.bot.getGraveyardMonsters().filter((c) => c.hasRace(CardRace.Insect))
        .length >= 6
    );
  }

  get firstBoss() {
    return this.enemy.getFieldCount() > 0 ? Eclosion : Queen;
  }

  ruleHive() {
    if (this.activateDescription !== stringId(Queen, 0)) {
      return true;
    }
    const tribute = orderBy(
      this.bot.getMonsters().filter((c) => c.attack <= 1000 && c.id !== Queen),
      up((c) => c.attack),
    )[0];
    if (
      tribute == null ||
      !this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && c.attack < this.dynamicCard.attack)
    ) {
      return false;
    }
    this.ai.selectCard(tribute);
    return true;
  }

  equipParasite() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      this.ai.selectCard(this.firstBoss, Eclosion, Queen, Moth, Dozer);
      return true;
    }
    const victim = orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup() && !c.isDisabled()),
      down((c) => c.attack),
    )[0];
    if (
      victim == null ||
      (!this.hasCocoon &&
        this.botDuel.player === 0 &&
        this.botDuel.lastChainPlayer !== 1)
    ) {
      return false;
    }
    this.ai.selectCard(victim);
    return true;
  }

  evolve() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      if (this.canEclose || this.bot.deck.length <= 1) {
        return false;
      }
      this.ai.selectCard(Moth, Queen, Eclosion, Knight, Parasite, Resonance);
      return true;
    }
    // Parasite turns the opposing monster into a valid tribute. Leave the equipped
    // monster for the next chain if the equip itself is still resolving.
    if (
      this.botDuel.currentChain.some(
        (c) => c != null && c.isCode(Parasite, Armor),
      )
    ) {
      return false;
    }
    return (
      this.enemy.getMonsters().some((c) => c.equipCards.length > 0) ||
      this.bot
        .getMonsters()
        .some(
          (c) =>
            c.equipCards.length > 0 &&
            !c.isCode(Queen, Eclosion, Moth, GreatInsect),
        )
    );
  }

  equipArmor() {
    const host = orderBy(
      this.bot
        .getMonsters()
        .filter(
          (c) =>
            c.isFaceup() &&
            c.hasRace(CardRace.Insect) &&
            c.equipCards.length === 0,
        ),
      up((c) => (this.hasCocoon ? c.attack : -c.attack)),
    )[0];
    if (host == null) {
      return false;
    }
    this.ai.selectCard(host);
    return true;
  }

  useBallpark() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.bot.hasInSpellZone(Park);
    }
    // The damage calculation prompt can carry generic description 221.
    // The separate GY revival is also legal outside the Battle Phase.
    if (
      this.activateDescription === stringId(Park, 2) ||
      this.botDuel.phase < DuelPhase.BattleStart ||
      this.botDuel.phase >= DuelPhase.Main2
    ) {
      return true;
    }
    if (this.botDuel.player === 0) {
      return false;
    }
    this.ai.selectCard(Knight, Goki);
    return true;
  }

  ambush() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    if (this.activateDescription === stringId(Antlion, 1)) {
      this.ai.selectCard(Parasite, Resonance, Goki, Armor);
      return true;
    }
    const cost = this.bot
      .getSpells()
      .find((c) => c.id === Armor || c.id === Parasite);
    const enemy = this.util.getBestEnemyCard();
    if (cost == null || enemy == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(enemy);
    return true;
  }

  linkInsects() {
    if (this.bot.getMonsterCount() < 3 || this.bot.hand.length === 0) {
      return false;
    }
    const pair = orderBy(
      this.bot
        .getMonsters()
        .filter((c) => c.isFaceup() && c.isCode(Resonance, Goki, Antlion)),
      up((c) => c.attack),
    ).slice(0, 2);
    if (pair.length < 2) {
      return false;
    }
    this.ai.selectMaterials(pair);
    return true;
  }

  equipFromDeck() {
    if (this.activateDescription === stringId(Pico, 1)) {
      return !this.bot.hasInHand(Eclosion) && !this.bot.hasInHand(Dozer);
    }
    const body = this.bot.getMonsters().find((c) => c.id === Knight);
    if (body == null || this.bot.hand.length === 0) {
      return false;
    }
    this.ai.selectCard(Goki, Armor, Moth, Knight);
    this.ai.selectNextCard(body);
    this.ai.selectNextCard(Parasite, Resonance);
    return true;
  }

  onSelectYesNo(desc) {
    if (
      desc === stringId(Goki, 1) ||
      desc === stringId(Eclosion, 2) ||
      desc === stringId(Park, 1)
    ) {
      return true;
    }
    if (desc === stringId(Goki, 2)) {
      return this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && c.attack >= 1900);
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length !== 0 && cards.every((c) => c != null)) {
      if (hint === 500 && max === 1 && cards.some((c) => c.controller === 1)) {
        return orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => c.attack),
        ).slice(0, 1);
      }
      if (
        hint === 509 &&
        max === 1 &&
        cards.every((c) => c.location === CardLocation.Deck) &&
        cards.some((c) => c.isCode(Eclosion, Queen, Moth))
      ) {
        return orderBy(
          cards,
          down((c) => c.id === this.firstBoss),
          down((c) => c.attack),
        ).slice(0, 1);
      }
      if (hint === 509 && cards.every((c) => c.id === Knight)) {
        return cards.slice(0, max);
      }
      if (
        hint === 501 &&
        min === 2 &&
        cards.every(
          (c) => c.controller === 0 && c.location === CardLocation.Hand,
        )
      ) {
        return orderBy(
          cards,
          up((c) =>
            c.id === Goki
              ? 0
              : c.id === Armor
                ? 1
                : c.id === Knight
                  ? 2
                  : c.id === Moth
                    ? 3
                    : c.isCode(Eclosion, Parasite, Cocoon)
                      ? 8
                      : 4,
          ),
        ).slice(0, min);
      }
      if (
        hint === 503 &&
        cards.every((c) => c.location === CardLocation.Grave)
      ) {
        return orderBy(
          cards,
          down((c) => c.id === Resonance),
          up((c) => c.id === Knight),
        ).slice(0, min);
      }
      if (hint === 502 && cards.some((c) => c.controller === 1) && max === 1) {
        return orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => c.attack),
        ).slice(0, 1);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default WeevilUnderwoodExecutor;
