// What several deck plans share.
import { CardLocation, ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
export const Polymerization = 24094653;
const Reborn = 83764718;
export const Trap = 44095762;
const Impermanence = 10045474;
export function firstChoice(cards, count, ...ids) {
  return orderBy(
    cards,
    up((c) => {
      const index = ids.indexOf(c.id);
      return index < 0 ? ids.length : index;
    }),
    down((c) => c.attack),
  ).slice(0, count);
}

export class AnimeDuelistExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Impermanence,
      () => this.responding && this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Trap,
      () => this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      18144506,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length >= 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      79571449,
      () => this.bot.deck.length >= 5,
    );
  }

  get responding() {
    return (
      this.botDuel.lastChainPlayer === 1 &&
      this.botDuel.currentChain.length !== 0
    );
  }

  get actor() {
    return (
      this.botDuel.currentChain.findLast((c) => c.controller === 0)?.id ??
      this.dynamicCard?.id ??
      0
    );
  }

  have(id) {
    return (
      this.bot.hasInHand(id) ||
      this.bot.hasInMonstersZone(id) ||
      this.bot.hasInSpellZone(id)
    );
  }

  finishPlays() {
    this.addExecutor(ExecutorType.Activate, 12580477, () =>
      this.defaultRaigeki(),
    );
    this.addExecutor(ExecutorType.Activate, Reborn, () => {
      const revive = orderBy(
        this.bot
          .getGraveyardMonsters()
          .concat(this.enemy.getGraveyardMonsters()),
        down((c) => c.attack),
      );
      if (revive.length === 0 || this.bot.getMonsterCount() >= 5) {
        return false;
      }
      this.ai.selectCard(revive);
      return true;
    });
    this.addExecutor(ExecutorType.SpellSet, Impermanence);
    this.addExecutor(ExecutorType.SpellSet, Trap);
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      min === 1 &&
      max === 1 &&
      cards.length > 0 &&
      cards.every(
        (c) =>
          c != null &&
          c.controller === 1 &&
          c.location === CardLocation.MonsterZone,
      )
    ) {
      return orderBy(
        cards,
        down((c) => (c.isFaceup() ? c.getDefensePower() : 0)),
      ).slice(0, 1);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}
