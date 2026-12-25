// Says why the player is asked something in a duel, for the prompts of the Godot screen: what has just happened, and what
// each card on offer would do (DuelHost.build).
import { L, M } from "../engine/duel.js";
import { isExtraDeckCard } from "../engine/extra-deck.js";
import { OcgPhase as Phase } from "../../vendor/package/dist/index.js";

const PLAYER = 0;
const PHASES = {
  [Phase.DRAW]: "Draw Phase",
  [Phase.STANDBY]: "Standby Phase",
  [Phase.MAIN1]: "Main Phase 1",
  [Phase.BATTLE_START]: "Battle Phase",
  [Phase.BATTLE]: "Battle Phase",
  [Phase.MAIN2]: "Main Phase 2",
  [Phase.END]: "End Phase",
};
const SUMMONS = {
  [M.SUMMONING]: "Summoned",
  [M.SPSUMMONING]: "Special Summoned",
  [M.FLIPSUMMONING]: "flipped up",
};

// A Pendulum Monster's text: "[ Pendulum Effect ]", its lines, a rule, "[ Monster Effect ]", its lines.
const BETWEEN_TEXTS = /\r?\n-{5,}\r?\n/;
const TEXT_HEADING = /^\[ [A-Za-z ]+ \]\r?\n/;

const STEM = 5; // letters that make words alike: "negate" and "negates"
const words = (text) =>
  (text.toLowerCase().match(/[a-z]{4,}/g) || []).map((word) =>
    word.slice(0, STEM),
  );

// A card's text from the sentence on that says what `what` sums up: a card can have several effects.
function fromEffect(text, what) {
  const wanted = words(what);
  const sentences = text.split(/(?<=\.\)?) |\n/);
  const scores = sentences.map((sentence) => {
    const has = new Set(words(sentence));
    return wanted.filter((word) => has.has(word)).length;
  });
  return sentences.slice(scores.indexOf(Math.max(...scores))).join(" ");
}

const who = (player) => (player === PLAYER ? "You" : "Your opponent");
const whose = (player) => (player === PLAYER ? "Your" : "Your opponent's");
// What a prompt answers to: a short heading, what it is about, whose doing it is and the card behind it, if any.
const cause = (player, caption, why, whyCode = 0) => ({
  whyCaption: caption.toUpperCase(),
  why: String(why),
  whyFoe: player !== PLAYER,
  whyCode,
});

// Follows a duel's messages and keeps the last thing a card may answer to.
export class AskContext {
  // seenName(card): a card's name, or "" when the player cannot see it.
  constructor(engine, seenName) {
    this.engine = engine;
    this.seenName = seenName;
    this.cause = null;
  }

  watch(message) {
    this.cause = this.read(message) || this.cause;
  }

  // What the message means for the player, or null for one nobody answers to.
  read(message) {
    const { engine } = this;
    const { controller, code } = message;
    if (SUMMONS[message.type])
      return cause(
        controller,
        `${who(controller)} ${SUMMONS[message.type]}`,
        engine.name(code),
        code,
      );
    switch (message.type) {
      case M.NEW_PHASE:
        return (
          PHASES[message.phase] &&
          cause(
            engine.player,
            `${whose(engine.player)} turn`,
            PHASES[message.phase],
          )
        );
      case M.ATTACK:
        return this.attack(message);
      case M.DAMAGE:
        return cause(
          message.player,
          `${who(message.player)} took damage`,
          `${message.amount} Life Points`,
        );
    }
    return null;
  }

  attack({ card, target }) {
    const attacker = this.monsterAt(card);
    const name = this.seenName(attacker);
    const aim = target?.location
      ? this.seenName(this.monsterAt(target)) || "a face-down monster"
      : "a direct attack";
    return cause(
      card.controller,
      `${whose(card.controller)} monster attacks`,
      name ? `${name}  ▸  ${aim}` : aim,
      name ? attacker.code : 0,
    );
  }

  // The engine names an attack's monsters only by their zones.
  monsterAt({ controller, sequence }) {
    const { monsters } = this.engine.snapshot().players[controller];
    return { ...monsters[sequence], controller, location: L.MZONE };
  }

  // A card's effects: its text without the line that names an Extra Deck monster's materials. A Pendulum Monster has two
  // texts, and the one that counts depends on where the card is.
  effects(code, location) {
    const card = this.engine.cards.get(code);
    const [pendulum, monster] = (card?.desc || "").split(BETWEEN_TEXTS);
    const text = (
      location === L.SZONE ? pendulum : (monster ?? pendulum)
    ).replace(TEXT_HEADING, "");
    const [, ...effects] = text.split("\n");
    return isExtraDeckCard(card) && effects.length
      ? effects.join("\n").trim()
      : text;
  }

  // What a prompt now would answer to: the last link of the chain, or what happened last.
  why() {
    const link = this.engine.chainDepth && this.engine.activeChain?.at(-1);
    if (!link) return this.cause || cause(PLAYER, "", "");
    const { player, code } = link;
    return cause(
      player,
      `${who(player)} activated`,
      this.engine.name(code),
      code,
    );
  }

  // What an effect on offer does: its own short line, if its script has one, and the card's text.
  effect({ code, description, location }) {
    const what = this.engine.description(description) || "";
    return { what, text: fromEffect(this.effects(code, location), what) };
  }
}
