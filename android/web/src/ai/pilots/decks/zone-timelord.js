// How to play Z-ONE - Timelords.
import { Trap } from "./anime-duelist.js";
import {
  CardLocation,
  CardPosition,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, groups, orderBy, up } from "../lists.js";
import { AnimeDuelistExecutor } from "./anime-duelist.js";
const Maiden = 27107590;
const Nonexistence = 9409625;
const Endless = 36894320;
const Light = 72883039;
const Sephylon = 8967776;
const Sandaion = 33015627;
const Michion = 7733560;
const Metaion = 74530899;
const Zaphion = 28929131;
const Lords = [
  Sandaion,
  Michion,
  Metaion,
  Zaphion,
  60222213,
  6616912,
  91712985,
  92435533,
  34137269,
  65314286,
  7733560,
  33015627,
  60222213,
  91712985,
];
function isProtected(monster) {
  return Lords.includes(monster.id) && !monster.isDisabled();
}

export class ZOneTimelordExecutor extends AnimeDuelistExecutor {
  attempts = new Set();
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.SpSummon, Maiden, () =>
      this.bot.hand.some((c) => Lords.includes(c.id)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Nonexistence,
      () => !this.bot.hasInSpellZone(Nonexistence, true, true),
    );
    this.addExecutor(ExecutorType.Activate, Endless, () => this.useMachine());
    this.addExecutor(ExecutorType.Activate, Light, () => this.useMachine());
    this.addExecutor(ExecutorType.Activate, Sephylon);
    this.addExecutor(
      ExecutorType.Summon,
      Sandaion,
      () => this.enemy.lifePoints <= 4000,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Metaion,
      () => this.enemy.getMonsterCount() >= 2,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Zaphion,
      () => this.enemy.getSpellCount() >= 2,
    );
    for (const id of Lords) {
      this.addExecutor(ExecutorType.Activate, id);
      this.addExecutor(ExecutorType.Summon, id);
    }
    for (const id of [Nonexistence, Endless, Light]) {
      this.addExecutor(
        ExecutorType.SpellSet,
        id,
        () => !this.bot.hasInSpellZone(id),
      );
    }
    this.addExecutor(
      ExecutorType.Repos,
      () => this.dynamicCard.isDefense() && isProtected(this.dynamicCard),
    );
    this.addExecutor(ExecutorType.SpellSet, Trap);
  }

  useMachine() {
    const light = this.dynamicCard.id === Light;
    const hasLord = this.bot.hand.some((c) => Lords.includes(c.id));
    if (!this.dynamicCard.isFaceup()) {
      return light || hasLord || this.bot.hasInHand(Light);
    }
    if (this.dynamicCard.isDisabled()) {
      return false;
    }
    const sephylon = light && this.activateDescription === stringId(Light, 1);
    if (!sephylon && !hasLord) {
      return false;
    }
    // A negated effect remains available. Retry only with new resources or on another turn.
    return this.attempts.add([
      this.botDuel.turn,
      this.dynamicCard.id,
      sephylon ? 1 : 0,
      this.bot.hand.length,
    ]);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      min > 0 &&
      cards.length >= min &&
      cards.every((c) => c != null && c.controller === 0)
    ) {
      if (
        this.actor === 79571449 &&
        cards.every((c) => c.location === CardLocation.Hand)
      ) {
        // Keep the prerequisite of each trap and a route to a first Tribute.
        const Value = (id) =>
          id === Nonexistence
            ? 9
            : id === Endless
              ? 8
              : id === Maiden
                ? 7
                : id === Light
                  ? 6
                  : id === Michion || id === Sandaion
                    ? 5
                    : id === Sephylon
                      ? 0
                      : 2;
        return orderBy(
          groups(cards, (c) => c.id).flatMap((g) =>
            g.map((card, i) => ({
              card: card,
              keep:
                i === 0 && !this.bot.hasInSpellZone(g.key) ? Value(g.key) : 0,
            })),
          ),
          up((p) => p.keep),
        )
          .slice(0, min)
          .map((p) => p.card);
      }
      if (
        (this.actor === Light ||
          this.actor === Endless ||
          this.actor === Sephylon) &&
        cards.every((c) => Lords.includes(c.id))
      ) {
        // Fill the open zones on resolution, with burn and board removal first.
        return orderBy(
          cards,
          down((c) => c.id === Sandaion),
          down((c) => c.id === Michion),
          down((c) => this.opposingField(c.id)),
        ).slice(0, max);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  opposingField(id) {
    return (
      (id === Metaion && this.enemy.getMonsterCount() > 0) ||
      (id === Zaphion && this.enemy.getSpellCount() > 0)
    );
  }

  onBattle(attackers, defenders) {
    if (defenders.length === 0) {
      // Michion first when it can put the opponent in range of Sandaion.
      const source = orderBy(
        attackers.filter((c) => c.canDirectAttack && isProtected(c)),
        down((c) => c.id === Michion && this.enemy.lifePoints > 4000),
        down((c) => c.id === Sandaion),
      )[0];
      if (source != null && source.attack === 0) {
        return this.ai.attack(source, null);
      }
    }
    return super.onBattle(attackers, defenders);
  }

  onSelectPosition(cardId, positions) {
    if (
      Lords.includes(cardId) &&
      positions.includes(CardPosition.FaceUpAttack)
    ) {
      return CardPosition.FaceUpAttack;
    }
    return super.onSelectPosition(cardId, positions);
  }

  onSelectAttackTarget(attacker, defenders) {
    const normal = super.onSelectAttackTarget(attacker, defenders);
    if (normal != null || !isProtected(attacker)) {
      return normal;
    }
    // A zero-ATK Timelord still gets its battle effect, unless its protection was negated.
    const target = orderBy(
      defenders.filter((c) => c.isFaceup() && !c.isMonsterDangerous()),
      up((c) => c.getDefensePower()),
    )[0];
    return target == null ? null : this.ai.attack(attacker, target);
  }
}

export default ZOneTimelordExecutor;
