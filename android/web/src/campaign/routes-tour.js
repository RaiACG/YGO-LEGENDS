// First-visit tour of the opponent select screen (user, 2026-12-23: "make sure to play the tutorial for the select
// opponent screen the first time a player reaches it"). Same bubbles, dim and pointing hand as the shop tour
// (shop-tour.js); shown once per device, on the first opponent screen without a dialog or boss reveal open. Steps whose
// part this screen doesn't show (no View deck, no curses) are skipped.
import { createScreenTour } from "../shop/shop-tour.js";

const STEPS = [
  {
    part: ".routes .opponent",
    all: true,
    title: "Choose your opponent",
    text: "These are the duelists you can fight next. Pick one of them: each one offers different rewards.",
  },
  {
    part: ".routes .opponent .encounter-mystery",
    title: "Hidden opponent",
    text: "Pay the coins shown to see who this opponent is before you choose.",
  },
  {
    part: ".routes .opponent .reward.shop-category",
    title: "Shop boost",
    text: "Beat this opponent and cards of this kind appear more often in the next shop.",
  },
  {
    part: ".routes .opponent .encounter-pack",
    title: "Guaranteed pack",
    text: "Beat this opponent and the next shop always sells this booster pack. Tap it to see the cards it can contain.",
  },
  {
    part: ".routes .opponent .opponent-curses",
    title: "Curses",
    text: "This opponent duels with curses that work against you. Hold an icon (right-click on a computer) to read it.",
  },
  {
    part: '.routes .opponent [data-do="peek-deck"]',
    title: "View deck",
    text: "Look at this opponent's deck before you choose.",
  },
  {
    part: ".route-stats",
    title: "Your LP and coins",
    text: "Your Life Points carry over from duel to duel. Coins pay for the shop after each win.",
  },
  {
    part: ".run-strip",
    title: "Your run",
    text: "This track shows your duels: bosses are diamonds and the next duel is ringed in gold. Tap it to see the next boss and its curses.",
  },
  {
    part: '.routes .opponent [data-do="start"]',
    title: "Start the duel",
    text: "When you have chosen, press the sword button of that opponent to start the duel.",
  },
];

const routesTour = createScreenTour({
  key: "ygo-routes-tour-v1",
  steps: STEPS,
  closeLabel: "Close the tour",
});
export const routesTourAfterRender = routesTour.afterRender,
  closeRoutesTour = routesTour.close;
