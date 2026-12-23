// Review Dec 23c (discord): Discord promises built.
//  25. Card Picker: holding a card opens its card window (Related cards) on the phone, like the deck editor.
//  27. Settings: Reset to default per tab puts back only that tab's settings (storage.py fills the defaults).
//  29. Selling a relic asks "Sell this relic?" first (solo and Tag).
//  30. macOS web (Dejoski): a right-click that declines a chain no longer also opens the card under the pointer.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rightClickCard } from "../../android/web/src/cards/hold-to-read.js";
import {
  SETTINGS_RESET_KEYS,
  resettableTab,
  withoutTabSettings,
} from "../../android/web/src/ui/settings-reset.js";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

// A duel card under the pointer (closest(".duel [data-preview]") finds itself).
const duelCard = {
  dataset: { preview: "46986414" },
  closest: (sel) => (sel === ".duel [data-preview]" ? duelCard : null),
};
const rightClick = {
  isTrusted: true,
  button: 2,
  pointerType: "mouse",
  target: duelCard,
};
const modal = { open: false, contains: () => false };

describe("30. right-click on a card while a chain can be declined", () => {
  it("reads the card when nothing waits for a decline", () => {
    expect(rightClickCard(rightClick, modal, 0)).toBe(duelCard);
  });
  it("only declines while the Do not chain button is up", () => {
    expect(rightClickCard(rightClick, modal, 0, true)).toBe(null);
  });
  it("mobile.js passes the visible decline button to it", () => {
    const src = read("android/web/mobile.js");
    expect(src).toMatch(
      /rightClickCard\(e, modal, performance\.now\(\) - rightClickDownAt, declining\)/,
    );
    expect(src).toMatch(/querySelectorAll\("button\.reaction-decline"\)/);
  });
});

describe("27. Reset to default per Settings tab", () => {
  const settings = {
    master: 0,
    music: 5,
    sound: 0,
    voice: 0,
    menu: 0,
    effectsOff: ["flames"],
    textSize: 140,
    holdToRead: false,
    sleeve: "dark-magician",
    hotkeys: { x: 1 },
  };
  it("drops only the tab's keys", () => {
    const sound = withoutTabSettings(settings, "sound");
    for (const key of ["master", "music", "sound", "voice", "menu"])
      expect(sound).not.toHaveProperty(key);
    expect(sound).toMatchObject({
      effectsOff: ["flames"],
      textSize: 140,
      holdToRead: false,
      sleeve: "dark-magician",
    });
    expect(withoutTabSettings(settings, "effects")).not.toHaveProperty(
      "effectsOff",
    );
    expect(withoutTabSettings(settings, "display")).not.toHaveProperty(
      "textSize",
    );
    expect(withoutTabSettings(settings, "gameplay")).not.toHaveProperty(
      "holdToRead",
    );
    expect(settings.master).toBe(0); // the original is not changed
  });
  it("has a button only on tabs with defaults", () => {
    for (const tab of ["sound", "gameplay", "display", "effects"])
      expect(resettableTab(tab)).toBe(true);
    for (const tab of [
      "hotkeys",
      "devices",
      "replays",
      "about",
      "saves",
      "constructor",
    ])
      expect(resettableTab(tab)).toBe(false);
  });
  it("every key but onlineChat has a default in storage.py settings()", () => {
    const storage = read("game/core/storage.py");
    for (const key of Object.values(SETTINGS_RESET_KEYS).flat())
      if (key !== "onlineChat")
        expect(storage).toMatch(new RegExp(`\\b${key}=`));
  });
});

describe("25 + 29. Card Picker hold, sell question", () => {
  const src = read("android/web/mobile.js"),
    tag = read("android/web/src/multiplayer/tag-ui.js");
  it("holding a Card Picker card opens inspect", () => {
    expect(src).toMatch(
      /PICK_HOLD_CARDS =\s*"\.card-pick-results \[data-code\]/,
    );
    expect(src).toMatch(
      /function openPickHold[\s\S]{0,400}inspect\(\+el\.dataset\.code\)/,
    );
  });
  it("selling asks first, in solo and Tag", () => {
    expect(src).toMatch(/"Sell this relic\?"[\s\S]{0,400}"sell-relic-confirm"/);
    expect(src).toMatch(
      /a === "sell-relic-confirm"[\s\S]{0,200}command\("sell-relic"/,
    );
    expect(tag).toMatch(/"Sell this relic\?"[\s\S]{0,400}"sell-relic-confirm"/);
    expect(tag).toMatch(
      /action === "sell-relic-confirm"[\s\S]{0,400}request\(\s*"sell-relic"/,
    );
  });
  it("new strings exist in all 12 languages", () => {
    for (const lang of [
      "de",
      "es",
      "fr",
      "it",
      "pt",
      "ja",
      "ko",
      "zh",
      "zh-tw",
      "ar",
      "tr",
      "id",
    ]) {
      const t = JSON.parse(read(`assets/data/i18n/ui/${lang}.json`));
      for (const key of [
        "Reset to default",
        "Reset to default?",
        "Settings reset to default.",
        "Sell this relic?",
        "Sell {0} for {1} coins?",
        "Sell",
      ])
        expect(t[key], `${lang}: ${key}`).toBeTruthy();
    }
  });
});
