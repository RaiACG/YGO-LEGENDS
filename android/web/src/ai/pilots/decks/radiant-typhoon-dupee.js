// How to play Radiant Typhoon - Dupee.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Eldam = 54143349;
const Swen = 80538047;
const Krosea = 16922142;
const Meghala = 27755794;
const Fonix = 85315450;
const Vortex = 53927851;
const Marine = 39341885;
const Shiina = 12197223;
const Mst = 5318639;
const Vision = 20508881;
const Chant = 67115133;
const Ascend = 25940932;
const Mandate = 53813120;
const SuperPoly = 48130397;
const Fuwalos = 42141493;
const Droll = 94145021;
const Ash = 14558127;
const TotemBird = 71068247;
const Tenki = 57103969;
const Extravagance = 49238328;
function pick(cards, count, ...priority) {
  return orderBy(
    cards,
    up((c) => {
      const i = priority.indexOf(c.id);
      return i < 0 ? priority.length : i;
    }),
  ).slice(0, count);
}
function fromDeckOrGrave(cards) {
  return cards.every(
    (c) =>
      c.location === CardLocation.Deck || c.location === CardLocation.Grave,
  );
}

export class RadiantTyphoonDupeeExecutor extends DefaultExecutor {
  drewThisTurn = false;
  usedFuwalos = false;
  usedDroll = false;
  answeredLink = Number.MAX_SAFE_INTEGER;
  freshOwnTop = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1 && !this.usedDroll,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () => this.botDuel.player === 1 && !this.usedFuwalos,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Vortex,
      () =>
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        this.opponentChain(),
    );
    this.addExecutor(ExecutorType.Activate, Fonix);
    this.addExecutor(ExecutorType.Activate, Mandate);
    this.addExecutor(ExecutorType.Activate, Shiina, () => this.useShiina());
    this.addExecutor(ExecutorType.Activate, TotemBird, () =>
      this.opponentChain(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Extravagance,
      () => !this.drewThisTurn && this.bot.extraDeck.length >= 6,
    );
    this.addExecutor(ExecutorType.Activate, Tenki);
    this.addExecutor(ExecutorType.Activate, 34242278);
    for (const id of [Swen, Eldam, Meghala]) {
      this.addExecutor(ExecutorType.SpSummon, id);
    }
    for (const id of [Eldam, Swen, Krosea, Meghala]) {
      this.addExecutor(ExecutorType.Activate, id);
    }
    this.addExecutor(
      ExecutorType.Activate,
      Marine,
      () =>
        this.activateDescription !== stringId(Marine, 1) ||
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Mst, () => this.useTyphoon());
    this.addExecutor(ExecutorType.Activate, Chant);
    this.addExecutor(ExecutorType.Activate, Ascend);
    this.addExecutor(
      ExecutorType.Activate,
      Vision,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        (this.botDuel.lastChainPlayer !== 0 &&
          (this.safeVisionDraw() ||
            this.grave(Mst) ||
            this.bot.getRemainingCount(Mst, 3) > 0)),
    );
    for (const id of [Krosea, Eldam, Swen, Meghala]) {
      this.addExecutor(ExecutorType.Summon, id);
    }
    this.addExecutor(ExecutorType.SpSummon, Marine, () => !this.field(Marine));
    this.addExecutor(
      ExecutorType.SpSummon,
      TotemBird,
      () => !this.field(TotemBird),
    );
    this.addExecutor(
      ExecutorType.Activate,
      SuperPoly,
      () => this.enemy.getMonsterCount() >= 2 && this.bot.hand.length > 1,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(
          Mst,
          Vision,
          Ascend,
          Chant,
          Mandate,
          SuperPoly,
        ) && this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  safeVisionDraw() {
    return (
      !this.drewThisTurn &&
      this.bot.hand.some(
        (c) =>
          c !== this.dynamicCard &&
          (c.hasType(CardType.QuickPlay) ||
            c.isCode(Eldam, Swen, Krosea, Meghala, Fonix, Vortex, Mandate)),
      )
    );
  }

  useShiina() {
    const chain = this.botDuel.currentChain.at(-1);
    if (!this.opponentChain() || chain == null) {
      return false;
    }
    return chain.hasType(CardType.Monster)
      ? this.enemy.getMonsterCount() > this.bot.getMonsterCount()
      : this.enemy.getSpellCountWithoutField() >
          this.bot.getSpellCountWithoutField();
  }

  useTyphoon() {
    const chain = this.botDuel.currentChain.at(-1);
    if (
      chain != null &&
      chain.controller === 0 &&
      chain.location === CardLocation.SpellZone &&
      chain.isCode(Chant, Ascend, Vision)
    ) {
      this.ai.selectCard(chain);
      return true;
    }
    if (chain != null && chain.controller === 0) {
      return false;
    }
    const target = orderBy(
      this.enemy.spellZone.filter((c) => c != null && c !== chain),
      down(
        (c) =>
          c.isFaceup() &&
          (c.hasType(CardType.Continuous) || c.hasType(CardType.Field)),
      ),
    )[0];
    if (target != null) {
      this.ai.selectCard(target);
      return true;
    }
    return false;
  }

  onNewTurn() {
    this.drewThisTurn = this.usedFuwalos = this.usedDroll = false;
    super.onNewTurn();
  }

  onChainEnd() {
    this.answeredLink = Number.MAX_SAFE_INTEGER;
    this.freshOwnTop = false;
    super.onChainEnd();
  }

  onChaining(player, card) {
    this.answeredLink = Number.MAX_SAFE_INTEGER;
    this.freshOwnTop = player === 0;
    if (player === 0 && card != null) {
      if (card.id === Extravagance) {
        this.drewThisTurn = true;
      }
      if (card.id === Fuwalos) {
        this.usedFuwalos = true;
      }
      if (card.id === Droll) {
        this.usedDroll = true;
      }
    }
    super.onChaining(player, card);
  }

  onSelectOption(options) {
    for (const id of [Vision, Chant, Ascend]) {
      const first =
        id === Vision
          ? this.safeVisionDraw()
          : id === Chant
            ? !this.hand(Eldam) || !this.hand(Krosea)
            : this.bot.graveyard.some((c) =>
                c.isCode(Krosea, Eldam, Swen, Meghala),
              );
      const option = stringId(id, first ? 2 : 3);
      if (options.includes(option)) {
        return options.indexOf(option);
      }
    }
    return super.onSelectOption(options);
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

  opponentChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const chain = this.botDuel.currentChain;
    for (let i = Math.min(chain.length - 1, this.answeredLink); i >= 0; --i) {
      if (chain[i] == null || chain[i].controller !== 0) {
        continue;
      }
      const pick = this.choose(chain[i].id, cards, min, max, hint);
      if (pick != null) {
        // A newer link of ours may still be choosing its own costs or targets; only it can move the floor then.
        if (i === chain.length - 1 || !this.freshOwnTop) {
          this.answeredLink = i;
          this.freshOwnTop = false;
        }
        return pick;
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  choose(actor, cards, min, max, hint) {
    const n = Math.max(1, min);
    // Searches are never Special Summon prompts: Krosea chained above Meghala must leave Meghala's Summon to Meghala.
    if (actor === Krosea && hint !== 509 && fromDeckOrGrave(cards)) {
      return pick(
        cards,
        1,
        Mst,
        !this.hand(Swen) && !this.field(Swen) ? Swen : 0,
        !this.hand(Ascend) ? Ascend : 0,
        Meghala,
        Chant,
      );
    }
    if (
      (actor === Eldam || actor === Chant || actor === Tenki) &&
      hint !== 509 &&
      fromDeckOrGrave(cards)
    ) {
      return pick(
        cards,
        n,
        !this.hand(Krosea) && !this.field(Krosea) ? Krosea : 0,
        !this.hand(Eldam) && !this.field(Eldam) ? Eldam : 0,
        Meghala,
        Swen,
        Mst,
      );
    }
    if (actor === Swen && hint !== 509 && fromDeckOrGrave(cards)) {
      return pick(cards, n, !this.hand(Chant) ? Chant : 0, Ascend, Vision, Mst);
    }
    if (
      actor === Meghala &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      return pick(cards, n, Fonix, Vortex, Krosea, Eldam);
    }
    if (actor === Ascend && cards.some((c) => c.hasType(CardType.Monster))) {
      return pick(cards, n, Krosea, Eldam, Swen, Meghala);
    }
    if (actor === Vision && hint === 501) {
      return pick(cards, n, Vision, Ascend, this.grave(Mst) ? Mst : 0, Chant);
    }
    if (actor === Fonix && cards.some((c) => c.controller === 1)) {
      return orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(0, Math.min(max, cards.filter((c) => c.controller === 1).length));
    }
    if (
      actor === Marine &&
      hint === 512 &&
      cards.some((c) => c.controller === 1)
    ) {
      return [
        orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => c.attack),
        )[0],
      ];
    }
    return null;
  }
}

export default RadiantTyphoonDupeeExecutor;
