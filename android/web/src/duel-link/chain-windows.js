// When the Godot screen asks the player to activate a card on "auto" (DuelHost.declines). The engine opens a window after
// every little thing for as long as a Set card could be used, which was up to five questions a turn (user, 2026-12-26:
// "the constant asking when someone legit prolly only breathing"). As in Master Duel, "auto" asks for:
//   - a trigger of the player's own;
//   - what the opponent does that can be answered: an activation, a Summon, an attack;
//   - a battle with a monster of the player's, in the Damage Step;
//   - the opponent's End Phase, the last chance to use what is Set.
// It asks about each of them once, and again only when another card can be used by then. The player's own turn needs no
// more: their cards are offered in the Main Phase and the Battle Phase anyway.
import { L, M } from "../engine/duel.js";
import { OcgPhase as Phase } from "../../vendor/package/dist/index.js";

const PLAYER = 0;
// spe_count: how many of the cards on offer were made for this moment; this number for a window of optional triggers.
const TRIGGERS = 0x7f;
// The engine's hint_timing in the Damage Step and at damage calculation.
const DAMAGE_STEP = 0x2000 | 0x4000;
const SUMMONS = new Set([M.SUMMONING, M.SPSUMMONING, M.FLIPSUMMONING]);

export class ChainWindows {
  constructor(engine) {
    this.engine = engine;
    this.happen("");
  }

  // kind: "summon", "attack", "end" or "" for what nobody answers to; battle: whether two monsters fight.
  happen(kind, player = PLAYER, battle = false) {
    this.last = { kind, foe: player !== PLAYER, battle };
    this.offered = new Set();
  }

  watch(message) {
    if (SUMMONS.has(message.type)) this.happen("summon", message.controller);
    else if (message.type === M.ATTACK)
      this.happen(
        "attack",
        message.card.controller,
        message.target?.location === L.MZONE,
      );
    else if (message.type === M.NEW_PHASE)
      this.happen(message.phase === Phase.END ? "end" : "", this.engine.player);
  }

  // Whether what happened last is worth a question in this window.
  matters(prompt) {
    const { kind, foe, battle } = this.last;
    if (!prompt.spe_count) return false;
    return foe
      ? kind !== ""
      : battle && !!(Number(prompt.hint_timing) & DAMAGE_STEP);
  }

  // Whether to ask the player in this window. Counts what it offers as asked about.
  asks(prompt) {
    if (prompt.spe_count === TRIGGERS) return true;
    if (this.engine.chainDepth)
      return this.engine.activeChain?.at(-1)?.player !== PLAYER;
    if (!this.matters(prompt)) return false;
    const fresh = prompt.selects.filter(({ code }) => !this.offered.has(code));
    for (const { code } of fresh) this.offered.add(code);
    return fresh.length > 0;
  }
}
