// What the pages that start a run share (campaign-screens.js, own-duelist-screens.js): the Challenge Level and START RUN.
import {
  rememberedLevel,
  unlockedLevel,
} from "../campaign/difficulty-preference.js";
import { button, wordItem } from "./campaign-items.js";

// The level a duelist's page shows: the one tapped, or the one played last.
export const chosenLevel = (profile, id, choice) =>
  Math.min(
    choice.level ?? rememberedLevel(profile, id),
    unlockedLevel(profile, id),
  );

// pick({level}): the `send` that chooses a level.
export const levelSection = (profile, id, level, pick) => ({
  title: "Challenge level",
  items: Array.from({ length: unlockedLevel(profile, id) + 1 }, (_, at) =>
    wordItem(`Level ${at}`, {
      chosen: at === level,
      send: pick({ level: at }),
    }),
  ),
});

export function startButton(run, start, disabled) {
  const replaces = run && !["gameover", "complete"].includes(run.stage);
  return button("START RUN", ["new", { ...start, replace: true }], {
    primary: true,
    disabled,
    confirm: replaces ? "Your current run will be replaced." : "",
  });
}
