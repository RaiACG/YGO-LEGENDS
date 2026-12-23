// Win animations for mod win conditions (review Dec 23b, the user: "allow the alternate win to play that same
// animation but with the players' custom cards that were used. Also allow for code so people can make their own
// animations. Allow for tying animations to win cons by tying them to a card effect").
// No imports, so the finale (exodia-finale.js) and the tests can use it alone; mod-win-animations.js fills it from the mods.
//
// Which finale a win plays (winFinale): the duel engine gives the winning cards and the animation the card's script
// named (win-source.js: Duel.Win(tp,reason,"name",g)). A mod card can also name one in cards/cards.json
// ("win_animation", and "win_cards" for the pictures to show). The game's own wins (Exodia, Final Countdown, Destiny
// Board) keep their finales; a win whose cards include a mod's card plays:
//   "pieces"     the Exodia finale with those cards (the default),
//   "countdown"  the Final Countdown finale with the first of them,
//   "none"       no finale, the usual end of a duel,
//   "<name>"     a mod's own, registered by code/main.js: api.winAnimation({id, play(stage, ctx)}).
export const BUILT_IN = ["pieces", "countdown", "none"];
// The game's own card wins and the card each needs among the winning cards (or no cards known at all) to stay itself.
const OFFICIAL = { 16: 33396948, 17: 95308449, 21: 94212438 };
const MAX_CARDS = 10;
const ID = /^[a-z0-9][\w-]{0,39}$/i;
const cardWins = new Map(), // card id -> {animation, cards}
  modCards = new Set(), // every card id a mod adds or changes
  animations = new Map(); // "<mod>:<id>" and "<id>" -> {mod, id, play}

export const isModCardId = (id) =>
  modCards.has(Number(id)) ||
  (Number(id) >= 201000000 && Number(id) < 300000000);
// From a mod's cards/cards.json: {id, win_animation, win_cards}. Also the ids of the cards it adds (isModCardId); a
// changed game card ({changed: true}) counts only when it names a win animation or cards.
export function setModCardWins(rows) {
  cardWins.clear();
  modCards.clear();
  for (const r of rows || []) {
    const id = Number(r?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    if (!r.changed) modCards.add(id);
    const animation = String(r.win_animation || "").trim();
    const cards = (Array.isArray(r.win_cards) ? r.win_cards : [])
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0);
    if (animation || cards.length) cardWins.set(id, { animation, cards });
  }
}
export function registerWinAnimation(mod, def) {
  if (!def || typeof def !== "object" || !ID.test(String(def.id || "")))
    throw Error("a win animation needs an id (letters, digits, - or _)");
  if (BUILT_IN.includes(String(def.id).toLowerCase()))
    throw Error(`"${def.id}" is one of the game's own win animations`);
  if (typeof def.play !== "function")
    throw Error(`win animation "${def.id}" needs a play(stage, ctx) function`);
  const entry = { mod: String(mod), id: String(def.id), play: def.play };
  animations.set(`${mod}:${def.id}`, entry);
  animations.set(String(def.id), entry); // a card names it without its mod; the last mod's wins
}
export const winAnimation = (name) => animations.get(String(name)) || null;
export function clearWinAnimations() {
  animations.clear();
  cardWins.clear();
  modCards.clear();
}

// {animation, cards} for a win (snapshot.finished), or null when the game's own finale (or none) plays as before.
export function winFinale(result) {
  const reason = Number(result?.reason);
  if (!(reason >= 16)) return null; // LP, deck-out, surrender and time are no card wins
  let cards = (Array.isArray(result?.cards) ? result.cards : [])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);
  let animation = String(result?.animation || "").trim();
  // A card's mod data: its animation and the pictures to show.
  const own = cards.map((id) => cardWins.get(id)).find(Boolean);
  if (own) {
    animation ||= own.animation;
    if (own.cards.length) cards = own.cards;
  }
  const mod = cards.some(isModCardId);
  if (!animation) {
    if (!mod) return null;
    if (OFFICIAL[reason] && cards.includes(OFFICIAL[reason])) return null;
    animation = "pieces";
  }
  if (animation === "none") return { animation, cards: [] };
  if (!BUILT_IN.includes(animation) && !winAnimation(animation))
    animation = "pieces"; // a name no mod registered (mod off, a typo): the default
  cards = [...new Set(cards)].slice(0, MAX_CARDS);
  // The game's finales show cards; a mod's own animation may show none.
  if (!cards.length && BUILT_IN.includes(animation)) return null;
  return { animation, cards };
}
