// A move of the player that is not cast yet (duel-host.js): a Summon, a Set, an activation or an attack for which they
// still choose costs, targets, materials or a zone. The screen sees nothing of it before it is over, so that it can be
// taken back: the engine then plays the duel's answers up to it once more.
import { B, I, L, M, R } from "../engine/duel.js";
import { isExtraDeckCard } from "../engine/extra-deck.js";

const PLAYER = 0;
const TYPE_RITUAL = 0x80;
const MOVES = {
  [R.SELECT_IDLECMD]: [
    I.SELECT_SUMMON,
    I.SELECT_SPECIAL_SUMMON,
    I.SELECT_MONSTER_SET,
    I.SELECT_SPELL_SET,
    I.SELECT_ACTIVATE,
  ],
  [R.SELECT_BATTLECMD]: [B.SELECT_BATTLE, B.SELECT_CHAIN],
};
// The screen's words for using an effect (DuelHost.wayToAct): its text is read before it is cast.
const ACTIVATIONS = ["activate", "effect"];
// What the engine may tell while a move stays open. All else, such as a draw, a coin or a card shown to the players,
// tells the player something new: from then on it counts.
const QUIET = new Set([
  M.HINT,
  M.CARD_HINT,
  M.CHAINING,
  M.CHAINED,
  M.CHAIN_SOLVING,
  M.MOVE,
  M.SHUFFLE_HAND,
  M.PAY_LPCOST,
  M.BECOME_TARGET,
  M.CARD_SELECTED,
  M.REMOVE_COUNTER,
  M.SELECT_CARD,
  M.SELECT_UNSELECT_CARD,
  M.SELECT_TRIBUTE,
  M.SELECT_SUM,
  M.SELECT_PLACE,
  M.SELECT_DISFIELD,
  M.SELECT_POSITION,
  M.SELECT_OPTION,
  M.SELECT_YESNO,
  M.SELECT_EFFECTYN,
  M.SELECT_COUNTER,
  M.SELECT_CHAIN,
  M.ANNOUNCE_RACE,
  M.ANNOUNCE_ATTRIB,
  M.ANNOUNCE_NUMBER,
  M.ANNOUNCE_CARD,
]);
const COMMANDS = [M.SELECT_IDLECMD, M.SELECT_BATTLECMD];

const passes = (answer) =>
  answer.type === R.SELECT_CHAIN && answer.index === null;

export class OpenMove {
  static begins(answer) {
    return !!MOVES[answer.type]?.includes(answer.action);
  }

  // option: what the player chose, as the screen knows it. sure: they have read what it does. start: DuelHost.mark().
  constructor(option, sure, start) {
    this.option = option;
    this.sure = sure || !ACTIVATIONS.includes(option.action);
    this.start = start;
    this.known = false; // something happened that cannot be taken back
    this.moved = false; // cards are no longer where the screen shows them
    this.leftField = false;
    this.unsaved = [];
    this.unheard = []; // messages the CPU's plan has not been told
  }

  watch(message) {
    this.unheard.push(message);
    if (!QUIET.has(message.type)) this.known = true;
    if (message.type !== M.MOVE) return;
    this.moved = true;
    const from = message.from?.location;
    if (from === L.DECK) this.known = true;
    if (from & (L.MZONE | L.SZONE)) this.leftField = true;
  }

  // Where the move stands, for goBack().
  mark() {
    const { known, moved, leftField, unsaved, unheard } = this;
    return {
      flags: { known, moved, leftField },
      unsaved: unsaved.length,
      unheard: unheard.length,
    };
  }

  goBack({ flags, unsaved, unheard }) {
    Object.assign(this, flags);
    this.unsaved.length = unsaved;
    this.unheard.length = unheard;
  }

  // An answer just given; the CPU's counts unless it lets the move pass.
  answers(player, answer) {
    if (player !== PLAYER && !passes(answer)) this.known = true;
  }

  // Whether nothing is left to choose for the move when the engine asks this. A zone that has just become free still
  // looks taken on the screen, so the zones are shown as they are.
  isOver(prompt) {
    const { type, player } = prompt;
    if (this.known || COMMANDS.includes(type)) return true;
    if (type === M.SELECT_CHAIN) return player === PLAYER;
    return type === M.SELECT_PLACE && this.leftField;
  }
}

// The card a choice is for, and what it needs: the materials of an Extra Deck monster, the Level of a Ritual Monster or
// else the text of the effect.
export function wantedCard(engine, card, text = "") {
  const { code } = card;
  const known = engine.cards.get(code);
  const [materials] = (known?.desc || "").split(/\r?\n/);
  const ritual = engine.data[code]?.type & TYPE_RITUAL;
  return {
    code,
    name: engine.name(code),
    text: isExtraDeckCard(known)
      ? materials
      : ritual && !text
        ? `Ritual Monster · Level ${engine.data[code].level}`
        : text,
  };
}

// Whether a chosen card is one that materials are then chosen for.
export const needsMaterials = (engine, card) =>
  card.location === L.EXTRA ||
  (card.location === L.HAND && !!(engine.data[card.code]?.type & TYPE_RITUAL));
