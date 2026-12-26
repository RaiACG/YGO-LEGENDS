// The pages of the player's own duelist: what it is made of, and a page to choose each part (own-duelist.js,
// game/run/own_duelist.py).
import { levelDescription } from "../campaign/challenge-level.js";
import {
  button,
  cardItem,
  personItem,
  relicItem,
  wordItem,
} from "./campaign-items.js";
import { foundSections } from "./found-cards.js";
import { OWN_KEY } from "./own-duelist.js";
import { chosenLevel, levelSection, startButton } from "./start-parts.js";

const CARDS = 6; // own_duelist.CARDS
const RANDOM_RELIC = "random"; // own_duelist.RANDOM_RELIC
const RANDOM_ART = 38723936; // Question
const show = (page) => ["show", page];
const change = (value) => ["own-duelist", value];

export const ownId = ({ characters }) =>
  characters.findIndex(({ mod_key }) => mod_key === OWN_KEY);

const cardsOf = ({ profile }) => profile.own_duelist?.cards ?? [];

// The way to these pages from the list of duelists.
export function ownItem(state) {
  const { content } = state;
  const id = ownId(content);
  if (id < 0) return [];
  return [
    personItem(content, id, {
      text: cardsOf(state).length
        ? content.characters[id].theme
        : `Choose ${CARDS} cards, a relic and a look`,
      send: show("own"),
    }),
  ];
}

const relicChoice = (content, key, more) =>
  key === RANDOM_RELIC
    ? {
        kind: "relic",
        id: key,
        name: "Random relic",
        text: "A different relic each run.",
        art: RANDOM_ART,
        ...more,
      }
    : relicItem(content, key, more);

function ownScreen(state, { choice }) {
  const { content, profile, run } = state;
  const id = ownId(content);
  const level = chosenLevel(profile, id, choice);
  const cards = cardsOf(state);
  return {
    title: "MY DUELIST",
    note: cards.length
      ? `Level ${level}: ${levelDescription(level)}`
      : `Choose the ${CARDS} cards you start with. Boosters that fit them fill the rest of your Deck.`,
    hero: personItem(content, id),
    sections: [
      {
        items: [
          wordItem("CHOOSE CARDS", { send: show("own-cards") }),
          wordItem("CHOOSE RELIC", { send: show("own-relic") }),
          wordItem("CHOOSE LOOK", { send: show("own-look") }),
        ],
      },
      {
        title: `Your cards  ·  ${cards.length} of ${CARDS}`,
        items: cards.map((card) => cardItem(card)),
      },
      {
        title: "Starting relic",
        items: [
          relicChoice(content, profile.own_duelist?.relic ?? RANDOM_RELIC),
        ],
      },
      levelSection(profile, id, level, (picked) => ["choose-start", picked]),
    ],
    buttons: [startButton(run, { character: id, level }, !cards.length)],
    back: show("start"),
  };
}

function cardsScreen(state, { order }) {
  const cards = cardsOf(state);
  const full = cards.length >= CARDS;
  const choose = (chosen, verb) => ({ send: change({ cards: chosen }), verb });
  return {
    title: "YOUR CARDS",
    note: `Choose up to ${CARDS} cards from the whole game. Every run starts with them.`,
    find: "order-find",
    text: order.find,
    sections: [
      {
        title: `YOUR CHOICE  ·  ${cards.length} OF ${CARDS}`,
        items: cards.map((id) =>
          cardItem(
            id,
            choose(
              cards.filter((own) => own !== id),
              "TAKE BACK",
            ),
          ),
        ),
      },
      ...foundSections(state.finder, order, (id) =>
        cardItem(id, {
          owned: Number(cards.includes(id)),
          ...(full || cards.includes(id)
            ? {}
            : choose([...cards, id], "CHOOSE")),
        }),
      ),
    ],
    buttons: [button("DONE", show("own"), { primary: true })],
    back: show("own"),
  };
}

const relicScreen = ({ content, profile }) => ({
  title: "STARTING RELIC",
  note: "Tap a relic to read what it does.",
  search: true,
  sections: [
    {
      items: [RANDOM_RELIC, ...content.ownRelics].map((key) =>
        relicChoice(content, key, {
          chosen: key === (profile.own_duelist?.relic ?? RANDOM_RELIC),
          send: change({ relic: key }),
          verb: "START WITH IT",
        }),
      ),
    },
  ],
  back: show("own"),
});

// Everybody a run can meet or be played with, each picture once.
function lookScreen({ content }) {
  const looks = Map.groupBy(
    content.playable.filter((id) => id !== ownId(content)),
    (id) => content.characters[id].sprite,
  );
  return {
    title: "CHOOSE YOUR LOOK",
    note: "Use a picture of your own, or look like one of the duelists.",
    sections: [
      {
        items: [...looks.values()].map(([id]) =>
          personItem(content, id, { send: change({ look: id }) }),
        ),
      },
    ],
    // Godot opens the phone's pictures and answers with "own-duelist" (screens.gd).
    buttons: [
      button("FROM PHOTOS", ["pick-look", "photos"], { primary: true }),
      button("PASTE", ["pick-look", "clipboard"]),
    ],
    back: show("own"),
  };
}

// The page called `page`, or nothing when it is none of these. chosen: {choice: the level tapped, order: the card search}.
export function ownPage(page, state, chosen) {
  const pages = {
    own: ownScreen,
    "own-cards": cardsScreen,
    "own-relic": relicScreen,
    "own-look": lookScreen,
  };
  return ownId(state.content) < 0 ? undefined : pages[page]?.(state, chosen);
}

// The page after a choice: the cards are chosen one after another, everything else at once.
export const afterChange = (value) => ("cards" in value ? "own-cards" : "own");
