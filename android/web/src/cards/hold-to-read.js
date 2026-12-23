// Hold to read a card. 冷到零度 C made it as the mod "Hold to read a card" (Discord, 2026-12-11) and agreed to it being
// built in (user, 2026-12-11: "i got permission add it"). On a touch screen in a duel (Tag Duels included), holding a card
// you can see opens its card window, and lifting the finger closes it again. A quick tap still opens the card's actions;
// moving the finger first (dragging a card to play it, an attack drag) cancels the hold. Mouse and controller keep
// right-click and X. Face-down cards of the opponent carry no data-preview, so a hold never shows them.
// Cost: a few listeners that do nothing until a finger rests on a card; one timer per press.
export const HOLD_MS = 450,
  MOVE_PX = 10; // MOVE_PX stays under attack-drag.js DRAG_START_PX, so a drag always cancels the hold

// The duel card a hold at this target reads, or null.
const CLICK_SUPPRESS_MS = 600; // how long after lifting the finger its click is still swallowed
export function readableCard(target, modal) {
  const card = target?.closest?.(".duel [data-preview]");
  return card && Number(card.dataset.preview) > 0 && !modal?.contains(card)
    ? card
    : null;
}

// Right-click reads a duel card too (user, Dec 15: the card menu lost its Inspect button, "holding or right clicking
// already opens that window"). Only a real mouse right-click counts: the controller's B sends a scripted one (isTrusted
// false) that keeps pressing Cancel, and a right button held for RIGHT_HOLD_MS is the "No chain" hold, not a read.
export const RIGHT_HOLD_MS = 300;
// Dec 23c (Discord Dejoski, macOS web): while a "Do not chain / Do not activate" button is up, a right-click declines
// and never also reads the card under the pointer (declining = that button is visible and enabled).
export function rightClickCard(e, modal, pressedMs = 0, declining = false) {
  if (
    declining ||
    !e?.isTrusted ||
    e.button !== 2 ||
    (e.pointerType && e.pointerType !== "mouse") ||
    modal?.open ||
    pressedMs >= RIGHT_HOLD_MS
  )
    return null;
  return readableCard(e.target, modal);
}

// open(card) opens the card window and returns it (null if it did not open); close(panel) closes that window if it is still
// the one shown. enabled() is the setting, inDuel() is true while a duel is on screen.
export function installHoldToRead({
  doc = document,
  win = window,
  modal,
  enabled,
  inDuel,
  open,
  close,
  holdMs = HOLD_MS,
}) {
  let press = null,
    suppressUntil = 0;
  const finish = () => {
    if (!press) return;
    const ended = press;
    press = null;
    clearTimeout(ended.timer);
    // The click that follows lifting the finger is not a tap on the card (it would open its actions).
    if (ended.panel) {
      suppressUntil = performance.now() + CLICK_SUPPRESS_MS;
      close(ended.panel);
    }
  };
  doc.addEventListener(
    "pointerdown",
    (e) => {
      suppressUntil = 0;
      if (press) {
        finish();
        return;
      } // a second finger ends the hold
      if (
        e.pointerType !== "touch" ||
        !e.isPrimary ||
        modal.open ||
        !inDuel() ||
        !enabled()
      )
        return;
      const card = readableCard(e.target, modal);
      if (!card) return;
      const held = (press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        panel: null,
        el: card,
        code: card.dataset.preview,
      });
      held.timer = setTimeout(() => read(held), holdMs);
    },
    true,
  );
  const read = (held) => {
    clearTimeout(held.timer);
    if (
      press !== held ||
      held.panel ||
      !held.el.isConnected ||
      held.el.dataset.preview !== held.code ||
      modal.open ||
      !inDuel()
    )
      return;
    held.panel = open(held.el) || null;
    if (!held.panel) press = null;
  };
  // Discord Dec 19 #6 (Chinopa, phone: holding stopped reading cards): a phone whose own touch-and-hold is quicker than
  // HOLD_MS (Android 12+: 400 ms) sends contextmenu and then pointercancel, which ended the hold before it opened (or
  // closed the window at once). That native long press on the held card is the hold itself, and a pointercancel once the
  // window is open leaves it open; it then closes like any card window.
  doc.addEventListener(
    "contextmenu",
    (e) => {
      if (press && !press.panel && readableCard(e.target, modal) === press.el) {
        e.preventDefault();
        read(press);
      }
    },
    true,
  );
  doc.addEventListener(
    "pointermove",
    (e) => {
      if (!press || e.pointerId !== press.id || press.panel) return;
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) >= MOVE_PX)
        finish();
    },
    { capture: true, passive: true },
  );
  doc.addEventListener(
    "pointerup",
    (e) => {
      if (press && e.pointerId === press.id) finish();
    },
    true,
  );
  doc.addEventListener(
    "pointercancel",
    (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (press.panel) {
        clearTimeout(press.timer);
        press = null;
      } else finish();
    },
    true,
  );
  win.addEventListener("blur", finish);
  doc.addEventListener("visibilitychange", () => {
    if (doc.hidden) finish();
  });
  doc.addEventListener(
    "click",
    (e) => {
      if (!suppressUntil) return;
      const late = performance.now() > suppressUntil;
      suppressUntil = 0;
      if (late || !e.detail) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  // Whether a press on this target may start a hold (the "No chain" screen hold leaves those to the card window).
  return {
    startsHold: (e) =>
      e.pointerType === "touch" && enabled() && !!readableCard(e.target, modal),
  };
}
