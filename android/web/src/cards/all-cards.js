// The cards outside the campaign pool (public/all-cards.json, tools/all_cards.py): the Deck editor and Free Duels
// offer them; packs never do. Their pictures load when first shown (card.onDemand).

// Adds them to the game content. A build without the file keeps the pool as it is.
export async function addAllCards(content) {
  const response = await fetch("all-cards.json", { cache: "no-store" });
  if (!response.ok) return;
  const { cards, tokens } = await response.json();
  content.cards = content.cards.concat(cards);
  content.tokenCards = (content.tokenCards || []).concat(tokens);
}

// The added cards the given decks ({main, extra}) use; the Python campaign needs their rows for a Free Duel.
export function addedCardsIn(content, decks) {
  const used = new Set(decks.flatMap((deck) => [...deck.main, ...deck.extra]));
  return content.cards.filter((card) => card.onDemand && used.has(card.id));
}
