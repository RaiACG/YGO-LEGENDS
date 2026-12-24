// The cards outside the campaign pool (public/all-cards.json, tools/all_cards.py): the Deck editor and Free Duels
// offer them; packs, relics, the Collection and everything else in a run use isPoolCard to leave them out. Their pictures
// load when first shown (card.onDemand).
import { modCardPicture } from "../mods/mod-card-picture.js";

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

const CARD_PICTURE = /assets\/cards\/(\d+)\.jpg$/;

// An added card whose picture cannot be downloaded (offline, or one of the few tokens nobody has a scan of) shows a drawn
// card with its name and text instead, for the rest of the session. cardsById and cardImages are mobile.js's tables.
export function drawMissingPictures(cardsById, cardImages) {
  document.addEventListener(
    "error",
    ({ target }) => {
      const id = Number(CARD_PICTURE.exec(target?.src || "")?.[1]),
        card = cardsById.get(id);
      if (!card || isPoolCard(card)) return;
      if (!cardImages.has(id)) cardImages.set(id, modCardPicture(card));
      target.src = cardImages.get(id);
    },
    true, // a picture's error event does not bubble
  );
}

// The added cards the given decks ({main, extra}) use; the Python campaign needs their rows for a Free Duel.
export function addedCardsIn(content, decks) {
  const used = new Set(decks.flatMap((deck) => [...deck.main, ...deck.extra]));
  return content.cards.filter((card) => !isPoolCard(card) && used.has(card.id));
}
