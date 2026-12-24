// How to play Atem - Dark Magician and Osiris.
import { ExecutorType } from "../constants.js";
import { AtemDarkMagicianExecutor } from "./atem-dark-magician.js";
import * as GodLine from "../god-line.js";
const planned = (type, cardId, func) => ({ type, cardId, func });

export class AtemOsirisExecutor extends AtemDarkMagicianExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    GodLine.install(this, GodLine.Osiris);
    // Osiris gains 1000 ATK per card in hand. Keep optional sets for a later turn.
    for (const action of this.executors) {
      if (action.type === ExecutorType.SpellSet) {
        this.executors[this.executors.indexOf(action)] = planned(
          action.type,
          action.cardId,
          () =>
            (!this.bot.hasInMonstersZone(GodLine.Osiris) ||
              this.bot.hand.length > 4) &&
            (action.func == null || action.func()),
        );
      }
    }
  }
}

export default AtemOsirisExecutor;
