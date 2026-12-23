// Dec 23c (Discord WhiteTetsu; dev: "i'll add an option to reset all your settings to default in each settings tab"):
// "Reset to Default" on the Sound, Gameplay, Display and Effects tabs of Settings puts back only that tab's settings.
// The keys are dropped from settings.json; storage.py settings() then fills in each default, so the defaults live in
// one place. Language, Compatibility Mode, fullscreen, the dual screen and Preload stay as they are (each has its own
// switch and some restart the page); the Hotkeys tab already has Reset All Hotkeys, and saves/devices have no defaults.
export const SETTINGS_RESET_KEYS = {
  sound: ["master", "unmuteMaster", "music", "sound", "voice", "menu"],
  gameplay: [
    "deckStacks",
    "pauseWhenHidden",
    "holdToRead",
    "doubleClickPlay",
    "fasterAnimations",
    "skipPackAnimations",
    "explainActions",
    "autoPlacement",
    "autoPlacementSet",
    "autoPickSingle",
    "onlineChat",
    "manualResponseWindow",
    "cpuDelay",
  ],
  display: [
    "orientation",
    "notchSpace",
    "textSize",
    "uiScale",
    "deckColumns",
    "deckSplit",
    "deckSplitSet",
    "deckTraitCounts",
    "reduceMotion",
    "japaneseNames",
    "fpsCap",
    "performanceMode",
    "simpleBackgrounds",
  ],
  effects: ["effectsOff", "spinEffects"],
};
// Per-device switches kept in browser storage (mobile.js PAD_INPUT_KEY / PAD_LEGEND_KEY): removed = back to on.
export const SETTINGS_RESET_STORAGE = {
  gameplay: ["ygo-pad-input", "ygo-pad-legend", "ygo-deck-stacks"],
};
// True when `tab` has a Reset to Default button.
export const resettableTab = (tab) => Object.hasOwn(SETTINGS_RESET_KEYS, tab);
// A copy of `settings` without the tab's keys (the backend gives them their defaults); other settings untouched.
export function withoutTabSettings(settings, tab) {
  const out = { ...settings };
  for (const key of SETTINGS_RESET_KEYS[tab] || []) delete out[key];
  return out;
}
