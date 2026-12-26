// The pages of the player's own duelist (android/web/src/duel-link/own-duelist-screens.js).
import { expect, test } from "vitest";
import {
  ownItem,
  ownPage,
} from "../../android/web/src/duel-link/own-duelist-screens.js";
import {
  OWN_KEY,
  dressOwn,
} from "../../android/web/src/duel-link/own-duelist.js";

const state = (own) => ({
  content: {
    characters: [
      { name: "Yami Yugi", sprite: "dm01.png" },
      { name: "My Duelist", sprite: "dm13.png", mod_key: OWN_KEY },
    ],
    playable: [0, 1],
    pictures: "user://duelists/",
    ownRelics: [],
    artifacts: {},
  },
  profile: { own_duelist: own },
  finder: { find: () => ({ cards: [1, 2, 3, 4, 5, 6, 7] }) },
});
const chosen = { choice: {}, order: { find: "", shown: 60, cards: [] } };

test("only with the later eras", () => {
  const without = state();
  without.content.characters.pop();
  expect(ownItem(without)).toEqual([]);
  expect(ownPage("own", without, chosen)).toBeUndefined();
});

test("a run needs a card first", () => {
  const start = (own) => ownPage("own", state(own), chosen).buttons[0];
  expect(start().disabled).toBe(true);
  expect(start({ cards: [1] })).toMatchObject({
    disabled: false,
    send: ["new", { character: 1, level: 0, replace: true }],
  });
});

test("no seventh card", () => {
  const found = (cards) =>
    ownPage("own-cards", state({ cards }), chosen).sections[1].items.filter(
      ({ send }) => send,
    ).length;
  expect(found([1, 2])).toBe(5);
  expect(found([1, 2, 3, 4, 5, 6])).toBe(0);
});

test("the look is a duelist's, a downloaded one's or the player's picture", () => {
  const look = (file) => {
    const { content, profile } = state({ look: file });
    dressOwn(content, profile);
    return content.characters[1].sprite;
  };
  expect(look("dm01.png")).toBe("dm01.png");
  expect(look("rd-gx/1.webp")).toBe("user://duelists/rd-gx/1.webp");
  expect(look("user://looks/1.jpg")).toBe("user://looks/1.jpg");
});
