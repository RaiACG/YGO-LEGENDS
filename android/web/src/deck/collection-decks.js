// Collection › My decks (Discord Dec 23, TricMagic: "option to see saved decks in collection?"; dev: "Why not, also
// allow players to make new custom decks from there"). The same saved decks as Free Duels and Watch CPU duel's My decks
// tab (cpu-deck-editor.js): custom decks first, then edited character decks. A tile opens the deck editor on that deck,
// "+ New Deck" opens it on naming a new custom deck, and × deletes one after a confirm. Plain markup, no per-frame work.
import {
  CPUDeckEditor,
  cardPicture,
  deleteSavedCPUDeck,
  loadSavedCPUDecks,
  savedDeckCards,
  savedDeckVisible,
} from "./cpu-deck-editor.js";
import { isRandomId } from "../collector/collector-rules.js";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

// The deck editor's content, as Watch CPU duel builds it (cpu-viewer.js): the catalog's characters and decks, keeping only
// decks whose character is known. catalog = {cpuWatchDecks, cpuWatchOpponents} (content's own or the "cpu-catalog" answer).
export function collectionEditorContent(content, catalog = {}) {
  const characters = { ...content.characters, ...catalog.cpuWatchOpponents },
    all = catalog.cpuWatchDecks || content.cpuDecks || {},
    cpuDecks = Object.fromEntries(
      Object.entries(all).filter(([id, d]) => d?.length && characters[id]),
    );
  return { ...content, characters, cpuDecks };
}
// cpuDecks: the character decks the editor can edit ({id: [{label, main, extra}]}); an edited deck of a character not
// in it (a mod that is off) is left out, because the editor could not open it.
export function collectionDeckList(content, cpuDecks, saved = null) {
  if (!saved)
    try {
      saved = loadSavedCPUDecks();
    } catch {
      saved = {};
    }
  const custom = [],
    edited = [];
  for (const [key, v] of Object.entries(saved)) {
    if (!savedDeckVisible(v)) continue;
    const deck = savedDeckCards(v);
    if (key.startsWith("custom:")) {
      custom.push({ key, title: v.title, label: "Custom deck", deck });
      continue;
    }
    const cut = key.indexOf(":"),
      character = Number(key.slice(0, cut)),
      label = key.slice(cut + 1);
    if (
      content.characters?.[character] &&
      cpuDecks?.[character]?.some((d) => d.label === label)
    )
      edited.push({
        key,
        title: content.characters[character].name,
        label,
        deck,
        sprite: content.characters[character].sprite,
      });
  }
  return [...custom.sort((a, b) => a.key.localeCompare(b.key)), ...edited];
}

function picture(content, o) {
  if (o.sprite) return "assets/" + o.sprite;
  const cards = new Map((content.cards || []).map((c) => [c.id, c]));
  const id =
    o.deck.main.find((i) => !isRandomId(i) && cards.get(i)?.data?.type & 1) ??
    o.deck.main.find((i) => !isRandomId(i)) ??
    o.deck.main[0];
  return id == null ? "" : cardPicture(cards.get(id) || { id });
}

export function collectionDecksMarkup(content, list) {
  const add =
    '<button class="collection-deck collection-new-deck" data-do="collection-deck" data-key=""><b aria-hidden="true">+</b><span>New Deck</span></button>';
  return `<div class="scroll collection-decks">${add}${list
    .map((o) => {
      const src = picture(content, o);
      return `<div class="collection-deck-wrap"><button class="collection-deck${o.sprite ? " collection-deck-character" : ""}" data-do="collection-deck" data-key="${esc(o.key)}" aria-label="Edit ${esc(o.title)}">${src ? `<img loading="lazy" src="${esc(src)}" alt="">` : ""}<strong>${esc(o.title)}</strong><small>${esc(o.label)}</small><small>${o.deck.main.length + o.deck.extra.length} cards</small></button><button class="collection-deck-delete" data-do="collection-deck-delete" data-key="${esc(o.key)}" aria-label="Delete ${esc(o.title)}" title="Delete">×</button></div>`;
    })
    .join(
      "",
    )}${list.length ? "" : '<p class="collection-empty">No saved decks yet. Build one in the Deck editor.</p>'}</div>`;
}

// Opens the deck editor over root on one saved deck (key) or on naming a new custom deck (no key). No test duel here.
// content: collectionEditorContent's result.
export function openCollectionDeckEditor({
  root,
  content,
  inspect,
  key,
  onBack,
  onExit,
}) {
  const editor = new CPUDeckEditor({
    root,
    content,
    inspect,
    onBack,
    onExit,
    testLabel: false,
  });
  if (key && editor.rows.some((r) => r.key === key)) editor.select(key);
  else if (!key) editor.newDeck(onBack);
  return editor;
}

// Asks first, then deletes; done() redraws the list.
export function confirmDeleteCollectionDeck(list, key, done, fail) {
  const o = list.find((x) => x.key === key);
  if (!o || typeof document === "undefined") return;
  const d = document.createElement("dialog");
  d.className = "cpu-own-delete-confirm";
  d.innerHTML = `<p>${esc(`Delete "${o.title}"? This can't be undone.`)}</p><div class="cpu-own-delete-buttons"><button type="button" data-no>Cancel</button><button type="button" class="primary" data-yes>Delete</button></div>`;
  d.querySelector("[data-no]").onclick = () => d.close();
  d.querySelector("[data-yes]").onclick = () => {
    d.close();
    try {
      deleteSavedCPUDeck(key);
    } catch {
      fail?.();
      return;
    }
    done();
  };
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}
