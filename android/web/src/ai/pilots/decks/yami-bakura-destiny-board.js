// How to play Yami Bakura - Destiny Board.
import {
  CardLocation,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, groups, orderBy, up } from "../lists.js";
const Board = 94212438;
const Sanctuary = 16625614;
const Mastery = 14386013;
const Sentence = 40771118;
const LetterI = 31893528;
const LetterN = 67287533;
const LetterA = 94772232;
const LetterL = 30170981;
const Necrofear = 31829185;
const Curse = 14509651;
const Ruler = 90249148;
const Guide = 10802915;
const Doomdog = 58616392;
const Rhino = 81035362;
const Cherubini = 58699500;
const Almiraj = 60303245;
const Malice = 87988305;
const Banishment = 51993760;
const Fader = 19665973;
const Messages = [LetterI, LetterN, LetterA, LetterL];

export class YamiBakuraDestinyBoardExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Fader);
    this.addExecutor(ExecutorType.Activate, Banishment, () => this.spirit());
    this.addExecutor(ExecutorType.Activate, Malice, () => this.spirit());
    this.addExecutor(
      ExecutorType.Activate,
      Board,
      () =>
        this.boardLive ||
        (this.botDuel.player === 1 &&
          (this.botDuel.phase === DuelPhase.End ||
            this.bot.hasInSpellZone(Sentence))),
    );
    this.addExecutor(ExecutorType.Activate, Sentence, () =>
      this.accelerateBoard(),
    );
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
      Sanctuary,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Sanctuary),
    );
    this.addExecutor(ExecutorType.Activate, Mastery, () => this.useMastery());
    this.addExecutor(ExecutorType.Activate, Doomdog, () => {
      this.ai.selectCard(this.bestFiend, Necrofear, Ruler, Curse);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Guide);
    this.addExecutor(ExecutorType.Activate, Guide, () => {
      this.ai.selectCard(Doomdog, Rhino, Malice, Banishment);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Cherubini, () => this.linkFiends());
    this.addExecutor(ExecutorType.Activate, Cherubini, () => {
      if (this.activateDescription === 96) {
        return false;
      }
      this.ai.selectCard(Rhino, Doomdog, Malice, Banishment, Guide);
      this.ai.selectNextCard(Cherubini);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Rhino, () => {
      this.ai.selectCard(Curse, Malice, Banishment, Ruler);
      return true;
    });
    // Resolve the three-Fiend threshold first. Necrofear then banishes those three for Curse.
    this.addExecutor(ExecutorType.Activate, Ruler);
    this.addExecutor(ExecutorType.SpSummon, Necrofear);
    this.addExecutor(ExecutorType.Activate, Necrofear);
    this.addExecutor(ExecutorType.Activate, Curse);
    this.addExecutor(ExecutorType.Summon, Doomdog);
    this.addExecutor(ExecutorType.SpSummon, Almiraj, () => {
      if (!this.bot.hasInMonstersZone(Doomdog)) {
        return false;
      }
      this.ai.selectMaterials(Doomdog);
      return true;
    });
    this.addExecutor(ExecutorType.MonsterSet, Rhino);
    this.addExecutor(
      ExecutorType.MonsterSet,
      Malice,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.SpellSet, Board, () => !this.boardReady);
    // Set a second Sentence for the next turn. A fresh Trap cannot be used on the turn it is Set.
    this.addExecutor(
      ExecutorType.SpellSet,
      Sentence,
      () =>
        this.bot.getSpells().filter((c) => c.id === Sentence).length <
          (this.boardReady ? 2 : 1) && this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(
      ExecutorType.Repos,
      () => !this.dynamicCard.isCode(Messages) && this.defaultMonsterRepos(),
    );
  }

  get boardReady() {
    return this.bot.hasInSpellZone(Board);
  }

  get boardLive() {
    return this.bot.hasInSpellZone(Board, true, true);
  }

  get bestFiend() {
    return !this.bot.hasInHand(Ruler) && !this.bot.hasInMonstersZone(Ruler)
      ? Ruler
      : !this.bot.hasInHand(Necrofear) && !this.bot.hasInMonstersZone(Necrofear)
        ? Necrofear
        : Curse;
  }

  linkFiends() {
    const pair = orderBy(
      this.bot
        .getMonsters()
        .filter(
          (c) =>
            c.isFaceup() && c.isCode(Guide, Doomdog, Rhino, Banishment, Malice),
        ),
      down((c) => c.isCode(Doomdog)),
      down((c) => c.isCode(Guide)),
    ).slice(0, 2);
    if (pair.length !== 2) {
      return false;
    }
    this.ai.selectMaterials(pair);
    return true;
  }

  spirit() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    this.ai.selectCard(Curse, Ruler, Necrofear);
    return true;
  }

  useMastery() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return (
        Messages.some((id) => this.bot.hasInGraveyard(id)) ||
        this.bot.hasInGraveyard(Board) ||
        Messages.some((id) => this.bot.hasInHand(id))
      );
    }
    if (
      this.bot.hand.every(
        (c) => c.id === Mastery || c.isCode(Messages) || c.id === Board,
      )
    ) {
      return false;
    }
    const discard = orderBy(
      this.bot.hand.filter((c) => c !== this.dynamicCard),
      up((a) => this.discardCost(a)),
    )[0];
    if (discard == null) {
      return false;
    }
    this.ai.selectCard(discard);
    this.ai.selectNextCard(
      this.boardReady || this.bot.hasInHand(Board) ? this.bestFiend : Board,
      Ruler,
      Necrofear,
      Curse,
    );
    return true;
  }

  accelerateBoard() {
    if (!this.boardLive) {
      return false;
    }
    if (this.activateDescription === stringId(Sentence, 0)) {
      return false;
    }
    // Board always places I, N, A, L using its own counter. Work backwards from L.
    if (this.activateDescription === stringId(Sentence, 1)) {
      this.ai.selectCard(LetterL, LetterA, LetterN, LetterI);
    }
    return true;
  }

  discardCost(card) {
    return this.rankDiscard(
      card,
      this.bot.hand.filter((c) => c.id === card.id).length > 1,
    );
  }

  rankDiscard(card, duplicate) {
    if (card.id === Rhino) {
      return 0;
    }
    if (card.isCode(Malice, Banishment)) {
      return 1;
    }
    if (card.id === Curse) {
      return this.bot.hasInHand(Necrofear) ? 5 : 2;
    }
    if (duplicate) {
      return 3;
    }
    if (card.isCode(Messages) || (card.id === Board && !this.boardReady)) {
      return 10;
    }
    if (card.isCode(Guide, Mastery, Sanctuary, Sentence)) {
      return 8;
    }
    return 4;
  }

  onSelectYesNo(desc) {
    if (
      desc === stringId(Sanctuary, 0) ||
      desc === stringId(Sanctuary, 2) ||
      desc === stringId(Ruler, 2) ||
      desc === stringId(Curse, 2)
    ) {
      return true;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length > 0 && cards.every((c) => c != null)) {
      if (
        hint === 501 &&
        min > 1 &&
        cards.every(
          (c) => c.controller === 0 && c.location === CardLocation.Hand,
        )
      ) {
        // Keep one copy of each searcher and each Board piece before spending a second duplicate.
        const costs = groups(cards, (c) => c.id).flatMap((g) =>
          g.map((card, i) => ({
            card: card,
            value: this.rankDiscard(card, i + 1 < g.length),
          })),
        );
        return orderBy(
          costs,
          up((c) => c.value),
        )
          .map((c) => c.card)
          .slice(0, min);
      }
      if (
        hint === 507 &&
        cards.every(
          (c) => c.controller === 0 && (c.isCode(Messages) || c.id === Board),
        )
      ) {
        return groups(cards, (c) => c.id)
          .map((g) => g[0])
          .slice(0, max);
      }
      if (max === 1 && cards.every((c) => c.isCode(Messages))) {
        return orderBy(
          cards,
          down((c) => Messages.indexOf(c.id)),
        ).slice(0, 1);
      }
      if (
        (hint === 520 || hint === 502) &&
        cards.every((c) => c.controller === 1)
      ) {
        return orderBy(
          cards,
          down((c) =>
            c.location === CardLocation.SpellZone
              ? 1800
              : c.isFacedown()
                ? 1200
                : c.attack,
          ),
        ).slice(0, max);
      }
      if (
        hint === 503 &&
        cards.every(
          (c) => c.controller === 0 && c.location === CardLocation.Grave,
        )
      ) {
        return orderBy(
          cards,
          up((c) => c.isCode(Curse, Ruler, Malice, Banishment)),
        ).slice(0, min);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default YamiBakuraDestinyBoardExecutor;
