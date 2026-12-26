// The roguelike's records (user, 2026-12-26): what the player reached, the trophies of the bosses they beat
// (game/run/trophies.py), and the cards their Decks played most.
import { cardItem, personItem, relicItem } from "./campaign-items.js";

const MOST_PLAYED = 12;
const LEAST_RUNS = 2; // a card of one run only is no favourite

const topOf = (rows, field) =>
  Math.max(0, ...rows.map((row) => row[field] || 0));

// The cards of most runs' Decks, each Deck counted once: [[card, runs]].
function favourites(history) {
  const runs = new Map();
  for (const { deck = [] } of history)
    for (const id of new Set(deck)) runs.set(id, (runs.get(id) || 0) + 1);
  return [...runs]
    .filter(([, count]) => count >= LEAST_RUNS)
    .sort(([, a], [, b]) => b - a)
    .slice(0, MOST_PLAYED);
}

function numbers({ history, profile }) {
  const levels = Object.values(profile.character_levels ?? {}).map(Number);
  const best = Math.max(-1, ...levels);
  return [
    ["Runs played", profile.runs ?? 0],
    ["Runs won", profile.wins ?? 0],
    ["Duels won", profile.victories ?? 0],
    ["Highest level beaten", best < 0 ? "None yet" : best],
    ["Furthest loop", history.length ? topOf(history, "loop") + 1 : "None yet"],
    ["Hardest hit", profile.best_hit ?? 0],
    ["Most coins from one duel", profile.best_payout ?? 0],
  ].map(([label, value]) => [label, String(value)]);
}

function trophySections({ content, trophies }) {
  const { bosses, relics, count } = trophies;
  if (!bosses.length) return [];
  const beaten = bosses.filter((boss) => boss.beaten);
  const open = bosses.filter((boss) => !boss.beaten);
  const people = (rows, more) =>
    rows.map(({ id }) => personItem(content, id, more));
  return [
    {
      title: `Trophy wall  ·  ${beaten.length} of ${bosses.length}`,
      items: people(beaten, { text: "Beaten" }),
    },
    {
      title: "Trophy relics  ·  for your own duelist",
      items: relics.map(({ id, needs }) =>
        relicItem(content, id, {
          locked: count < needs,
          tags: [`${needs} trophies`],
        }),
      ),
    },
    ...(open.length
      ? [
          {
            title: "Bosses still to beat",
            items: people(open, { text: "No trophy yet", locked: true }),
          },
        ]
      : []),
  ];
}

function levelSection({ content, profile }) {
  const rows = Object.entries(profile.character_levels ?? {})
    .filter(([id, level]) => content.characters[id] && level >= 0)
    .sort(([, a], [, b]) => b - a);
  return rows.length
    ? [
        {
          title: "Highest level of each duelist",
          items: rows.map(([id, level]) =>
            personItem(content, Number(id), { text: `Level ${level} beaten` }),
          ),
        },
      ]
    : [];
}

export function recordsScreen(state) {
  const played = favourites(state.history);
  return {
    title: "RECORDS",
    sections: [
      { title: "Your runs", lines: numbers(state) },
      ...trophySections(state),
      ...levelSection(state),
      ...(played.length
        ? [
            {
              title: "Your most played cards  ·  how many runs",
              items: played.map(([id, count]) =>
                cardItem(id, { owned: count }),
              ),
            },
          ]
        : []),
    ],
    back: ["show", "start"],
  };
}
