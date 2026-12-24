// What Synchro, Xyz, Pendulum and Link cards add to the duel screen (engine/modern-rules.js): the Extra Monster Zones, and
// the Link Arrows, Xyz Materials and Pendulum Scales drawn on a card. Used by mobile.js (the duel) and cpu-viewer.js.
import { TYPE_LINK, TYPE_PENDULUM, TYPE_XYZ } from "../engine/modern-rules.js";
import { statText } from "../engine/stat-cap.js";

const MAIN_MONSTER_ZONES = 5;
const POS_FACEUP = 5;
// The row the two zones take between the players' monsters, and their columns on the 9-column board.
export const EXTRA_ZONE_ROW = 3;
const EXTRA_ZONES = [
  { column: 4, sequences: [5, 6] },
  { column: 6, sequences: [6, 5] },
];
// Under Master Rule 5 the first and last Spell & Trap Zones are also the Pendulum Zones.
const PENDULUM_ZONES = [0, 4];
// Link Arrow bits (LINK_MARKER_*): where on the card's edge each arrow sits (-1 left or top, 0 middle, 1 right or bottom)
// and where it points, in degrees clockwise from up.
const LINK_ARROWS = [
  [0x80, 0, -1, 0],
  [0x100, 1, -1, 45],
  [0x20, 1, 0, 90],
  [0x4, 1, 1, 135],
  [0x2, 0, 1, 180],
  [0x1, -1, 1, 225],
  [0x8, -1, 0, 270],
  [0x40, -1, -1, 315],
];

// Does this duel have Extra Monster Zones? players: the snapshot's.
export const hasExtraZones = (players) =>
  players[0].monsters.length > MAIN_MONSTER_ZONES;

// Both seats' view of each Extra Monster Zone: {card, player, sequence, column, spare}. One zone is shared, so the seat
// that is not using it is `spare`: kept on the board, unseen, so cards moving there find their place.
export function extraZones(players) {
  return EXTRA_ZONES.flatMap(({ column, sequences }) => {
    const cards = sequences.map(
        (sequence, player) => players[player].monsters[sequence],
      ),
      shown = cards[1] ? 1 : 0;
    return sequences.map((sequence, player) => ({
      card: cards[player],
      player,
      sequence,
      column,
      spare: player !== shown,
    }));
  });
}

// "Level 4", "Rank 4" or "Link 2": what a monster's number is called.
export function levelName(card) {
  const type = card?.data?.type;
  return type & TYPE_LINK ? "Link" : type & TYPE_XYZ ? "Rank" : "Level";
}

// The turn count between the Extra Monster Zones; only looks that style it show it.
export const turnDial = (turn) =>
  `<div class="turn-dial" aria-hidden="true">TURN<b>${turn}</b></div>`;

// The Level, Rank or Link Rating a card on the field has now. live: the engine's card; base: its content row.
export function liveLevel(live, base) {
  const type = base.data?.type;
  if (type & TYPE_LINK) return live.link?.rating || base.level;
  if (type & TYPE_XYZ) return live.rank || base.level;
  return live.level ?? base.level;
}

// "2300 / LINK-3" for a Link Monster (it has no DEF), or null for every other card.
export const linkStats = (card, attack) =>
  card?.data?.type & TYPE_LINK
    ? `${statText(attack)} / LINK-${card.level}`
    : null;

const linkArrows = (card) =>
  LINK_ARROWS.filter(([bit]) => card.data.link_marker & bit)
    .map(
      ([, x, y, angle]) =>
        `<i style="--x:${x};--y:${y};--arrow:${angle}deg"></i>`,
    )
    .join("");

// The marks of a face-up card on the field. live: the engine's card; card: its content row.
export function modernMarks(live, card, isMonsterZone) {
  const type = card?.data?.type;
  if (!type || !(live.position & POS_FACEUP)) return "";
  if (isMonsterZone) {
    const materials = live.overlayCards?.length;
    return (
      (type & TYPE_LINK
        ? `<span class="link-arrows" aria-hidden="true">${linkArrows(card)}</span>`
        : "") +
      (materials
        ? `<span class="xyz-materials" title="Xyz Materials" aria-label="${materials} Xyz Materials">${materials}</span>`
        : "")
    );
  }
  return type & TYPE_PENDULUM && PENDULUM_ZONES.includes(live.sequence)
    ? `<span class="pendulum-scale" title="Pendulum Scale" aria-label="Pendulum Scale ${live.leftScale}">${live.leftScale}</span>`
    : "";
}
