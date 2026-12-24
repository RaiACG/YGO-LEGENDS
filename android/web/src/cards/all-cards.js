// The cards outside the campaign pool (public/all-cards.json, tools/all_cards.py): the Deck editor and Free Duels
// offer them; packs, relics, the Collection and everything else in a run use isPoolCard to leave them out. Their pictures
// load when first shown (card.onDemand).

// Is this one of the campaign's own cards?
export const isPoolCard = (card) => !card.onDemand;

// Adds them to the game content. A build without the file keeps the pool as it is, and a card a mod already added stays.
export async function addAllCards(content) {
  const response = await fetch("all-cards.json", { cache: "no-store" });
  if (!response.ok) return;
  const { cards, tokens } = await response.json();
  const known = new Set(
    [...content.cards, ...(content.tokenCards || [])].map((card) =>
      Number(card.id),
    ),
  );
  const isNew = (card) => !known.has(card.id);
  content.cards = content.cards.concat(cards.filter(isNew));
  content.tokenCards = (content.tokenCards || []).concat(tokens.filter(isNew));
}

// The added cards the given decks ({main, extra}) use; the Python campaign needs their rows for a Free Duel.
export function addedCardsIn(content, decks) {
  const used = new Set(decks.flatMap((deck) => [...deck.main, ...deck.extra]));
  return content.cards.filter((card) => !isPoolCard(card) && used.has(card.id));
}
