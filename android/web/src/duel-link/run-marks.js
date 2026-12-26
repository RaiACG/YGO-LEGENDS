// What Challenge Levels and the rival (game/run/rival.py) change on a run's screens.
const DEARER_SHOP_LEVEL = 9; // challenge_levels.DEARER_SHOP_LEVEL
const DEARER_PERCENT = 25; // challenge_levels.DEARER_PERCENT
const BONUS_COINS = 100; // rival.BONUS_COINS

// A price of the shop as the run's level has it (challenge_levels.shop_price).
export const dearerShop = (run, coins) =>
  run.challenge_level >= DEARER_SHOP_LEVEL
    ? Math.floor((coins * (100 + DEARER_PERCENT)) / 100)
    : coins;

export const rivalTag = `YOUR RIVAL  ·  +${BONUS_COINS} coins`;

// Whether `id` is the rival, waiting in the next duel.
export const isRival = ({ rival, round, loop, encore_active: encore }, id) =>
  !!rival && !loop && !encore && rival.round === round && rival.opponent === id;
