// How to play Clown Crew - Castro.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, smallest, up } from "../lists.js";
const Cappello = 19491080;
const Finale = 84031736;
const Flair = 42759961;
const Rehearsal = 20448151;
const Biancaviso = 82159583;
const Malabarisme = 83232904;
const Matinee = 57847269;
const Soiree = 70058649;
const NewFace = 6547248;
const Diabolo = 31533473;
const Meteor = 93172951;
const Fiends = 91237821;
const Dristy = 30109445;
const Poissonniere = 46485778;
const Cuisine = 14283055;
const Preparation = 96729612;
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
function chooseDistinct(cards, count, ...ids) {
  const ordered = choose(cards, cards.length, ids);
  const chosen = [];
  for (const card of ordered) {
    if (chosen.length < count && !chosen.some((c) => c.id === card.id)) {
      chosen.push(card);
    }
  }
  for (const card of ordered) {
    if (chosen.length < count && !chosen.includes(card)) {
      chosen.push(card);
    }
  }
  return chosen;
}

export class ClownCrewCastroExecutor extends DefaultExecutor {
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
      97045737,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      27204311,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() > this.bot.getMonsterCount(),
    );
    this.addExecutor(ExecutorType.Activate, Cappello);
    this.addExecutor(
      ExecutorType.Activate,
      Finale,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Preparation,
      () => !this.hand(Flair) || this.bot.hasInGraveyard(Rehearsal),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Flair,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        this.enemy.getMonsters().some((c) => c.isFaceup()) ||
        this.enemy.graveyard.some((c) => c.hasType(CardType.Ritual)),
    );
    this.addExecutor(ExecutorType.Activate, Rehearsal, () =>
      this.prepareTribute(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Cuisine,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Summon, Poissonniere);
    this.addExecutor(ExecutorType.Activate, Poissonniere);
    this.addExecutor(ExecutorType.Activate, Matinee);
    this.addExecutor(ExecutorType.Activate, Malabarisme);
    this.addExecutor(
      ExecutorType.Activate,
      Soiree,
      () =>
        this.botDuel.player === 1 ||
        this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(
      ExecutorType.Activate,
      NewFace,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Biancaviso);
    for (const id of [Dristy, Meteor, Diabolo, Fiends]) {
      this.addExecutor(ExecutorType.Activate, id);
    }
    this.addExecutor(ExecutorType.Summon, Biancaviso);
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(
          Finale,
          Soiree,
          NewFace,
          Malabarisme,
          97045737,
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

  actor() {
    const card = this.botDuel.currentChain.findLast(
      (c) => c != null && c.controller === 0,
    );
    return card != null ? card.id : 0;
  }

  ownLink(id) {
    return this.botDuel.currentChain.some(
      (c) => c != null && c.controller === 0 && c.id === id,
    );
  }

  prepareTribute() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    const bodies = this.bot.hand
      .concat(this.bot.getMonsters())
      .filter((c) => c.hasType(CardType.Monster));
    if (bodies.length === 0) {
      return false;
    }
    this.ai.selectCard(
      choose(
        bodies,
        1,
        Cappello,
        Diabolo,
        Meteor,
        Fiends,
        Dristy,
        Poissonniere,
        Flair,
        27204311,
      )[0],
    );
    return true;
  }

  matchForm() {
    const board = this.enemy
      .getMonsters()
      .concat(this.enemy.graveyard)
      .filter((c) => c.isFaceup() || c.location === CardLocation.Grave);
    if (board.some((c) => c.hasType(CardType.Link))) {
      return Dristy;
    }
    if (board.some((c) => c.hasType(CardType.Fusion))) {
      return Diabolo;
    }
    if (board.some((c) => c.hasType(CardType.Synchro))) {
      return Meteor;
    }
    if (board.some((c) => c.hasType(CardType.Xyz))) {
      return Fiends;
    }
    return Fiends;
  }

  onSelectOption(options) {
    const best = [
      stringId(Cappello, 3),
      stringId(Flair, 3),
      stringId(
        Biancaviso,
        this.enemy.getMonsters().some((c) => c.isFaceup()) ? 4 : 3,
      ),
    ];
    for (const form of [Fiends, Diabolo, Meteor, Dristy]) {
      const type =
        form === Fiends
          ? CardType.Xyz
          : form === Diabolo
            ? CardType.Fusion
            : form === Meteor
              ? CardType.Synchro
              : CardType.Link;
      const option = stringId(
        form,
        this.enemy.getMonsters().some((c) => c.isFaceup() && c.hasType(type))
          ? 1
          : 2,
      );
      if (options.includes(option)) {
        return options.indexOf(option);
      }
    }
    for (const option of best) {
      if (options.includes(option)) {
        return options.indexOf(option);
      }
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor = this.actor();
    // Tribute Summoning Biancaviso with Fiends and Diabolo puts both "if Tributed" triggers on one chain.
    // Tell their Set prompts apart by what is offered (Fiends Sets a Spell, Diabolo a Trap), not by link order.
    if (
      cards.every((c) => c.location === CardLocation.Deck) &&
      this.ownLink(Fiends) &&
      cards.every((c) => c.hasType(CardType.Spell))
    ) {
      return choose(
        cards,
        min,
        this.bot.hasInSpellZone(Matinee) ? Rehearsal : Matinee,
        Malabarisme,
      );
    }
    if (
      cards.every((c) => c.location === CardLocation.Deck) &&
      this.ownLink(Diabolo) &&
      cards.every((c) => c.hasType(CardType.Trap))
    ) {
      return choose(cards, min, Soiree, NewFace, Finale);
    }
    if (
      actor === Fiends &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      return choose(
        cards,
        min,
        this.bot.hasInSpellZone(Matinee) ? Rehearsal : Matinee,
        Malabarisme,
      );
    }
    if (
      actor === Diabolo &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      return choose(cards, min, Soiree, NewFace, Finale);
    }
    // a main-deck Biancaviso from it went 10-16. Skip a name we already have on the field.
    if (actor === Matinee && hint === 509) {
      const fielded = this.bot.getMonsters().map((c) => c.id);
      const pick = cards.filter((c) => !fielded.includes(c.id));
      return choose(
        pick.length >= min ? pick : cards,
        min,
        Meteor,
        Dristy,
        Diabolo,
        Cappello,
        Flair,
        Fiends,
      );
    }
    if (actor === Cuisine && cards.some((c) => c.id === Poissonniere)) {
      return choose(cards, min, Poissonniere);
    }
    if (
      actor === Cappello &&
      cards.some((c) => c.location === CardLocation.Deck)
    ) {
      return hint === 509
        ? choose(cards, min, this.matchForm(), Dristy, Biancaviso)
        : choose(cards, min, Finale);
    }
    if (actor === Poissonniere || actor === Preparation) {
      return choose(cards, min, Flair);
    }
    if (actor === Finale && hint === 500) {
      return choose(
        cards,
        min,
        Cappello,
        Fiends,
        Meteor,
        Diabolo,
        Dristy,
        Flair,
      );
    }
    if (
      actor === Finale &&
      cards.some((c) => c.location === CardLocation.Deck)
    ) {
      return choose(
        cards,
        min,
        this.hand(Flair) ? Biancaviso : Flair,
        Biancaviso,
      );
    }
    if (actor === Flair && hint === 506) {
      const needCappello =
        !this.hand(Cappello) &&
        !this.bot.hasInMonstersZone(Cappello) &&
        !this.bot.hasInGraveyard(Finale) &&
        !this.bot.getMonsters().some((c) => c.hasType(CardType.Xyz));
      return choose(
        cards,
        min,
        needCappello || this.hand(Rehearsal) ? Cappello : Rehearsal,
        Malabarisme,
      );
    }
    if (actor === Flair && hint === 501) {
      const duplicate = cards.find(
        (c) => this.bot.hand.filter((x) => x.id === c.id).length > 1,
      );
      return choose(
        cards,
        min,
        Finale,
        NewFace,
        duplicate == null ? 0 : duplicate.id,
        Flair,
        Preparation,
        27204311,
      );
    }
    if (
      actor === Rehearsal &&
      cards.some((c) => c.location === CardLocation.Deck)
    ) {
      return choose(
        cards,
        min,
        Biancaviso,
        this.hand(Malabarisme) ? Matinee : Malabarisme,
        Soiree,
      );
    }
    // Ranked: Malabarisme into Diabolo + Fiends (then Tribute both for Biancaviso) won 72% of 1,14 training
    // and 74% of 217 later games. The old order could take two copies of Fiends, whose Tributed effects
    // are once per turn.
    if (actor === Malabarisme && hint === 509) {
      return chooseDistinct(
        cards,
        smallest(Math, max, cards.length),
        Diabolo,
        Fiends,
        Meteor,
        this.matchForm(),
        Cappello,
        Dristy,
      );
    }
    if (
      actor === Cappello &&
      cards.some((c) => c.location === CardLocation.Extra)
    ) {
      return choose(cards, min, this.matchForm(), Dristy);
    }
    if (
      (actor === Flair || actor === Biancaviso || actor === NewFace) &&
      cards.some((c) => c.controller === 1)
    ) {
      return orderBy(
        cards,
        down((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(0, min);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ClownCrewCastroExecutor;
