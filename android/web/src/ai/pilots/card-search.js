// Finding cards in a list of PilotCards (empty zones are null).
import { CardType } from "./constants.js";
import { down, orderBy, up } from "./lists.js";
export function compareCardAttack(cardA, cardB) {
  if (cardA.attack < cardB.attack) {
    return -1;
  }
  if (cardA.attack === cardB.attack) {
    return 0;
  }
  return 1;
}
export function compareCardLevel(cardA, cardB) {
  if (cardA.level < cardB.level) {
    return -1;
  }
  if (cardA.level === cardB.level) {
    return 0;
  }
  return 1;
}
export function compareDefensePower(cardA, cardB) {
  if (cardA == null && cardB == null) {
    return 0;
  }
  if (cardA == null) {
    return -1;
  }
  if (cardB == null) {
    return 1;
  }
  const powerA = cardA.getDefensePower();
  const powerB = cardB.getDefensePower();
  if (powerA < powerB) {
    return -1;
  }
  if (powerA === powerB) {
    return 0;
  }
  return 1;
}
export function getHighestAttackMonster(cards, canBeTarget = false) {
  return orderBy(
    cards.filter(
      (card) =>
        card?.data != null &&
        card.hasType(CardType.Monster) &&
        card.isFacedown() &&
        !(canBeTarget && card.isShouldNotBeTarget()),
    ),
    down((card) => card.attack),
  )[0];
}
export function getHighestDefenseMonster(cards, canBeTarget = false) {
  return orderBy(
    cards.filter(
      (card) =>
        card?.data != null &&
        card.hasType(CardType.Monster) &&
        card.isFacedown() &&
        !(canBeTarget && card.isShouldNotBeTarget()),
    ),
    down((card) => card.defense),
  )[0];
}
export function getLowestAttackMonster(cards, canBeTarget = false) {
  return orderBy(
    cards.filter(
      (card) =>
        card?.data != null &&
        card.hasType(CardType.Monster) &&
        card.isFaceup() &&
        !(canBeTarget && card.isShouldNotBeTarget()),
    ),
    up((card) => card.attack),
  )[0];
}
export function getLowestDefenseMonster(cards, canBeTarget = false) {
  return orderBy(
    cards.filter(
      (card) =>
        card?.data != null &&
        card.hasType(CardType.Monster) &&
        card.isFaceup() &&
        !(canBeTarget && card.isShouldNotBeTarget()),
    ),
    up((card) => card.defense),
  )[0];
}
export function containsMonsterWithLevel(cards, level) {
  return cards
    .filter((card) => card?.data != null)
    .some((card) => !card.hasType(CardType.Xyz) && card.level === level);
}
export function containsMonsterWithRank(cards, rank) {
  return cards
    .filter((card) => card?.data != null)
    .some((card) => card.hasType(CardType.Xyz) && card.rank === rank);
}
export function containsCardWithId(cards, id) {
  return cards
    .filter((card) => card?.data != null)
    .some((card) => card.isCode(id));
}
export function getCardCount(cards, id) {
  return cards
    .filter((card) => card?.data != null)
    .filter((card) => card.isCode(id)).length;
}
export function getMonsters(cards) {
  return cards.filter(
    (card) => card?.data != null && card.hasType(CardType.Monster),
  );
}
export function getFaceupPendulumMonsters(cards) {
  return cards.filter(
    (card) =>
      card?.data != null &&
      card.hasType(CardType.Monster) &&
      card.isFaceup() &&
      card.hasType(CardType.Pendulum),
  );
}
export function getInvincibleMonster(cards, canBeTarget = false) {
  return cards.find(
    (card) =>
      card?.data != null &&
      card.isMonsterInvincible() &&
      card.isFaceup() &&
      (!canBeTarget || !card.isShouldNotBeTarget()),
  );
}
export function getDangerousMonster(cards, canBeTarget = false) {
  return cards.find(
    (card) =>
      card?.data != null &&
      card.isMonsterDangerous() &&
      card.isFaceup() &&
      (!canBeTarget || !card.isShouldNotBeTarget()),
  );
}
export function getFloodgate(cards, canBeTarget = false) {
  return cards.find(
    (card) =>
      card?.data != null &&
      card.isFloodgate() &&
      card.isFaceup() &&
      (!canBeTarget || !card.isShouldNotBeTarget()),
  );
}
export function getFirstMatchingCard(cards, filter) {
  return cards.find((card) => card?.data != null && filter(card));
}
export function getFirstMatchingFaceupCard(cards, filter) {
  return cards.find(
    (card) => card?.data != null && card.isFaceup() && filter(card),
  );
}
export function getMatchingCards(cards, filter) {
  return cards.filter((card) => card?.data != null && filter(card));
}
export function getMatchingCardsCount(cards, filter) {
  return cards.filter((card) => card?.data != null && filter(card)).length;
}
export function isExistingMatchingCard(cards, filter, count = 1) {
  return getMatchingCardsCount(cards, filter) >= count;
}
export function getShouldBeDisabledBeforeItUseEffectMonster(
  cards,
  canBeTarget = true,
) {
  return cards.find(
    (card) =>
      card?.data != null &&
      card.isMonsterShouldBeDisabledBeforeItUseEffect() &&
      card.isFaceup() &&
      (!canBeTarget || !card.isShouldNotBeTarget()),
  );
}
export function getCombinations(elements, k) {
  return k === 0
    ? [[]]
    : elements.flatMap((e, i) =>
        getCombinations(elements.slice(i + 1), k - 1).map((c) => [e].concat(c)),
      );
}
