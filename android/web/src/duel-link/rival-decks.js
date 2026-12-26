// The strongest decks of the downloaded duelists (all-eras.js) nearly all hold the same two Torrential Tributes, so every
// late duel wiped the field the same way (user, 2026-12-26). Only some duelists keep one; the other copies make room for
// more of the deck's own small monsters.
const TORRENTIAL_TRIBUTE = 53582587;
const TOP_DECK = /^decks\/rd-[a-z0-9]+-(\d+)-t3.*\.ydk$/;
// One duelist in this many keeps a copy.
const KEEPS_ONE = 4;
const MOST_COPIES = 3;
const SMALL_LEVEL = 4;
const TYPE_MONSTER = 1;
const LEVEL_BITS = 0xff; // a Pendulum Monster's scales are in the bits above
const MAIN_END = "#extra";

const isSmall = ({ data } = {}) =>
  !!data &&
  !!(data.type & TYPE_MONSTER) &&
  (data.level & LEVEL_BITS) <= SMALL_LEVEL;

// The cards that take `room` places: monsters the deck already holds twice come first, as those it is built around.
function reinforcements(main, room, cards) {
  const copies = new Map();
  for (const id of main) copies.set(id, (copies.get(id) || 0) + 1);
  return [...copies]
    .filter(([id, count]) => count < MOST_COPIES && isSmall(cards.get(id)))
    .sort(([, a], [, b]) => b - a)
    .slice(0, room)
    .map(([id]) => id);
}

// deck: a .ydk file's text. keep: how many Torrential Tributes stay.
export function withoutFlood(deck, keep, cards) {
  const end = deck.indexOf(MAIN_END);
  const lines = deck.slice(0, end).split("\n");
  const isFlood = (line) => Number(line) === TORRENTIAL_TRIBUTE;
  const spare = lines.filter(isFlood).length - keep;
  if (end < 0 || spare <= 0) return deck;
  const main = lines.map(Number).filter(Boolean);
  const added = reinforcements(main, spare, cards);
  return (
    lines
      .map((line) => (isFlood(line) && added.length ? added.pop() : line))
      .join("\n") + deck.slice(end)
  );
}

// texts: the downloaded files, {path: text}. cards: every card by its id.
export function variedDecks(texts, cards) {
  return Object.fromEntries(
    Object.entries(texts).map(([path, text]) => {
      const [, duelist] = TOP_DECK.exec(path) || [];
      if (!duelist) return [path, text];
      const keep = Number(duelist) % KEEPS_ONE ? 0 : 1;
      return [path, withoutFlood(text, keep, cards)];
    }),
  );
}
