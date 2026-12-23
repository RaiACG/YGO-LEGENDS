// "Show more" buttons that press themselves (user, 2026-12-22): a long card list in a window (a pack's cards, a shop
// boost's cards) loads its next cards when the player scrolls near its end, so nobody has to find and click the button.
// The button stays as it was: it still works by click and keyboard, and it is what a list too short to scroll shows.
//
// Cheap on purpose (low-end Android WebViews): one IntersectionObserver on the button itself, no scroll listener. The
// list's draw calls sync() after every redraw: that makes a fresh observer, whose first answer already sees the new
// layout, so a list that still ends inside the margin after a load keeps loading, and a hidden button (nothing left to
// load) stops it. Between the automatic press and the redraw's sync() nothing else can press it (no double loads).
// Only a scrolled list loads by itself: a window that opens with the button in view waits for a click or a scroll.
export const AUTO_MORE_MARGIN = "0px 0px 360px 0px";

// The box the list scrolls in: the closest parent that scrolls (the window, #modal), else the page.
export function scrollBox(el) {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === "auto" || o === "scroll" || o === "overlay") return p;
  }
  return null;
}

// `closeOn`: an element whose 'close' event ends it (the <dialog>). Returns {sync, stop}.
export function autoMore(
  button,
  { closeOn = null, margin = AUTO_MORE_MARGIN } = {},
) {
  const IO = globalThis.IntersectionObserver;
  if (!button || typeof IO !== "function") return { sync() {}, stop() {} };
  let io = null,
    busy = false,
    root = null;
  const stop = () => {
    io?.disconnect();
    io = null;
    closeOn?.removeEventListener?.("close", closed);
  };
  // A <dialog>'s 'close' event comes a task after close(): by then the game may have opened this list in it again, so
  // only a list that is gone or in a window that stayed closed stops here.
  const closed = () => {
    if (!button.isConnected || !closeOn.open) stop();
  };
  const scrolled = () =>
    (root ? root.scrollTop : document.scrollingElement?.scrollTop || 0) > 0;
  const seen = (entries) => {
    const e = entries[entries.length - 1];
    // A detached button (a card inspected over the window) waits: it is put back when the inspection closes.
    if (
      !e?.isIntersecting ||
      busy ||
      !button.isConnected ||
      button.hidden ||
      button.disabled ||
      !scrolled()
    )
      return;
    busy = true;
    button.click();
  };
  const sync = () => {
    stop();
    busy = false;
    if (!button.isConnected || button.hidden) return;
    root = scrollBox(button);
    io = new IO(seen, { root, rootMargin: margin });
    io.observe(button);
    closeOn?.addEventListener?.("close", closed);
  };
  return { sync, stop };
}
