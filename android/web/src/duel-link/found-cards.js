// Cards searched among all of the game, as sections of a screen with a search field (campaign-screens.js,
// own-duelist-screens.js). The host keeps what was typed and how many are shown ("order-find", "order-more").
import { wordItem } from "./campaign-items.js";

export const SHOWN = 60; // cards listed at first, and how many more each time

// itemOf(id): the item of a found card.
export function foundSections(finder, { find, shown }, itemOf) {
  const { cards } = finder.find({ text: find, order: find ? "name" : "atk" });
  const more = cards.length > shown;
  return [
    {
      title: more
        ? `FIRST ${shown} OF ${cards.length} CARDS  ·  type to find others`
        : `${cards.length} CARDS`,
      items: cards.slice(0, shown).map(itemOf),
    },
    {
      items: more
        ? [
            wordItem(`SHOW ${SHOWN} MORE`, {
              send: ["order-more", shown + SHOWN],
            }),
          ]
        : [],
    },
  ];
}
