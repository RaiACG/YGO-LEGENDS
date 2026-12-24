// What a deck pilot has decided for the questions that follow an action (the `ai` of an Executor).
import { PilotCard } from "./cards.js";

const NO_ANSWER = -1;
const LAST_PLACE = 1024; // smaller numbers are places, larger ones cards

// cards: PilotCards, card numbers or one place (CardLocation), as the pilot named them.
const pickCards = (wanted, cards, min, max) => {
  const found = new Set();
  for (const one of wanted) {
    if (one instanceof PilotCard) {
      if (cards.includes(one)) found.add(one);
    } else
      for (const card of cards)
        if (one <= LAST_PLACE ? card.location === one : card.isCode(one))
          found.add(card);
  }
  for (const card of cards) {
    if (found.size >= min) break;
    found.add(card);
  }
  return [...found].slice(0, max);
};

export class Choices {
  constructor(data) {
    this.data = data;
    this.forget();
  }
  forget() {
    this.selectors = [];
    this.pointer = 0;
    this.materials = null;
    this.positions = [];
    this.place = 0;
    this.option = this.yesNo = this.number = NO_ANSWER;
    this.announced = 0;
    this.race = 0;
  }
  // The newest action's choices are used first; its next and third ones wait below it.
  selectCard(...cards) {
    this.pointer = this.selectors.length;
    this.selectors.push(cards.flat());
  }
  selectNextCard(...cards) {
    this.selectors.splice(this.pointer, 0, cards.flat());
  }
  selectThirdCard(...cards) {
    this.selectNextCard(...cards);
  }
  selectMaterials(...cards) {
    this.materials = cards.flat();
  }
  selectPosition(position) {
    this.positions.push(position);
  }
  selectPlace(zones) {
    this.place = zones;
  }
  selectOption(option) {
    this.option = option;
  }
  selectYesNo(yes) {
    this.yesNo = yes ? 1 : 0;
  }
  selectNumber(number) {
    this.number = number;
  }
  selectAnnounceID(code) {
    this.announced = code;
  }
  selectRace(race) {
    this.race = race;
  }
  attack(attacker, defender) {
    return { attacker, defender };
  }
  getSelectedPosition() {
    return this.positions.shift() ?? 0;
  }
  // Takes the next chosen cards out of `cards`; null when nothing was chosen.
  chosen(cards, min, max, material) {
    const wanted = (material && this.materials) || this.selectors.pop();
    return wanted ? pickCards(wanted.filter(Boolean), cards, min, max) : null;
  }
}
