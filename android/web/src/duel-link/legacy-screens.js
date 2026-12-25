// The roguelike's pages about legacy cards (game/run/legacy_cards.py): the three cards a winner keeps for every later run,
// and the points that raise their rarity.
import { button, cardItem } from "./campaign-items.js";

const SLOTS = 3; // legacy_cards.SLOTS
// legacy_cards.PRICES, with the names the player reads.
const RARITIES = [
  ["R", "RARE", 1],
  ["SR", "SUPER RARE", 2],
  ["UR", "ULTRA RARE", 4],
  ["FF", "FULL FRAME", 6],
];

const pointsText = (points) => `${points} ${points === 1 ? "point" : "points"}`;
const mayChoose = (profile) => !!profile.legacy?.offer?.length;

// The list with `id` in it, or without it when it was there.
export const toggled = (ids, id) =>
  ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id];

// The way to these pages, for whoever has won a run.
export function legacyButton(profile) {
  if (mayChoose(profile))
    return [
      button(`CHOOSE ${SLOTS} CARDS TO KEEP`, ["show", "legacy-keep"], {
        primary: true,
      }),
    ];
  return profile.legacy?.cards?.length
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
  return {
    title: "LEGACY CARDS",
    note: "In your deck at the start of every run. Tap a card to raise its rarity.",
    stats: [["POINTS", legacy.points]],
    sections: [
      {
        big: true,
        items: legacy.cards.map((id) =>
          cardItem(id, { badge: true, extras: rarityButtons(id, legacy) }),
        ),
      },
    ],
    buttons: legacyButton(profile).filter(() => mayChoose(profile)),
    back: ["show", "start"],
  };
}

// The choice after a win, among the run's cards and those kept before.
export function keepScreen({ profile }, picked) {
  const { cards, offer, points } = profile.legacy;
  const full = picked.length >= SLOTS;
  const rest = offer.filter((id) => !picked.includes(id));
  return {
    title: "YOUR LEGACY",
    note: `These ${SLOTS} will start every later run with you.`,
    stats: [["POINTS", points]],
    sections: [
      {
        title: `YOU KEEP  ·  ${picked.length} OF ${SLOTS}`,
        items: picked.map((id) =>
          cardItem(id, { send: ["legacy-toggle", id], verb: "TAKE BACK" }),
        ),
      },
      {
        title: "CARDS OF YOUR RUN",
        items: rest.map((id) =>
          cardItem(id, {
            held: cards.includes(id),
            ...(full ? {} : { send: ["legacy-toggle", id], verb: "CHOOSE" }),
          }),
        ),
      },
    ],
    buttons: [
      button("KEEP THESE", ["legacy-keep", picked], {
        primary: true,
        disabled: !picked.length,
        ...(full
          ? {}
          : { confirm: `You can keep ${SLOTS} cards but chose fewer.` }),
      }),
    ],
    back: ["show", "start"],
  };
}
