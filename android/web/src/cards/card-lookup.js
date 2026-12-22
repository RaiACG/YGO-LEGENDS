// Card lookup (user, Dec 19: option D of the card lookup mockups, "also make sure it has all the same search filters as
// the deck editor"). Every card in the game, owned or not, with the packs that hold it, from the run screens: a side
// panel in landscape, a sheet from the bottom in portrait. The filter row is the deck editors' own (deck-bar.js boxes,
// quick Monster/Spell/Trap buttons, search box, clear buttons and the effect search window, all in card-search.js
// searches[LOOKUP_KEY]), with an Owned box in place of Deck status and the same Sort. A tap opens the card window, with
// Where to Find. Packs this shop sells are outlined, and the row counts them.
// Cost: nothing until opened. The pack index is built once per card list (one pass over the packs; a pack holds a card
// when it holds one with the same name, as campaign.print_identity). The list draws in pages (deck-paging.js) and the
// order is cached until a filter, the sort or the collection changes.
import {
  searches,
  matchesSearch,
  openSearch,
  clearSearch,
} from "./card-search.js";
import {
  deckBarRow,
  deckQuickTypes,
  deckBarHost,
  deckBarFiltered,
} from "../deck/deck-bar.js";
import { pagedGrid } from "../deck/deck-paging.js";
import { frameLevelName } from "../relics/feedback-ui.js";

export const LOOKUP_KEY = "card-lookup";
const SORTS = ["Default", "Name", "Type", "Attribute", "ATK", "DEF", "Level"];
const OWNED = [
  ["Any", "Any card"],
  ["Owned", "Owned"],
  ["Not", "Not owned"],
  ["Deck", "In deck"],
];
// The two Millennium Puzzle packs hold nearly every Monster / every card: they go after the others on a row.
const BROAD_PACKS = new Set(["WC4-22", "WC4-23"]);
const MAX_THUMBS = 5;
const ATTRIBUTE_ORDER = [
  "LIGHT",
  "DARK",
  "EARTH",
  "WATER",
  "FIRE",
  "WIND",
  "DIVINE",
];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const nameKey = (c) => String(c?.name || "").toLowerCase();

const view = { sort: "Default", owned: "Any" };
let index = null,
  orderCache = null,
  deps = null,
  panel = null;

// name -> pack ids, in pack order with the broad packs last.
function packIndex(cards, packs, card) {
  if (
    index &&
    index.cards === cards &&
    index.n === cards.length &&
    index.packs === packs
  )
    return index.byName;
  const byName = new Map(),
    add = (p, id) => {
      const k = nameKey(card(id));
      if (!k) return;
      let list = byName.get(k);
      if (!list) byName.set(k, (list = []));
      if (!list.includes(p.id)) list.push(p.id);
    };
  const ordered = [
    ...packs.filter((p) => !BROAD_PACKS.has(p.id)),
    ...packs.filter((p) => BROAD_PACKS.has(p.id)),
  ];
  for (const p of ordered)
    for (const id of [...(p.common || []), ...(p.rare || [])]) add(p, id);
  index = { cards, n: cards.length, packs, byName };
  return byName;
}
export const packsHolding = (c, cards, packs, card) =>
  packIndex(cards, packs, card).get(nameKey(c)) || [];

function ownedCounts(run) {
  const owned = new Map(),
    deck = new Map();
  for (const id of run?.pool || []) owned.set(id, (owned.get(id) || 0) + 1);
  for (const i of run?.selected || []) {
    const id = run.pool[i];
    if (id !== undefined) deck.set(id, (deck.get(id) || 0) + 1);
  }
  return { owned, deck };
}

function sortCards(list) {
  const name = (a, b) => a.name.localeCompare(b.name) || a.id - b.id,
    isMonster = (c) => !!(c.data?.type & 1);
  if (view.sort === "Name") return list.sort(name);
  if (view.sort === "Type") {
    const cat = (c) =>
      c.data.type & 1 ? 0 : c.data.type & 2 ? 1 : c.data.type & 4 ? 2 : 3;
    return list.sort(
      (a, b) =>
        cat(a) - cat(b) ||
        String(a.race || "").localeCompare(String(b.race || "")) ||
        name(a, b),
    );
  }
  if (view.sort === "Attribute") {
    const at = (c) => {
      const i = ATTRIBUTE_ORDER.indexOf(c.attribute);
      return isMonster(c) ? (i < 0 ? ATTRIBUTE_ORDER.length : i) : 99;
    };
    return list.sort((a, b) => at(a) - at(b) || name(a, b));
  }
  if (view.sort === "ATK" || view.sort === "DEF") {
    const v = (c) =>
      isMonster(c) ? Number(view.sort === "ATK" ? c.atk : c.defense) || 0 : -1;
    return list.sort((a, b) => v(b) - v(a) || name(a, b));
  }
  if (view.sort === "Level") {
    const lv = (c) => (isMonster(c) ? c.level || 0 : -1);
    return list.sort(
      (a, b) =>
        lv(b) - lv(a) ||
        (Number(b.atk) || 0) - (Number(a.atk) || 0) ||
        name(a, b),
    );
  }
  return list.sort(frameLevelName);
}

