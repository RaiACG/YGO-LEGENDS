// How to play Genesys Ashtra Blitzclique - Dahl, Genesys Invoked Blitzclique - Flores, Genesys Blitzclique - Vanden Heuvel.
import {
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, groups, orderBy } from "../lists.js";
const Grain = 84401954;
const Surge = 22912101;
const Whisker = 85523502;
const Crackle = 58916810;
const Emi = 11895663;
const Alternator = 59921227;
const Breakaway = 64049762;
const Steppleader = 433377;
const Overvolt = 30945251;
const Coulomb = 37654623;
const Stroke = 23526128;
const Apple = 7925734;
const Trooper = 7736719;
const Urania = 18738846;
const Akasuna = 38331244;
const Domain = 37839434;
const Susanoo = 17020474;
const Lava = 102380;
const Kaiju = 48770333;
const Mst = 5318639;
const Ogre = 59438930;
const Meister = 63845230;
const PairBear = 21501961;
const Popperup = 11481610;
const Boxfish = 48882106;
const Bastion = 28904860;
const Enlisted = 81797573;
const Mikumari = 43419178;
const Wolf = 41924516;
const Crocodragon = 87188910;
const Hagoita = 21516908;
const Zapper = 92744676;
const Vengeance = 79415624;
const Destroy = 502;
const ToGrave = 504;
const ToDeck = 505;
const Special = 509;
function isBlitzMonster(c) {
  return c.isCode(Grain, Surge, Whisker, Crackle, Emi);
}
function first(offered, ...ids) {
  for (const id of ids) {
    const c = offered.find((o) => o.id === id);
    if (c != null) {
      return c;
    }
  }
  return null;
}

