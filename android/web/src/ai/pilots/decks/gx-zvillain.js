// What several deck plans share.
import { CardLocation, CardType, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
export const Reborn = 83764718;
export const SoulCharge = 54447022;
const Mirror = 44095762;
const Impermanence = 10045474;
export const Charity = 79571449;
const Duster = 18144506;
export function prefer(cards, min, ...order) {
  return orderBy(
    cards,
    up((c) => {
      const index = order.indexOf(c.id);
      return index < 0 ? order.length : index;
    }),
    down((c) => c.attack),
  ).slice(0, min);
}

export class GxZVillainExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Impermanence,
      () => this.opposingChain && this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mirror,
      () => this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Duster,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length >= 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Charity,
      () => this.bot.deck.length >= 5,
    );
  }

  get opposingChain() {
    return (
      this.botDuel.lastChainPlayer === 1 && this.botDuel.currentChain.length > 0
    );
  }

  get attackingTurn() {
    return this.botDuel.player === 0 && !this.util.isTurn1OrMain2();
  }

  get actor() {
    return (
      this.botDuel.currentChain.findLast((c) => c.controller === 0)?.id ??
      this.dynamicCard?.id ??
      0
    );
  }

  bodies(level) {
    return this.bot
      .getMonsters()
      .filter(
        (c) => c.isFaceup() && c.level === level && !c.hasType(CardType.Xyz),
      ).length;
  }

  has(id) {
    return (
      this.bot.hasInHand(id) ||
      this.bot.hasInMonstersZone(id) ||
      this.bot.hasInSpellZone(id)
    );
  }

  aimAtMonster() {
    const target = orderBy(
      this.enemy.getMonsters(),
      down((c) => c.getDefensePower()),
    )[0];
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  support(...traps) {
    this.addExecutor(
      ExecutorType.Activate,
      12580477,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Reborn, () => this.useReborn());
    this.addExecutor(
      ExecutorType.Activate,
      SoulCharge,
      () => this.bot.lifePoints > 500 * (5 - this.bot.getMonsterCount()),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Mirror, Impermanence) ||
        traps.includes(this.dynamicCard.id),
    );
    this.addExecutor(ExecutorType.Repos, () => this.reposition());
  }

  useReborn() {
    return this.bot.getMonsterCount() < 5;
  }

  reposition() {
    return this.defaultMonsterRepos();
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      cards.length > 0 &&
      cards.every((c) => c != null && c.location === CardLocation.Grave)
    ) {
      if (this.actor === Reborn && min === 1) {
        return orderBy(
          cards,
          down((c) => c.attack),
        ).slice(0, 1);
      }
      if (this.actor === SoulCharge && max > 0) {
        return orderBy(
          cards,
          down((c) => c.attack),
        ).slice(0, max);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}