function ordered(cards, counts) {
  const run = deps.run(),
    key = JSON.stringify([
      searches[LOOKUP_KEY] || null,
      view,
      cards.length,
      run?.pool?.length || 0,
      run?.selected?.length || 0,
      run?.started_at || 0,
    ]);
  if (orderCache?.key === key && orderCache.cards === cards)
    return orderCache.list;
  let list = cards.filter((c) => matchesSearch(c, LOOKUP_KEY));
  if (view.owned === "Owned") list = list.filter((c) => counts.owned.has(c.id));
  else if (view.owned === "Not")
    list = list.filter((c) => !counts.owned.has(c.id));
  else if (view.owned === "Deck")
    list = list.filter((c) => counts.deck.has(c.id));
  list = sortCards(list);
  // The search box matches effect text too (as in the deck editors), so "ra" finds 900 cards: the ones whose name holds
  // the words come first: an exact name, then the words as a whole word ("Ra"), then inside a word, each in the chosen sort.
  const q = String(searches[LOOKUP_KEY]?.q || "")
    .trim()
    .toLowerCase();
  if (q) {
    const word = new RegExp(
        `(^|[^\\p{L}\\p{N}])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`,
        "u",
      ),
      rank = (c) => {
        const n = nameKey(c);
        return n === q ? 0 : word.test(n) ? 1 : n.includes(q) ? 2 : 3;
      };
    const ranks = new Map(list.map((c) => [c, rank(c)]));
    list = [0, 1, 2, 3].flatMap((r) => list.filter((c) => ranks.get(c) === r));
  }
  orderCache = { key, cards, list };
  return list;
}

const filtered = () =>
  deckBarFiltered(LOOKUP_KEY) ||
  view.owned !== "Any" ||
  view.sort !== "Default";

function row(c, counts, cards, shop) {
  const packs = packsHolding(c, cards, deps.packs(), deps.card),
    n = counts.owned.get(c.id) || 0,
    inDeck = counts.deck.get(c.id) || 0;
  // The Millennium Puzzles hold nearly every card: outlined when stocked, but left out of the count, which would
  // otherwise say "in this shop" on almost every row.
  const inShop =
    packs.filter((id) => shop.packs.has(id) && !BROAD_PACKS.has(id)).length +
    (shop.singles.has(c.id) ? 1 : 0);
  // Shop packs first, so an outlined pack is never hidden behind "+N".
  const shown = [
      ...packs.filter((id) => shop.packs.has(id)),
      ...packs.filter((id) => !shop.packs.has(id)),
    ],
    thumbs = shown.slice(0, MAX_THUMBS),
    more = shown.length - thumbs.length;
  const owned = n
    ? `<b>×${n}</b> <span>owned</span>${inDeck ? ` · <b>${inDeck}</b> <span>in deck</span>` : ""}`
    : "<span>Not owned</span>";
  return `<button type="button" class="lookup-row${n ? "" : " not-owned"}" data-lookup-card="${c.id}" aria-label="${esc(c.name)}"><img class="lookup-art" src="${deps.image(c.id)}" loading="lazy" alt="" draggable="false"><span class="lookup-text"><span class="lookup-name">${esc(c.name)}</span><small class="lookup-owned">${owned}</small><span class="lookup-packs">${thumbs.map((id) => `<img class="lookup-pack${shop.packs.has(id) ? " in-shop" : ""}" src="assets/packs/${esc(id)}.jpg" loading="lazy" alt="" title="${esc(deps.packName(id))}" draggable="false">`).join("")}${more > 0 ? `<small class="lookup-more">+${more}</small>` : ""}${packs.length ? "" : '<small class="lookup-none">No pack</small>'}${inShop ? `<small class="lookup-shop"><b>${inShop}</b> <span>in this shop</span></small>` : ""}</span></span></button>`;
}

function shopStock() {
  const run = deps.run(),
    packs = new Set(),
    singles = new Set();
  if (deps.inShop())
    for (const x of run?.shop || [])
      if (!x.sold) {
        if (x.kind === "pack") packs.add(x.id);
        else if (x.kind === "single") singles.add(x.id);
      }
  return { packs, singles };
}

