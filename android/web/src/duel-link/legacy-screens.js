// The roguelike's pages about legacy cards (game/run/legacy_cards.py): the cards won for every later run, and the points
// that raise their rarity.
import { button, cardItem } from "./campaign-items.js";

const COPIES = 3; // legacy_cards.COPIES
const FEW = 6; // cards shown large
// legacy_cards.PRICES, with the names the player reads.
const RARITIES = [
  ["R", "RARE", 1],
  ["SR", "SUPER RARE", 2],
  ["UR", "ULTRA RARE", 4],
  ["FF", "FULL FRAME", 6],
];

const pointsText = (points) => `${points} ${points === 1 ? "point" : "points"}`;

// The way to these pages, for whoever has won a run.
export function legacyButton({ legacy }) {
  if (legacy?.picks)
    return [
      button("CHOOSE A LEGACY CARD", ["show", "legacy-keep"], {
        primary: true,
      }),
    ];
  return legacy?.chosen?.length
    ? [button("LEGACY CARDS", ["show", "legacy"])]
    : [];
}

// A button for every rarity the card can be shown in. The screen leaves out those it has or cannot have (`rarity`).
function rarityButtons(id, { points, rarities }) {
  const { shown, paid = 0 } = rarities[id] ?? {};
  return RARITIES.filter(([rarity]) => rarity !== shown).map(
    ([rarity, name, price]) => {
      const cost = Math.max(0, price - paid);
      return button(
        cost ? `${name}  ·  ${pointsText(cost)}` : name,
        ["legacy-rarity", { card: id, rarity }],
        { rarity, disabled: cost > points },
      );
    },
  );
}

export function legacyScreen({ profile }) {
  const { legacy } = profile;
  const list = (title, ids) => ({
    title,
    big: ids.length <= FEW,
    items: [...Map.groupBy(ids, (id) => id)].map(([id, copies]) =>
      cardItem(id, {
        badge: true,
        owned: copies.length > 1 ? copies.length : 0,
        extras: rarityButtons(id, legacy),
      }),
    ),
  });
  return {
    title: "LEGACY CARDS",
    note: "Yours in every run. Tap a card to raise its rarity.",
    stats: [["POINTS", legacy.points]],
    sections: [
      list("CHOSEN  ·  start in your deck", legacy.chosen),
      list("FOUND  ·  start in your collection", legacy.found),
    ],
    buttons: legacy.picks ? legacyButton(profile) : [],
    back: ["show", "start"],
  };
}

// The choice after a win, among the run's cards.
export function keepScreen({ profile }) {
  const { chosen, offer, points } = profile.legacy;
  const copies = (id) => chosen.filter((one) => one === id).length;
  return {
    title: "YOUR LEGACY",
    note: "Choose a card for every later run. Two random ones join it.",
    stats: [["POINTS", points]],
    sections: [
      {
        title: "CARDS OF YOUR RUN",
        items: offer.map((id) =>
          cardItem(id, {
            owned: copies(id),
            ...(copies(id) < COPIES
              ? { send: ["legacy-keep", id], verb: "KEEP THIS CARD" }
              : {}),
          }),
        ),
      },
    ],
    back: ["show", "start"],
  };
}