export class GenesysBlitzcliqueExecutor extends DefaultExecutor {
  pendingMode = 0;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Stroke, () => this.useStroke());
    this.addExecutor(ExecutorType.Activate, Whisker, () => this.useWhisker());
    this.addExecutor(
      ExecutorType.Activate,
      Crackle,
      () => this.dynamicCard.location !== CardLocation.Hand || this.enemyChain,
    );
    this.addExecutor(ExecutorType.Activate, Ogre, () => this.enemyChain);
    this.addExecutor(ExecutorType.Activate, Meister, () => this.enemyChain);
    this.addExecutor(ExecutorType.Activate, Domain, () => this.useDomain());
    this.addExecutor(ExecutorType.Activate, Akasuna, () => this.useAkasuna());
    this.addExecutor(ExecutorType.Activate, Boxfish, () => this.useBoxfish());
    this.addExecutor(ExecutorType.Activate, Apple);
    this.addExecutor(
      ExecutorType.SpSummon,
      Lava,
      () => this.enemy.getMonsterCount() >= 2,
    );
    this.addExecutor(ExecutorType.SpSummon, Kaiju, () =>
      this.enemy
        .getMonsters()
        .some(
          (c) =>
            c.isFaceup() &&
            (c.attack >= 2500 ||
              c.hasType(CardType.Fusion) ||
              c.hasType(CardType.Synchro) ||
              c.hasType(CardType.Xyz)),
        ),
    );
    this.addExecutor(
      ExecutorType.Activate,
      PairBear,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Mst, () => this.useMst());
    this.addExecutor(ExecutorType.Activate, Surge, () => this.useSurge());
    this.addExecutor(ExecutorType.Activate, Grain, () => this.useGrain());
    this.addExecutor(ExecutorType.Activate, Emi, () => this.useEmi());
    this.addExecutor(ExecutorType.Activate, Breakaway, () =>
      this.useBreakaway(),
    );
    this.addExecutor(ExecutorType.Activate, Coulomb, () => this.useCoulomb());
    this.addExecutor(ExecutorType.Activate, Alternator, () =>
      this.useAlternator(),
    );
    this.addExecutor(ExecutorType.Activate, Steppleader, () =>
      this.useSteppleader(),
    );
    this.addExecutor(ExecutorType.Activate, Overvolt, () => this.useOvervolt());
    this.addExecutor(ExecutorType.Activate, Popperup, () => this.usePopperup());
    this.addExecutor(ExecutorType.Activate, Trooper);
    this.addExecutor(ExecutorType.Activate, Urania);
    this.addExecutor(
      ExecutorType.SpSummon,
      Urania,
      () =>
        this.enemy.getMonsters().some((c) => c.isFaceup() && !c.isDisabled()) &&
        this.bot.getMonsters().some((c) => c.isFaceup() && !c.isCode(Whisker)),
    );
    this.addExecutor(ExecutorType.SpSummon, Akasuna);
    this.addExecutor(ExecutorType.Activate, Susanoo);
    this.addExecutor(ExecutorType.Activate, Mikumari);
    this.addExecutor(
      ExecutorType.Activate,
      Enlisted,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Bastion,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Wolf, () =>
      this.enemy.getMonsters().some((c) => c.isFaceup()),
    );
    this.addExecutor(ExecutorType.Activate, Vengeance, () => this.enemyChain);
    this.addExecutor(
      ExecutorType.Activate,
      Crocodragon,
      () => !this.enemyChain || this.bot.hand.length >= 3,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Susanoo,
      () =>
        this.bot.getGraveyardTraps().length > 0 &&
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Mikumari,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Bastion,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Enlisted,
      () => this.enemy.getMonsterCount() > 0 && this.bot.hasInExtra(Bastion),
    );
    this.addExecutor(ExecutorType.SpSummon, Wolf);
    this.addExecutor(ExecutorType.SpSummon, Crocodragon);
    this.addExecutor(ExecutorType.SpSummon, Zapper);
    this.addExecutor(ExecutorType.SpSummon, Hagoita);
    this.addExecutor(ExecutorType.SpSummon, Boxfish);
    this.addExecutor(ExecutorType.Summon, Trooper);
    this.addExecutor(ExecutorType.Summon, Surge);
    this.addExecutor(ExecutorType.Summon, Grain);
    this.addExecutor(ExecutorType.Summon, Emi);
    this.addExecutor(ExecutorType.Summon, Whisker);
    this.addExecutor(
      ExecutorType.Summon,
      Crackle,
      () =>
        this.duplicate(this.dynamicCard) ||
        this.bot.hasInHand(Whisker) ||
        this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(
          Alternator,
          Stroke,
          Domain,
          Overvolt,
          Breakaway,
          Mst,
        ) && this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get ourTurn() {
    return this.botDuel.player === 0;
  }

  get enemyChain() {
    return (
      this.botDuel.currentChain.length > 0 && this.botDuel.lastChainPlayer === 1
    );
  }

  have(id) {
    return (
      this.bot.hasInHand(id) ||
      this.bot.hasInSpellZone(id) ||
      this.bot.hasInMonstersZone(id)
    );
  }

  get handBody() {
    return this.bot.hand.some(isBlitzMonster);
  }

  duplicate(c) {
    return this.bot.hand.filter((h) => h.id === c.id).length > 1;
  }

  select(c) {
    if (c == null) {
      return false;
    }
    this.ai.selectCard(c);
    return true;
  }

  ownFuel(faceUp) {
    const cards = this.bot
      .getSpells()
      .filter((c) => c !== this.dynamicCard && (!faceUp || c.isFaceup()));
    return first(cards, Alternator, Steppleader, Breakaway, Overvolt);
  }

  useSurge() {
    return (
      this.dynamicCard.location !== CardLocation.Hand ||
      this.select(
        this.util.getBestEnemyMonster() ??
          this.bot.getMonsters().find((c) => c.isCode(Trooper, Urania)),
      )
    );
  }

  useGrain() {
    return (
      this.dynamicCard.location !== CardLocation.Hand ||
      this.select(this.util.getBestEnemySpell() ?? this.ownFuel(false))
    );
  }

  useEmi() {
    return (
      this.dynamicCard.location !== CardLocation.Hand ||
      this.select(this.util.getBestEnemyCard() ?? this.ownFuel(false))
    );
  }

  useWhisker() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return (
        this.ourTurn ||
        this.enemy.getFieldCount() > 0 ||
        this.botDuel.chainTargets.some((c) => c.controller === 0)
      );
    }
    if (!this.enemyChain) {
      return false;
    }
    return this.select(
      first(
        this.bot.getMonsters().filter((c) => c !== this.dynamicCard),
        Emi,
        Crackle,
        Grain,
        Surge,
        Whisker,
        Kaiju,
      ),
    );
  }

  useStroke() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    if (
      this.dynamicCard.isFacedown() ||
      this.dynamicCard.location === CardLocation.Hand
    ) {
      return this.enemyChain || !this.ourTurn;
    }
    return this.enemyChain;
  }

  useSteppleader() {
    if (
      this.dynamicCard.location === CardLocation.Grave ||
      this.dynamicCard.location === CardLocation.Hand
    ) {
      return true;
    }
    if (this.activateDescription === stringId(Steppleader, 0)) {
      return true;
    }
    return this.handBody || this.bot.hasInHand(Kaiju);
  }

  useCoulomb() {
    return (
      this.dynamicCard.location !== CardLocation.Hand ||
      !this.bot.hasInSpellZone(Coulomb)
    );
  }

  useBreakaway() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    const remove =
      this.enemy.getFieldCount() > 0 &&
      this.bot.getMonsters().some((c) => isBlitzMonster(c) && c.isFaceup());
    if (this.enemyChain && remove) {
      this.pendingMode = 3;
      return true;
    }
    if (this.ourTurn && (!this.have(Alternator) || !this.have(Stroke))) {
      this.pendingMode = 2;
      return true;
    }
    if (remove) {
      this.pendingMode = 3;
      return true;
    }
    return false;
  }

  useAlternator() {
    if (
      this.dynamicCard.location === CardLocation.Grave ||
      this.dynamicCard.isFacedown()
    ) {
      return true;
    }
    if (this.activateDescription !== stringId(Alternator, 1)) {
      return true;
    }
    return (
      this.bot.hand.some(
        (c) =>
          this.duplicate(c) || c.isCode(Overvolt, Emi, Steppleader, Alternator),
      ) ||
      (this.bot.getMonsters().some((c) => c.isCode(Grain, Surge, Emi)) &&
        !this.have(Whisker))
    );
  }

  useOvervolt() {
    return (
      this.dynamicCard.location === CardLocation.Grave ||
      this.select(
        orderBy(
          this.enemy
            .getMonsters()
            .concat(this.enemy.getSpells())
            .filter(
              (c) => c.isFaceup() && !this.botDuel.chainTargets.includes(c),
            ),
          down((c) => c.attack),
        )[0],
      )
    );
  }

  useMst() {
    // Let our first copy resolve before spending a second copy on the same chain.
    if (
      this.botDuel.currentChain.some((c) => c.controller === 0 && c.isCode(Mst))
    ) {
      return false;
    }
    let target = this.util.getBestEnemySpell();
    if (target != null && this.botDuel.chainTargets.includes(target)) {
      target = null;
    }
    if (target == null) {
      target = this.enemy
        .getSpells()
        .find((c) => !this.botDuel.chainTargets.includes(c));
    }
    if (target == null && this.ourTurn && this.handBody) {
      target = this.bot
        .getSpells()
        .find(
          (c) => c.isCode(Alternator) && !this.botDuel.chainTargets.includes(c),
        );
    }
    return this.select(target);
  }

  useDomain() {
    if (this.enemyChain) {
      return true;
    }
    return (
      this.bot.getMonsters().some((c) => c.isFaceup() && c.level > 0) &&
      (this.ourTurn || this.enemy.getFieldCount() > 0)
    );
  }

  usePopperup() {
    // Flores has no eligible summon for Popperup. Sending and drawing equal counts leaves the hand size unchanged.
    const remainingHand =
      this.bot.hand.length -
      (this.dynamicCard.location === CardLocation.Hand ? 1 : 0);
    if (this.bot.lifePoints - 1000 * remainingHand <= 1000) {
      return false;
    }
    const spare = groups(
      orderBy(
        this.bot.hand.filter(
          (c) =>
            c !== this.dynamicCard &&
            (this.duplicate(c) || c.isCode(Alternator, Breakaway, Steppleader)),
        ),
        down((c) => c.isCode(Popperup, Alternator)),
      ),
      (c) => c.id,
    )
      .map((g) => g[0])
      .slice(0, 3);
    if (spare.length === 0) {
      return false;
    }
    this.ai.selectCard(spare);
    return true;
  }

  useAkasuna() {
    if (this.botDuel.phase === DuelPhase.End) {
      return true;
    }
    if (
      !this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && !c.hasType(CardType.Token))
    ) {
      return false;
    }
    return this.ourTurn || this.enemyChain || this.enemy.getMonsterCount() >= 2;
  }

  useBoxfish() {
    if (this.dynamicCard.location === CardLocation.Removed) {
      return this.select(
        orderBy(
          this.enemy
            .getMonsters()
            .concat(this.enemy.getSpells())
            .filter((c) => c.isFaceup() && !c.isDisabled()),
          down((c) => c.attack),
        )[0],
      );
    }
    return this.select(
      orderBy(
        this.enemy.graveyard.filter((c) => c.hasType(CardType.Monster)),
        down((c) => c.attack),
      )[0],
    );
  }

  onSelectOption(options) {
    let choice = options.indexOf(stringId(Breakaway, this.pendingMode));
    if (choice >= 0 && (this.pendingMode === 2 || this.pendingMode === 3)) {
      return choice;
    }
    choice = options.indexOf(stringId(Domain, this.enemyChain ? 2 : 1));
    if (choice >= 0) {
      return choice;
    }
    return super.onSelectOption(options);
  }

  searchThunder(cards) {
    if (!this.bot.hasInHand(Crackle) && !this.ourTurn) {
      return first(cards, Crackle, Whisker, Emi);
    }
    if (!this.have(Whisker) && this.bot.getMonsterCount() > 0) {
      return first(cards, Whisker, Crackle, Grain, Surge);
    }
    if (!this.have(Surge) && this.enemy.getMonsterCount() > 0) {
      return first(cards, Surge, Grain, Emi);
    }
    if (
      !this.have(Grain) &&
      (this.enemy.getSpellCount() > 0 || this.ownFuel(false) != null)
    ) {
      return first(cards, Grain, Emi, Surge);
    }
    return first(
      cards,
      this.bot.hasInHand(Whisker) ? Emi : Whisker,
      Crackle,
      Grain,
      Surge,
      Kaiju,
    );
  }

  searchSpell(cards) {
    if (!this.have(Coulomb)) {
      return first(cards, Coulomb, Breakaway, Steppleader);
    }
    if (!this.have(Breakaway)) {
      return first(cards, Breakaway, Steppleader, Overvolt);
    }
    return first(cards, Steppleader, Overvolt, Breakaway);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (max < 1 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const link = this.botDuel.currentChain.at(-1);
    const id = link != null && link.controller === 0 ? link.id : 0;
    const own = cards.filter((c) => c.controller === 0);
    const enemy = orderBy(
      cards.filter((c) => c.controller === 1),
      down((c) => (c.isFaceup() && c.hasType(CardType.Monster) ? c.attack : 0)),
    );
    const deck = cards.every(
      (c) => c.controller === 0 && c.location === CardLocation.Deck,
    );
    let one = null;
    if (
      hint === Destroy &&
      (id === Whisker ||
        id === Breakaway ||
        id === Surge ||
        id === Grain ||
        id === Emi ||
        id === PairBear)
    ) {
      if (enemy.length >= min && enemy.length > 0) {
        return enemy.slice(0, max);
      }
      if (id === Whisker && cancelable) {
        return [];
      }
    }
    if (id === Whisker && hint === Special && own.length > 0) {
      const swarm = groups(
        orderBy(
          own,
          down((c) => c.id === Whisker && !this.haveFieldWhisker()),
          down((c) => c.id === Surge || c.id === Grain),
          down((c) => c.attack),
        ),
        (c) => c.id,
      )
        .map((g) => g[0])
        .slice(0, max);
      if (swarm.length >= min) {
        return swarm;
      }
    }
    if (min > 1) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (deck && id === Breakaway) {
      one = first(
        cards,
        this.bot.hasInSpellZone(Alternator) ? Stroke : Alternator,
        Stroke,
        Alternator,
      );
    } else if (deck && id === Crackle) {
      one = first(
        cards,
        !this.bot.hasInGraveyard(Alternator) ? Alternator : Breakaway,
        Steppleader,
        Overvolt,
      );
    } else if (deck && id === Emi) {
      one = first(
        cards,
        this.have(Alternator) ? Stroke : Alternator,
        Stroke,
        Alternator,
      );
    } else if (
      deck &&
      (id === Coulomb || id === Surge || id === Alternator) &&
      cards.every((c) => c.hasType(CardType.Monster))
    ) {
      one = this.searchThunder(cards);
    } else if (deck && (id === Grain || id === Alternator)) {
      one = this.searchSpell(cards);
    } else if (
      hint === Special &&
      own.length > 0 &&
      (id === Steppleader ||
        id === Grain ||
        id === Surge ||
        id === Emi ||
        id === Crackle)
    ) {
      one = first(
        own,
        !this.haveFieldWhisker() && this.bot.getMonsterCount() > 0
          ? Whisker
          : Surge,
        Surge,
        Grain,
        Emi,
        Crackle,
        Kaiju,
        Whisker,
      );
    } else if (hint === ToDeck && own.length === cards.length) {
      one = orderBy(
        own,
        down((a) => this.duplicate(a)),
        down((c) => c.isCode(Overvolt, Emi, Alternator)),
      )[0];
    } else if (id === Popperup && hint === ToGrave) {
      const spare = own
        .filter(
          (c) =>
            this.duplicate(c) || c.isCode(Alternator, Breakaway, Steppleader),
        )
        .slice(0, max);
      if (spare.length >= min && spare.length > 0) {
        return spare;
      }
    } else if (
      id === Enlisted &&
      cards.every((c) => c.location === CardLocation.Extra)
    ) {
      one = first(cards, Bastion);
    } else if (id === Urania && enemy.length > 0) {
      return enemy.slice(0, max);
    }
    return one != null
      ? [one]
      : super.onSelectCard(cards, min, max, hint, cancelable);
  }

  haveFieldWhisker() {
    return this.bot.hasInMonstersZone(Whisker);
  }
}

export default GenesysBlitzcliqueExecutor;
