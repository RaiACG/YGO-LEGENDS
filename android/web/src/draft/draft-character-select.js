// Markup for the character select screen of Draft Duels rooms (imported by draft-ui.js). Click handlers are
// attached by the caller through the data-collector attributes below.
import { alternateUnlocked } from "../campaign/difficulty-preference.js";
import { randomCharacterButton } from "../multiplayer/random-character.js";
// HTML-escape text before it goes into the markup strings below.
const STARTING_PACKS = 4; // a loadout without its own pack list opens with this many of its pack
const ROSTER_COLUMNS = 6;
const GOLDEN_LEVEL = 5; // a character that beat this Challenge Level gets the golden portrait
const esc = (text) =>
  String(text ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
// Use the campaign roster, hero, loadout and responsive character-select styles. data-completed-level colours each
// portrait by its highest Challenge Level cleared, as solo (mobile.js): Draft stopped at the LV5 gold, so LV6 never
// showed its rainbow (Nori, Discord 2026-12-20).
// Room settings (No relics, Starter relics, 2v2, room list, tournament rules) moved to the Host window (draft-ui.js
// hostMarkup, user 2026-12-19): this screen offers only Quick Match, Join and Host.
// Starting packs open their pack window on a click, as in solo (Nori, Discord 2026-12-20; draft-ui.js 'inspect-pack').
// variant 1 (2026-11-16): the second loadout's packs and signature cards, unlocked as in solo (unlocked).
// Not in Draft Duels (user, 2026-11-17): Copycat's standard loadout (it copies an opponent) and both Dueling Engine
// loadouts (Structure Deck runs). They stay greyed out; Copycat's Randomizer stays playable. The Worker refuses them too.
export const draftBlocked = (character, variant = 0) =>
  !!character &&
  (!!character.engine_deck || (!!character.copycat && variant !== 1));
// True when a Draft room may pick the character: never a Dueling Engine loadout, and Copycat only through its alternate
// loadout once unlocked.
export const draftCharacterOpen = (character, unlocked) =>
  !!character &&
  !character.engine_deck &&
  (!character.copycat || (!!character.alternate && unlocked));
export function draftCharacterSelect(
  content,
  selected,
  image,
  profile = {},
  { variant = 0, unlocked = false } = {},
) {
  const base = content.characters[selected],
    loadout =
      variant && base.alternate
        ? { ...base, ...base.alternate, name: base.name }
        : base,
    packs = loadout.starting_packs || Array(STARTING_PACKS).fill(loadout.pack),
    random = loadout.copycat || loadout.engine_deck || loadout.random_packs;
  const blocked = draftBlocked(base, variant)
    ? "Not available in Draft Duels"
    : "";
  const packArt = random
    ? '<img src="assets/card-back.jpg" style="--n:1" alt="Random boosters"><span>4 random packs</span>'
    : packs
        .map(
          (id, index) =>
            `<img src="assets/packs/${esc(id)}.jpg${id === "DRAFT-DARTZ" ? "?v=dartz-cover-20261020" : ""}" style="--n:${index}" alt="${esc(id === "RANDOM-PACK" ? "Random Pack" : content.packs.find((pack) => pack.id === id)?.name || id)}" data-collector="inspect-pack" data-pack="${esc(id)}" role="button" tabindex="0">`,
        )
        .join("");
  return `<div class="page character-select-page draft-character-select"><header><div class="tools">${randomCharacterButton('data-collector="random-character"')}<button class="navigation-icon-button" data-collector="back" aria-label="Menu" title="Menu"><svg class="navigation-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></header><div class="char-layout"><div class="roster" style="--roster-rows:${Math.ceil(content.playable.length / ROSTER_COLUMNS)}">${content.playable
    .map((id) => {
      const character = content.characters[id];
      return `<button class="portrait ${id === selected ? "selected" : ""} ${draftCharacterOpen(character, alternateUnlocked(profile, id)) ? "" : "locked"} ${(profile.character_levels?.[id] ?? -1) >= GOLDEN_LEVEL ? "golden-complete" : ""}" data-collector="select-character" data-character="${id}" data-completed-level="${Math.min(6, profile.character_levels?.[id] ?? -1)}" aria-label="${esc(character.name)}${(profile.character_levels?.[id] ?? -1) >= 5 ? " — Level " + profile.character_levels[id] + " completed" : ""}"><img loading="lazy" src="assets/${esc(character.sprite)}" alt=""><span>${esc(character.name)}</span></button>`;
    })
    .join(
      "",
    )}</div><div class="duelist-selection"><aside class="char-details"><div class="duelist-hero" style="background-image:url('assets/${esc(loadout.background || `character-backgrounds/${selected}.jpg`)}')"><img src="assets/${esc(loadout.sprite)}" alt="${esc(loadout.name)}"><h2>${esc(loadout.name)}</h2></div>${base.alternate ? `<div class="variant-selector"><button data-collector="choose-variant" data-variant="0" class="${variant ? "" : "active"}" ${draftBlocked(base, 0) ? "disabled" : ""}>${esc(base.loadout_name || "Standard")}</button><button data-collector="choose-variant" data-variant="1" class="${variant ? "active" : ""}" ${unlocked && !draftBlocked(base, 1) ? "" : "disabled"}>${esc(base.alternate.name)}</button>${unlocked || draftBlocked(base, 1) ? "" : "<small>Beat Challenge LVL 2 or LVL -1</small>"}</div>` : ""}<div class="duelist-loadout"><div class="draft-pack-fan">${packArt}</div><div class="signature-cards${loadout.cards.length > 4 ? " two-rows" : ""}" style="--sig-cols:${Math.ceil(loadout.cards.length / 2)}">${loadout.cards
    .map((name) => {
      const id = content.cards.find((card) => card.name === name)?.id;
      return `<button data-collector="inspect" data-id="${id}" aria-label="Inspect ${esc(name)}"><img src="${image(id)}" alt="${esc(name)}"></button>`;
    })
    .join(
      "",
    )}</div></div><div class="draft-rules"><strong>Draft Duels · First to 3 wins</strong><p>Quick Match: 1v1, relics on, no starter relics. Host lets you choose the room's settings.</p></div></aside><div class="draft-connect-actions">${blocked ? `<button class="start-run start-run-unlock" disabled>${esc(blocked)}</button>` : '<button class="start-run quick-match-button" data-collector="draft-quick">Quick Match</button><button class="start-run" data-collector="draft-join">Join</button><button class="start-run" data-collector="draft-host">Host</button>'}</div></div></div></div>`;
}