function markup() {
  const cards = deps.cards(),
    counts = ownedCounts(deps.run()),
    shop = shopStock(),
    list = ordered(cards, counts);
  const grid = pagedGrid("card-lookup", orderCache.key, list, (c) =>
    row(c, counts, cards, shop),
  );
  return `<header class="lookup-head"><h2>Card lookup</h2><small class="lookup-count"><b>${list.length}</b> <span>${list.length === 1 ? "card" : "cards"}</span></small><button type="button" class="lookup-close" data-lookup="close" aria-label="Close" title="Close">Close</button></header><div class="lookup-filters">${deckBarRow(LOOKUP_KEY, filtered())}<div class="lookup-filter-row">${deckQuickTypes(LOOKUP_KEY)}<select data-lookup="owned" aria-label="Owned cards">${OWNED.map(([v, label]) => `<option value="${v}" ${view.owned === v ? "selected" : ""}>${label}</option>`).join("")}</select><select data-lookup="sort" aria-label="Sort cards">${SORTS.map((v) => `<option value="${v}" ${view.sort === v ? "selected" : ""}>${v === "Default" ? "Card frame" : v}</option>`).join("")}</select></div></div><div class="lookup-scroll"><div class="lookup-list">${grid || '<p class="muted lookup-empty">No cards match these filters.</p>'}</div></div>`;
}

function render() {
  if (!panel?.isConnected) return;
  const scroll = panel.querySelector(".lookup-scroll"),
    top = scroll?.scrollTop || 0,
    key = orderCache?.key;
  panel.innerHTML = markup();
  // A redraw with the same order (an owned count changed) keeps the place; a new filter starts at the top.
  if (key === orderCache?.key)
    panel.querySelector(".lookup-scroll").scrollTop = top;
}

// deps: {cards(), card(id), image(id), packs(), packName(id), run(), inShop(), inspect(id), opened(dialog)}
export function openCardLookup(d) {
  deps = d;
  if (panel?.isConnected) {
    panel
      .querySelector("[data-deck-bar-search]")
      ?.focus({ preventScroll: true });
    return panel;
  }
  deckBarHost(LOOKUP_KEY, { cards: () => deps.cards(), render });
  panel = document.createElement("dialog");
  panel.className = "card-lookup";
  panel.setAttribute("aria-label", "Card lookup");
  panel.addEventListener("click", (e) => {
    if (e.target === panel) {
      panel.close();
      return;
    } // the backdrop
    const t = e.target.closest?.(
      "[data-lookup],[data-lookup-card],[data-effect-search],[data-effect-search-clear]",
    );
    if (!t) return;
    if (t.dataset.lookup === "close") {
      panel.close();
      return;
    }
    if (t.dataset.lookupCard) {
      deps.inspect(Number(t.dataset.lookupCard));
      return;
    }
    if (t.dataset.effectSearch === LOOKUP_KEY) {
      openSearch(LOOKUP_KEY, deps.cards(), render);
      return;
    }
    if (t.dataset.effectSearchClear === LOOKUP_KEY) {
      clearSearch(LOOKUP_KEY);
      view.owned = "Any";
      view.sort = "Default";
      render();
    }
  });
  panel.addEventListener("change", (e) => {
    const s = e.target.closest?.("select[data-lookup]");
    if (!s) return;
    view[s.dataset.lookup] = s.value;
    render();
  });
  panel.addEventListener("close", () => {
    panel?.remove();
    panel = null;
    deps.closed?.();
  });
  panel.innerHTML = markup();
  document.body.append(panel);
  panel.showModal();
  // The search box takes the keyboard on desktop; on a touch screen that would open the keyboard over the list.
  if (!matchMedia?.("(pointer:coarse)").matches)
    panel
      .querySelector("[data-deck-bar-search]")
      ?.focus({ preventScroll: true });
  deps.opened?.(panel);
  return panel;
}
export const cardLookupOpen = () => !!panel?.isConnected && panel.open;
export function closeCardLookup() {
  if (panel?.open) panel.close();
}
// The card window's Where to Find tab and the lookup button's counts read the same index.
export function lookupRefresh() {
  if (panel?.isConnected) render();
}

// The button the run screens show (header) and the portrait shop puts beside BUY.
export const lookupButton = (cls = "") =>
  `<button type="button" class="card-lookup-button${cls ? " " + cls : ""}" data-do="card-lookup" aria-label="Card lookup" title="Card lookup">${LOOKUP_ICON}</button>`;
// A card with a magnifier, white line art like the header's other icons (no gold: basic UI rule).
const LOOKUP_ICON =
  '<svg class="navigation-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.500" y="2.500" width="11" height="15.500" rx="1.300"/><path d="M6.500 6.500h5M6.500 9.500h3"/><circle cx="15.500" cy="15" r="3.800"/><path d="M18.300 17.800 21.500 21"/></svg>';
