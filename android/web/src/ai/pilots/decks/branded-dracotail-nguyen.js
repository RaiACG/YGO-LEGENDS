// How to play Branded Dracotail - Nguyen.
import { CardLocation, CardType, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Lukias = 75003700;
const Faimena = 1498449;
const Mululu = 7375867;
const Phryxul = 84477320;
const Pan = 44482554;
const Urgula = 70871153;
const Arthalion = 33760966;
const Gulamel = 79755671;
const Ketu = 6153210;
const Rahu = 32548318;
const Sting = 80208225;
const Flame = 5431722;
const Albaz = 68468459;
const FireAlbaz = 73819701;
const BrandedFusion = 44362883;
const Opening = 36637374;
const HighSpirits = 29948294;
const Aluber = 62962630;
const Quem = 45883110;
const Cartesia = 95515789;
const Ecclesia = 55273560;
const Dogmatika = 60303688;
const Granguignol = 24915933;
const Lubellion = 70534340;
const Mirrorjade = 44146295;
const Titaniklad = 41373230;
const Rindbrumm = 51409648;
const Secreterion = 89851827;
const Fallen = 30271097;
const Fuwalos = 42141493;
const Droll = 94145021;
const MysticalSpaceTyphoon = 5318639;
const EvenlyMatched = 15693423;
const EcclesiaDragon = 78397661;
function pick(cards, count, ...priority) {
  return orderBy(
    cards,
    up((c) => {
      const i = priority.indexOf(c.id);
      return i < 0 ? priority.length : i;
    }),
  ).slice(0, count);
}
const SilentLinks = [14558127, 59438930, Fuwalos, Droll, Gulamel];

export class BrandedDracotailNguyenExecutor extends DefaultExecutor {
  usedFuwalos = false;
  usedDroll = false;
  mirrorjadeLink = -1;
  ecclesiaDragonTargets = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      59438930,
      () => this.opponentChain() && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () => this.botDuel.player === 1 && !this.usedFuwalos,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1 && !this.usedDroll,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Flame,
      () =>
        this.opponentChain() &&
        this.botDuel.currentChain.at(-1).hasType(CardType.Spell),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Sting,
      () =>
        this.enemy.graveyard.length > 0 &&
        (this.opponentChain() ||
          (this.botDuel.player === 0 && this.enemy.graveyard.length > 2)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mirrorjade,
      () =>
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Gulamel,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, BrandedFusion);
    this.addExecutor(ExecutorType.Activate, Ketu);
    this.addExecutor(ExecutorType.Summon, Lukias);
    this.addExecutor(ExecutorType.Activate, Lukias);
    this.addExecutor(ExecutorType.Activate, Opening);
    this.addExecutor(ExecutorType.Summon, Aluber);
    this.addExecutor(ExecutorType.Activate, Aluber);
    this.addExecutor(ExecutorType.Activate, Rahu);
    this.addExecutor(
      ExecutorType.Activate,
      Faimena,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        ((this.botDuel.player === 0 || this.enemy.getMonsterCount() > 0) &&
          this.bot.hand.filter((c) => c.hasType(CardType.Monster)).length >= 2),
    );
    this.addExecutor(ExecutorType.Summon, Mululu);
    this.addExecutor(ExecutorType.Activate, Mululu);
    this.addExecutor(ExecutorType.Activate, Arthalion);
    this.addExecutor(ExecutorType.Activate, Secreterion);
    this.addExecutor(ExecutorType.Activate, Pan);
    this.addExecutor(ExecutorType.Activate, Urgula);
    this.addExecutor(ExecutorType.Activate, Phryxul);
    this.addExecutor(ExecutorType.Summon, Phryxul, () =>
      this.bot.graveyard.some((c) =>
        c.isCode(Lukias, Mululu, Faimena, Pan, Urgula),
      ),
    );
    this.addExecutor(ExecutorType.Activate, Lubellion);
    this.addExecutor(
      ExecutorType.Activate,
      Fallen,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, HighSpirits);
    this.addExecutor(ExecutorType.Summon, Quem);
    this.addExecutor(ExecutorType.Activate, Quem);
    this.addExecutor(ExecutorType.Summon, Cartesia);
    this.addExecutor(ExecutorType.SpSummon, Cartesia);
    this.addExecutor(ExecutorType.Activate, Cartesia);
    // Fallen of the White Dragon + Incredible Ecclesia: ranked players Synchro Summoned Ecclesia and the Dark Dragon
    // next in 206 of 655 training openings (67% won; 38 later, 74%), and only tributed Ecclesia in 45 (58%).
    this.addExecutor(ExecutorType.SpSummon, EcclesiaDragon, () =>
      this.summonEcclesiaDragon(),
    );
    this.addExecutor(ExecutorType.SpSummon, Ecclesia);
    this.addExecutor(ExecutorType.Activate, Ecclesia);
    this.addExecutor(ExecutorType.Activate, FireAlbaz);
    this.addExecutor(ExecutorType.Activate, EcclesiaDragon, () =>
      this.ecclesiaDragonEffect(),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Albaz,
      () => this.enemy.getMonsterCount() > 0 && this.bot.hand.length > 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Albaz,
      () => this.enemy.getMonsterCount() > 0,
    );
    for (const id of [
      Granguignol,
      Titaniklad,
      Rindbrumm,
      76666602,
      Dogmatika,
    ]) {
      this.addExecutor(ExecutorType.Activate, id);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Dogmatika,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Dogmatika,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Flame, Sting, Fallen, HighSpirits, Opening) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  onNewTurn() {
    this.usedDroll = this.usedFuwalos = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      if (card.id === Droll) {
        this.usedDroll = true;
      }
      if (card.id === Fuwalos) {
        this.usedFuwalos = true;
      }
    }
    this.ecclesiaDragonTargets = false;
    if (
      player === 0 &&
      card != null &&
      card.id === Mirrorjade &&
      card.location === CardLocation.MonsterZone
    ) {
      this.mirrorjadeLink = this.botDuel.currentChain.length;
    }
    super.onChaining(player, card);
  }

  onChainEnd() {
    this.mirrorjadeLink = -1;
    super.onChainEnd();
  }

  isMirrorjadeBanish(cards, min, max, hint) {
    if (
      this.mirrorjadeLink < 0 ||
      this.mirrorjadeLink >= this.botDuel.currentChain.length ||
      hint !== 503 ||
      min !== 1 ||
      max !== 1 ||
      cards.some((c) => c.location !== CardLocation.MonsterZone)
    ) {
      return false;
    }
    // The stock client exposes no resolving-link index. Inspect higher cards after the
    // public board refresh, since the ID of a newly flipped Trap can be hidden at activation.
    for (
      let i = this.mirrorjadeLink + 1;
      i < this.botDuel.currentChain.length;
      i++
    ) {
      const higher = this.botDuel.currentChain[i];
      if (higher == null) {
        return false;
      }
      if (
        higher.id === EvenlyMatched &&
        cards.some((c) => c.controller === 1)
      ) {
        continue;
      }
      // An opposing Evenly only asks us to choose among our own cards.
      if (!higher.isCode(MysticalSpaceTyphoon, Fallen, Rindbrumm)) {
        return false;
      }
    }
    return true;
  }

  hand(id) {
    return this.bot.hand.some((c) => c != null && c.id === id);
  }

  field(id) {
    return this.bot.monsterZone.some((c) => c != null && c.id === id);
  }

  grave(id) {
    return this.bot.graveyard.some((c) => c != null && c.id === id);
  }

  actor() {
    // The client keeps resolved links in CurrentChain until the chain ends and never reports the resolving
    // link. Opposing responses stacked above our effect (Mulcharmy, Ghost Ogre, Kuriboh, Droll) and our own
    // Gulamel resolve without asking us anything, so a prompt belongs to our highest link that can ask for one.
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

  summonEcclesiaDragon() {
    const tuner = this.bot
      .getMonsters()
      .find((c) => c.isFaceup() && c.isCode(Ecclesia));
    const other = this.bot
      .getMonsters()
      .find((c) => c.isFaceup() && c.isCode(FireAlbaz, Albaz));
    if (tuner == null || other == null) {
      return false;
    }
    this.ai.selectMaterials([tuner, other]);
    return true;
  }

  ecclesiaDragonEffect() {
    if (this.dynamicCard.location !== CardLocation.Grave) {
      return true;
    }
    // Shuffle back an opposing card, never one of ours.
    if (this.enemy.getFieldCount() === 0) {
      return false;
    }
    this.ecclesiaDragonTargets = true;
    return true;
  }

  opponentChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const a = this.actor(),
      n = Math.max(1, min);
    if (
      this.ecclesiaDragonTargets &&
      cards.some(
        (c) =>
          c.controller === 1 &&
          (c.location === CardLocation.MonsterZone ||
            c.location === CardLocation.SpellZone),
      )
    ) {
      return orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.location === CardLocation.MonsterZone),
        down((c) => c.attack),
      ).slice(0, n);
    }
    if (
      a === FireAlbaz &&
      hint === 509 &&
      cards.some((c) => c.isCode(Ecclesia))
    ) {
      return pick(cards, n, Ecclesia, Dogmatika);
    }
    if (
      a === EcclesiaDragon &&
      hint === 509 &&
      cards.every(
        (c) =>
          c.location === CardLocation.Deck || c.location === CardLocation.Grave,
      )
    ) {
      return pick(cards, n, Cartesia, Quem, FireAlbaz, Albaz);
    }
    // Once Rahu can finish, an extra Dracotail can still earn its material effect.
    // Preserve the remaining hand when none of those materials is offered.
    if (
      a === Rahu &&
      hint === 511 &&
      cancelable &&
      min === 0 &&
      max === 1 &&
      cards.every((c) => c.location === CardLocation.Hand)
    ) {
      cards = cards.filter((c) =>
        c.isCode(Pan, Urgula, Phryxul, Mululu, Lukias, Faimena),
      );
      if (cards.length === 0) {
        return cards;
      }
    }
    const extra = cards.every((c) => c.location === CardLocation.Extra);
    if (extra && (a === Faimena || a === Mululu || a === Rahu || a === Ketu)) {
      return pick(
        cards,
        n,
        !this.field(Arthalion) ? Arthalion : 0,
        Gulamel,
        Arthalion,
      );
    }
    if (extra && a === BrandedFusion) {
      return pick(cards, n, Lubellion, Rindbrumm, Titaniklad);
    }
    if (extra && a === Lubellion) {
      return pick(cards, n, Mirrorjade, Granguignol);
    }
    if (extra && a === Cartesia) {
      return pick(cards, n, Granguignol, Arthalion, Gulamel);
    }
    if (extra && (a === Fallen || a === Mirrorjade)) {
      return pick(cards, n, Titaniklad, Rindbrumm, Granguignol);
    }
    if (
      a === Arthalion &&
      cards.some((c) => c.controller === 1 || c.location === CardLocation.Grave)
    ) {
      const good = orderBy(
        cards.filter(
          (c) =>
            c.controller === 1 &&
            (c.location === CardLocation.MonsterZone ||
              c.location === CardLocation.SpellZone),
        ),
        down((c) => c.attack),
      );
      good.push(
        ...orderBy(
          cards.filter(
            (c) =>
              c.controller === 0 &&
              c.location === CardLocation.Grave &&
              !c.hasType(CardType.Fusion),
          ),
          down((c) => c.id === Faimena),
          down((c) => c.id === Lukias),
        ),
      );
      if (good.length >= min) {
        return good.slice(0, max);
      }
      if (min === 0) {
        return [];
      }
    }
    // Mirrorjade chooses a monster when its non-targeting banish resolves.
    if (this.isMirrorjadeBanish(cards, min, max, hint)) {
      this.mirrorjadeLink = -1;
      const enemies = orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      );
      if (enemies.length >= n) {
        return enemies.slice(0, n);
      }
      // Opposing monsters can leave the field higher on this chain. Resolution is still mandatory.
      return orderBy(
        cards,
        up((c) => c.id === Mirrorjade),
        up((c) => c.attack),
      ).slice(0, n);
    }
    if (
      (a === Mirrorjade ||
        a === Pan ||
        a === Urgula ||
        a === Gulamel ||
        a === Fallen ||
        a === Mululu) &&
      cards.some((c) => c.controller === 1) &&
      (hint === 502 || hint === 512 || hint === 533 || hint === 504)
    ) {
      return orderBy(
        cards,
        down((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(0, n);
    }
    if (hint === 506 && (a === Ketu || a === Lukias || a === Urgula)) {
      return pick(
        cards,
        n,
        !this.hand(Faimena) ? Faimena : 0,
        !this.hand(Lukias) && !this.field(Lukias) ? Lukias : 0,
        Mululu,
        Pan,
        Urgula,
      );
    }
    if (
      cards.every((c) => c.location === CardLocation.Deck) &&
      cards.every((c) => c.hasType(CardType.Spell) || c.hasType(CardType.Trap))
    ) {
      return pick(
        cards,
        n,
        a === Aluber ? BrandedFusion : 0,
        !this.hand(Rahu) && !this.bot.hasInSpellZone(Rahu) ? Rahu : 0,
        !this.bot.hasInSpellZone(Flame) ? Flame : 0,
        Sting,
        Ketu,
        Fallen,
      );
    }
    if (cards.every((c) => c.location === CardLocation.Deck) && a === Opening) {
      return pick(cards, n, Aluber);
    }
    if (hint === 511 || hint === 500 || hint === 501) {
      if (a === BrandedFusion) {
        return pick(
          cards,
          n,
          Albaz,
          this.hand(Aluber) ? Aluber : 0,
          Phryxul,
          Aluber,
        );
      }
      if (a === Lubellion) {
        return pick(cards, n, Albaz, Lubellion);
      }
      if (
        a === Faimena ||
        a === Mululu ||
        a === Rahu ||
        a === Ketu ||
        a === Cartesia
      ) {
        return pick(
          cards,
          n,
          this.enemy.getMonsterCount() > 0 ? Pan : 0,
          this.enemy.getSpellCountWithoutField() > 0 ? Urgula : 0,
          Mululu,
          Lukias,
          Phryxul,
          Pan,
          Urgula,
          Aluber,
          FireAlbaz,
          Fuwalos,
          14558127,
        );
      }
    }
    if (
      a === Secreterion &&
      cards.every((c) => c.location === CardLocation.Grave)
    ) {
      return pick(
        cards,
        n,
        Lukias,
        Phryxul,
        Mululu,
        Cartesia,
        Aluber,
        Quem,
        FireAlbaz,
        Albaz,
      );
    }
    if (a === Quem && cards.every((c) => c.location === CardLocation.Deck)) {
      return pick(cards, n, Albaz, FireAlbaz);
    }
    if (a === Phryxul && cards.some((c) => c.location === CardLocation.Grave)) {
      return pick(cards, n, Lukias, Faimena, Mululu);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default BrandedDracotailNguyenExecutor;
