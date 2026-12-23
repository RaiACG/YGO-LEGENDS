// Dec 23 backlog (nclanc on itch.io, Dec 22; dev "Fair point on the mark filter, will do"): the deck editor's "★ All"
// menu marks No (✕) every card shown that the deck has no copy of.
import { describe, expect, it, vi } from "vitest";
import { handleMarkAllClick } from "../../android/web/src/cards/mark-all.js";

globalThis.innerWidth = 1000;
// A tiny stand-in for the menu: the clicked element answers closest() for the selectors the handler asks.
function menuBox() {
  const menu = { innerHTML: "", style: {} };
  const box = { open: true, querySelector: () => menu, getBoundingClientRect: () => ({ left: 800 }) };
  return { box, menu };
}
const click = (box, { summary = false, attrs = {} } = {}) => {
  const el = {
    dataset: { markAll: attrs["data-mark-all"], markAllGo: attrs["data-mark-all-go"] },
    hasAttribute: (a) => a in attrs,
    closest: (sel) =>
      sel === ".mark-all"
        ? box
        : sel === "summary"
          ? summary
            ? el
            : null
          : sel.slice(1, -1) in attrs
            ? el
            : null,
  };
  return { target: el, preventDefault() {} };
};

describe("mark-all › Not in deck", () => {
  it("is offered only where the editor knows the deck", () => {
    const { box, menu } = menuBox();
    handleMarkAllClick(click(box, { summary: true }), { count: () => 9, apply() {} });
    expect(menu.innerHTML).not.toContain("data-mark-outside");
    handleMarkAllClick(click(box, { summary: true }), { count: () => 9, outside: () => 4, apply() {} });
    expect(menu.innerHTML).toContain("Not in deck");
  });
  it("asks with the count of cards outside the deck and marks only those No", () => {
    const { box, menu } = menuBox();
    const apply = vi.fn();
    const opts = { count: () => 9, outside: () => 4, apply };
    handleMarkAllClick(click(box, { attrs: { "data-mark-all": "-1", "data-mark-outside": "" } }), opts);
    expect(menu.innerHTML).toContain("Mark 4 cards not in the deck No?");
    handleMarkAllClick(click(box, { attrs: { "data-mark-all-go": "-1", "data-mark-outside": "" } }), opts);
    expect(apply).toHaveBeenCalledWith(-1, { outside: true });
    handleMarkAllClick(click(box, { attrs: { "data-mark-all-go": "1" } }), opts);
    expect(apply).toHaveBeenLastCalledWith(1, { outside: false });
  });
});
