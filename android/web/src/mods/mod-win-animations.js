// Mods' win animations (review Dec 23b; win-animations.js has the rules). Read once when this module loads (mod-loader.js
// awaits the mods at its top level): every card a mod adds or changes in cards/cards.json, with its "win_animation" and
// "win_cards" when it names them. Code animations come from code/main.js (mobile.js modStartup: api.winAnimation).
import { modFiles } from "./mod-loader.js";
import { setModCardWins } from "../duel/win-animations.js";

export function modWinRows(files) {
  const rows = [];
  for (const { data } of files || []) {
    for (const c of Array.isArray(data?.add) ? data.add : [])
      if (c && typeof c === "object") rows.push(c);
    for (const [id, change] of Object.entries(data?.change || {}))
      if (change && typeof change === "object")
        rows.push({ ...change, id, changed: true });
  }
  return rows;
}
setModCardWins(modWinRows(modFiles("cards/cards.json")));
