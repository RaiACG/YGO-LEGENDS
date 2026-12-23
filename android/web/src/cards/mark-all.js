// "★ All" (itch.io request; user 2026-11-22): one small menu that marks every card the editor currently shows, all pages,
// Yes, No or none, after an inline confirm with the count. Used by the Character settings marks editor and the solo deck
// editor. A <details> menu: opening it needs no handler, and nothing runs until a choice is confirmed.
// Rows of [mark value, symbol, button label, confirm text]. Mark values are the card mark codes: 1 = Yes, -1 = No, 0 = cleared.
const CHOICES = [
  [1, "★", "Mark Yes", "Mark {0} cards Yes?"],
  [-1, "✕", "Mark No", "Mark {0} cards No?"],
  [0, "☆", "Clear marks", "Clear the marks on {0} cards?"],
];
// The closed "★ All" menu; its empty .mark-all-menu is filled when it opens.
export const markAllMarkup = () =>
  `<details class="mark-all"><summary title="Mark every card shown" aria-label="Mark every card shown"><span aria-hidden="true">★</span> <span>All</span><span aria-hidden="true"> ▾</span></summary><div class="mark-all-menu"></div></details>`;
// The deck editor also marks No every card shown that is not in the deck (nclanc on itch.io, Dec 22: "mark all cards
// with a red X that aren't a part of our deck"; dev: "will do"). Only where the caller gives outside().
const OUTSIDE = [-1, "✕", "Not in deck", "Mark {0} cards not in the deck No?"];
// The menu's choices, under the count of cards shown.
const options = (count, outside) =>
  `<small>${"All {0} cards shown".replace("{0}", count.toLocaleString())}</small>${CHOICES.map(([mark, sym, label]) => `<button type="button" class="${mark < 0 ? "no" : ""}" data-mark-all="${mark}"><b>${sym}</b>${label}</button>`).join("")}${outside ? `<button type="button" class="no" data-mark-all="-1" data-mark-outside><b>${OUTSIDE[1]}</b>${OUTSIDE[2]}</button>` : ""}`;
// The inline confirm for mark `mark` on `count` cards.
const confirmMarkup = (count, mark, outside) => {
  const row = outside ? OUTSIDE : CHOICES.find((c) => c[0] === mark);
  return `<p>${row[3].replace("{0}", count.toLocaleString())}</p><div class="mark-all-confirm"><button type="button" class="primary" data-mark-all-go="${mark}"${outside ? " data-mark-outside" : ""}>Confirm</button><button type="button" data-mark-all-cancel>Cancel</button></div>`;
};
// Call from a document click listener. count(): how many cards are shown now; apply(mark, { outside }) does the marking.
// outside(), optional: how many of them are not in the deck. Returns true when the click belonged to a menu.
export function handleMarkAllClick(e, { count, apply, outside }) {
  const box = e.target.closest?.(".mark-all");
  if (!box) return false;
  const menu = box.querySelector(".mark-all-menu"),
    n = count();
  // Open towards the free side: a button wrapped to the left edge (phone portrait) opens rightwards.
  if (e.target.closest("summary")) {
    menu.innerHTML = options(n, !!outside);
    const left = box.getBoundingClientRect().left < innerWidth / 2;
    menu.style.left = left ? "0" : "";
    menu.style.right = left ? "auto" : "";
    return true;
  }
  const pick = e.target.closest("[data-mark-all]");
  if (pick) {
    e.preventDefault();
    const out = !!outside && pick.hasAttribute("data-mark-outside"),
      k = out ? outside() : n;
    menu.innerHTML = k
      ? confirmMarkup(k, Number(pick.dataset.markAll), out)
      : options(n, !!outside);
    return true;
  }
  const go = e.target.closest("[data-mark-all-go]");
  if (go) {
    e.preventDefault();
    box.open = false;
    void apply(Number(go.dataset.markAllGo), {
      outside: !!outside && go.hasAttribute("data-mark-outside"),
    });
    return true;
  }
  if (e.target.closest("[data-mark-all-cancel]")) {
    e.preventDefault();
    box.open = false;
    return true;
  }
  return true;
}
// Close an open menu on a click elsewhere.
export function closeMarkAllMenus(e) {
  for (const box of document.querySelectorAll(".mark-all[open]"))
    if (!box.contains(e.target)) box.open = false;
}
