// The cards of one choice the engine asks for one at a time (SELECT_UNSELECT_CARD): the materials of a Summon, mostly.
// They stay together as one list in one order, so that the screen can show a single sheet for all of them.

const samePlace = (one, other) =>
  one.controller === other.controller &&
  one.location === other.location &&
  one.sequence === other.sequence;

export class CardPicks {
  constructor() {
    this.cards = [];
    this.chosen = []; // indices into cards, in the order they were chosen
  }

  // Whether the engine's prompt goes on with this choice: it then lists as chosen what was chosen.
  goesOn(prompt) {
    const taken = prompt.unselect_cards;
    return (
      taken?.length === this.chosen.length &&
      taken.every((card) => this.chosen.includes(this.indexOf(card)))
    );
  }

  indexOf(card) {
    return this.cards.findIndex((known) => samePlace(known, card));
  }

  // Adds cards to the list; what the engine does not offer cannot be chosen yet.
  show(cards) {
    for (const card of cards) if (this.indexOf(card) < 0) this.cards.push(card);
  }

  // Takes in what the engine offers now.
  read(prompt) {
    this.offered = [...prompt.select_cards, ...prompt.unselect_cards];
    this.show(this.offered);
    const taken = prompt.unselect_cards.map((card) => this.indexOf(card));
    this.chosen = [
      ...this.chosen.filter((index) => taken.includes(index)),
      ...taken.filter((index) => !this.chosen.includes(index)),
    ];
  }

  // Where the engine's prompt lists a card, or -1 when it cannot be chosen now.
  offer(index) {
    return this.offered.findIndex((card) => samePlace(card, this.cards[index]));
  }

  toggle(index) {
    if (this.chosen.includes(index))
      this.chosen = this.chosen.filter((chosen) => chosen !== index);
    else this.chosen.push(index);
  }

  // What the screen shows of each card: its number among the chosen ones, from 1, or that it cannot be chosen.
  marks(index, closed) {
    const number = this.chosen.indexOf(index) + 1;
    if (number) return { on: number };
    return closed || this.offer(index) < 0 ? { off: true } : {};
  }
}
