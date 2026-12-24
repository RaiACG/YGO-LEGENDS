// Cards outside the campaign pool (src/cards/all-cards.js): added to the content, but kept out of a run's choices.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addAllCards,
  addedCardsIn,
  isPoolCard,
} from "../../android/web/src/cards/all-cards.js";

// choice-relics-ui.js imports modules that listen on the page as they load.
vi.stubGlobal("document", { addEventListener() {} });
const { cardPick, cardPickResults } =
  await import("../../android/web/src/relics/choice-relics-ui.js");

const TYPE_MONSTER = 0x1;
const makeCard = (id, extra = {}) => ({
  id,
  name: `Card ${id}`,
  desc: "",
  data: { type: TYPE_MONSTER },
  ...extra,
});
const serve = (file) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: !!file, json: async () => file })),
  );
afterEach(() => vi.unstubAllGlobals());

describe("cards outside the campaign pool", () => {
  it("join the content, except ids a mod already added", async () => {
    const modCard = makeCard(2, { name: "From a mod" });
    const content = { cards: [makeCard(1), modCard], tokenCards: [] };
    serve({
      cards: [2, 3].map((id) => makeCard(id, { onDemand: true })),
      tokens: [makeCard(4, { onDemand: true })],
    });
    await addAllCards(content);
    expect(content.cards.map((card) => card.id)).toEqual([1, 2, 3]);
    expect(content.cards[1]).toBe(modCard);
    expect(content.tokenCards.map((card) => card.id)).toEqual([4]);
    expect(content.cards.filter(isPoolCard).map((card) => card.id)).toEqual([
      1, 2,
    ]);
  });

  it("change nothing in a build without the file", async () => {
    const content = { cards: [makeCard(1)] };
    serve(null);
    await addAllCards(content);
    expect(content).toEqual({ cards: [makeCard(1)] });
  });

  it("send a Free Duel only the added cards its decks use", () => {
    const cards = [
      makeCard(1),
      makeCard(2, { onDemand: true }),
      makeCard(3, { onDemand: true }),
    ];
    const decks = [
      { main: [1, 2, 2], extra: [] },
      { main: [1], extra: [] },
    ];
    expect(addedCardsIn({ cards }, decks).map((card) => card.id)).toEqual([2]);
  });

  it("are not offered by the Card Picker relic", () => {
    cardPick.q = "";
    const markup = cardPickResults(
      { cards: [makeCard(1), makeCard(2, { onDemand: true })] },
      { cardButton: (id) => `[${id}]` },
    );
    expect(markup).toContain("[1]");
    expect(markup).not.toContain("[2]");
  });
});
