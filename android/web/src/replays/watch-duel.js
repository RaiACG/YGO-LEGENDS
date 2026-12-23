// Watch CPU duel and Run History replays on the real duel screen (user, 2026-12-10: "improve the animations and look of
// watching replays or cpu duels, make it look like a normal singleplayer game when it comes to the animations and
// movements of things"). The viewers (cpu-viewer.js, duel-replay-viewer.js) still own the engine and step it; each step
// goes to mobile.js's spectated-duel presenter (showTagDuel), the path room spectators use, so cards move, attack, flip
// and burst exactly as in a solo duel. This file turns the viewer's own engine into that presenter's snapshot from side 0
// (the player in a replay, the first CPU in a CPU duel) and draws the playback bar over the board.
//
// The engine itself is never put into PvP mode: its CPU logic reads that flag, and a CPU duel or replay must play out
// exactly as it did. With Reveal off, side 1's hand and face-down cards stay hidden, as in a solo duel; Reveal shows them.
import { L } from "../engine/duel.js";

// tag: a watched Tag tournament duel's {names: [[a, a's partner], [b, b's partner]], activeSeats} (cpu-viewer.js).
const FACE_UP = 5; // POS_FACEUP (face-up Attack | Defense): a card without it is face-down
export function watchSnapshot(
  engine,
  state,
  {
    reveal = false,
    key = "watch",
    responseNumber = 0,
    names = ["", ""],
    tag = null,
  } = {},
) {
  const snapshot = structuredClone(state);
  // A watcher is neutral: both duelists' Deck and Extra Deck can be opened (Xaddgx, Discord Dec 15: the second one was blocked).
  for (const p of [0, 1]) {
    snapshot.players[p].extraCards = engine.query(p, L.EXTRA);
    snapshot.players[p].deckCards = engine
      .query(p, L.DECK)
      .filter(Boolean)
      .map((card) => card.code)
      .sort((a, b) => a - b);
  }
  const reveals = {},
    enemy = snapshot.players[1];
  if (reveal) {
    enemy.hand = engine.query(1, L.HAND).map((card) => card && { ...card });
    for (const card of enemy.hand)
      if (card?.code) reveals["1:" + card.sequence] = card.code;
    // "Reveal hands / sets" shows the Set cards too (Nori, Discord Dec 12: in a tournament the opponent's face-down cards
    // stayed hidden). The duel screen draws a watchRevealed Set card face up with a SET badge, on both sides.
    for (const side of snapshot.players)
      for (const zone of ["monsters", "spells"])
        side[zone] = (side[zone] || []).map((c) =>
          c && c.code && !(c.position & 5)
            ? { ...c, rememberedCode: c.code, watchRevealed: true }
            : c,
        );
  } else {
    enemy.hand = (enemy.hand || []).map((card, sequence) =>
      card &&
      engine.handRevealed(0, {
        ...card,
        controller: 1,
        location: L.HAND,
        sequence,
      })
        ? card
        : card
          ? { code: 0 }
          : card,
    );
    for (const zone of ["monsters", "spells"]) {
      const location = zone === "monsters" ? L.MZONE : L.SZONE;
      enemy[zone] = (enemy[zone] || []).map((card) => {
        if (!card || card.position & FACE_UP) return card;
        const known = engine.knownFieldCard(0, {
          ...card,
          controller: 1,
          location,
        });
        return {
          controller: 1,
          location,
          sequence: card.sequence,
          position: card.position,
          code: known,
          rememberedCode: known,
        };
      });
    }
    enemy.banished = (enemy.banished || []).map((card) =>
      card && !(card.position & FACE_UP)
        ? { code: 0, position: card.position }
        : card,
    );
  }
  for (const [place, code] of Object.entries(engine.revealedHands?.[0] || {}))
    reveals[place] ??= code;
  snapshot.pending = null;
  snapshot.tag = {
    presentationDuel: key,
    activeSeats: tag ? [...tag.activeSeats] : [0, 0],
    names: tag
      ? tag.names
      : [
          [names[0], ""],
          [names[1], ""],
        ],
    responseNumber,
    pvp: true,
    localSeat: 0,
    spectator: true,
    canRespond: false,
    waitingForPartner: false,
    waitingForOpponent: false,
    ui: {
      chainDepth: engine.chainDepth,
      activeChain: (engine.activeChain || []).map((link) => ({
        code: link.code,
        link: link.link,
      })),
      inDamageStep: !!engine.inDamageStep,
      selectionHint: null,
      materialSubject: null,
      attacker: null,
      logs: engine.logs,
      effect: engine.effect?.code ? { code: engine.effect.code } : null,
      resolvingChain: engine.resolvingChain || 0,
      forcedSource: engine.forcedSource || 0,
      revealedHands: [reveals, {}],
      aiModifiers: null,
    },
  };
  return snapshot;
}

