// The choices a run still owes its relics. Used by choice-relics-ui.js (the web client's windows) and
// duel-link/campaign-screens.js.

// Set It Up (shadow relic) and Lucky Loot (fused), 2026-12-09: a card to pick, as relics_dec9b.pending_choice works it out.
export function pendingCardChoice(run) {
  if (!run || run.challenge_level === -1) return null;
  const chosen = run.set_it_up_cards || [],
    left =
      (run.artifacts || []).filter((key) => key === "cursed_set_it_up").length -
      chosen.length;
  if (left > 0) {
    const deck = [
      ...new Set(
        (run.selected || [])
          .map((index) => run.pool?.[index])
          .filter((id) => id != null && !chosen.includes(id)),
      ),
    ];
    if (deck.length) return { kind: "set_it_up", cards: deck, left };
  }
  const loot = run.lucky_loot;
  if (loot?.left > 0 && loot.cards?.length)
    return { kind: "lucky_loot", cards: loot.cards, left: loot.left };
  return null;
}
// True while the run still owes the player a choice: a relic offer, Card Picks, Name Changer picks or weight picks.
export function pendingRelicChoice(run) {
  return (
    !!run &&
    run.challenge_level !== -1 &&
    (!!run.relic_offer?.options?.length ||
      (run.card_picks || 0) > 0 ||
      (run.name_change_picks || 0) > 0 ||
      (run.weight_picks?.length || 0) > 0)
  );
}