// What side 0 may see move: a card of side 1 that is not shown face up keeps its back while it travels, unless revealed.
// Filters the animation cues like watchSnapshot hides cards: unless Reveal is on, a side-1 card moving to a place where it is
// not face up is drawn as a card back (code 0), and private reveal cues are dropped.
export function watchCues(cues, reveal = false) {
  if (reveal) return cues;
  const foe = (place) => place?.controller === 1;
  return cues
    .filter(
      (cue) =>
        cue.kind !== "reveal" || cue.public === true || cue.audience === 0,
    )
    .map((cue) =>
      cue.kind === "move" &&
      (foe(cue.from) || foe(cue.to)) &&
      !(cue.to?.position & FACE_UP)
        ? { ...cue, code: 0 }
        : cue,
    );
}

// The pause after a step's animations, per speed (the viewers' step gaps: 1400, 700, 400 (2x, user Dec 10), 250 and 60 ms). 10x skips the
// animations themselves (watchFast), so a long duel can still be skimmed.
export const watchDelay = (speed) =>
  speed >= 1400
    ? 900
    : speed >= 700
      ? 350
      : speed >= 400
        ? 180
        : speed >= 250
          ? 80
          : 0;
// At 10x (step gap 60 ms) the animations are skipped.
export const watchFast = (speed) => speed < 250;

// Escapes text for HTML.
const esc = (text) =>
  String(text ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
// The playback bar over the duel screen: the viewers' own controls, as before (user, Dec 10: "keep the controls the same as
// they were literally just change the animations"). Its buttons carry the viewers' data-cpu actions; extra is the
// replay's relic and curse buttons (duel-replay-viewer.js modifiersMarkup). replay: no Matchup, Restart for Replay seed.
// bracket: a tournament duel (cpu-tournament.js), whose Bracket button goes back to the bracket. A plain watched duel has no
// Matchup button: its Exit goes back to the duelist selection (Xaddgx, Discord Dec 15). skip: that duel's skip
// label; the button plays the match out at once and goes back to the bracket (user, Dec 13).
export function watchBarMarkup({
  paused,
  finished,
  status,
  speed,
  reveal,
  canBack,
  canFlag,
  replay,
  extra = "",
  bracket = false,
  skip = "",
}) {
  // [step gap in ms, label]: a smaller gap is faster.
  const speeds = [
    [1400, "0.5×"],
    [700, "1×"],
    [400, "2×"],
    [250, "3×"],
    [60, "10×"],
  ];
  return (
    `<span class="watch-status" role="status">${esc(status)}</span><div class="watch-buttons">` +
    `<button type="button" data-cpu="pause" ${finished ? "disabled" : ""}>${paused ? "Play" : "Pause"}</button>` +
    `<select data-watch-speed aria-label="Playback speed">${speeds.map(([gap, label]) => `<option value="${gap}" ${gap === speed ? "selected" : ""}>${label}</option>`).join("")}</select>` +
    `<button type="button" data-cpu="back" ${canBack ? "" : "disabled"}>Step back</button>` +
    `<button type="button" data-cpu="step" ${finished ? "disabled" : ""}>Step</button>` +
    `<button type="button" data-cpu="reveal">${reveal ? "Hide hands / sets" : "Reveal hands / sets"}</button>` +
    `<button type="button" data-cpu="log">Log</button>` +
    (canFlag
      ? `<button type="button" data-cpu="flag">Flag behaviour</button>`
      : "") +
    `<button type="button" data-cpu="restart">${replay ? "Restart" : "Replay seed"}</button>` +
    (bracket && skip && !finished
      ? `<button type="button" data-cpu="t-skip-live">${esc(skip)}</button>`
      : "") +
    (bracket && !replay
      ? `<button type="button" data-cpu="setup">Bracket</button>`
      : "") +
    `<button type="button" data-cpu="${replay || bracket ? "exit" : "setup"}">Exit</button></div>${extra}`
  );
}
