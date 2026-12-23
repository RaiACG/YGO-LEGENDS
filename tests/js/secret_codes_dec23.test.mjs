// Secret codes on screen (streamers, Discord 2026-12-23): cloud save codes and lobby room codes show as dots with a
// Show button and a Copy button that copies the real code; a room code shows normally once the match has started.
import { describe, expect, it } from "vitest";

// The modules add one delegated click handler; nothing is on screen, so every render is a newly opened window.
globalThis.document ??= { addEventListener() {}, querySelector: () => null };

const { maskCode, secretCodeMarkup, toggleSecretCode, forgetReveals } =
  await import("../../android/web/src/core/secret-code.js");
const { roomCodeControl } = await import(
  "../../android/web/src/multiplayer/room-code.js"
);
const { cloudSettingsMarkup, cloudCodeMarkup } = await import(
  "../../android/web/src/platform/cloud-save-ui.js"
);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const btn = (label, action) => `<button data-do="${action}">${label}</button>`;
const visibleText = (html) => html.replace(/<[^>]*>/g, " ");

// A tiny stand-in for the button and its code text, enough for toggleSecretCode.
function fakeButton(code, kind = "code") {
  const text = { textContent: maskCode(code), classList: { contains: (c) => c === "secret-code-text" } };
  const classes = new Set(["secret-code-toggle"]);
  const attrs = {};
  return {
    text,
    dataset: { secretCode: code, secretKind: kind },
    previousElementSibling: text,
    classList: {
      contains: (c) => classes.has(c),
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
    },
    setAttribute: (k, v) => (attrs[k] = v),
    attrs,
    textContent: "Show",
  };
}

describe("secret codes", () => {
  it("masks letters and digits and keeps the dashes", () => {
    expect(maskCode("K7QXM-4TB9R")).toBe("•••••-•••••");
  });

  it("the cloud save code in Settings is hidden, with Show and Copy", () => {
    forgetReveals();
    const html = cloudSettingsMarkup({ enabled: true, code: "K7QXM-4TB9R" }, btn, esc);
    expect(visibleText(html)).not.toContain("K7QXM");
    expect(html).toContain("•••••-•••••");
    expect(html).toContain('data-secret-code="K7QXM-4TB9R"');
    expect(html).toContain('aria-label="Show code"');
    expect(html).toContain('data-do="cloud-copy-code"');
  });

  it("the cloud save code window starts hidden too", () => {
    forgetReveals();
    const html = cloudCodeMarkup("K7QXM-4TB9R", "Your code:", btn, esc);
    expect(visibleText(html)).not.toContain("K7QXM");
    expect(html).toContain('data-do="cloud-copy-code"');
  });

  it("a lobby room code is dots with Show and a Copy button holding the real code", () => {
    forgetReveals();
    const html = roomCodeControl("abcde");
    expect(visibleText(html)).not.toContain("ABCDE");
    expect(html).toContain('data-copy-room="ABCDE"');
    expect(html).toContain('aria-label="Show room code"');
  });

  it("a started match shows the room code as before", () => {
    const html = roomCodeControl("ABCDE", true);
    expect(html).toContain('<strong class="room-lobby-code">ABCDE</strong>');
    expect(html).not.toContain("data-secret-code");
  });

  it("Show reveals the code, Hide hides it again, and a newly opened window starts hidden", () => {
    forgetReveals();
    const b = fakeButton("ABCDE", "room code");
    expect(toggleSecretCode(b)).toBe(true);
    expect(b.text.textContent).toBe("ABCDE");
    expect(b.attrs["aria-label"]).toBe("Hide room code");
    // No code control is on screen, so a fresh render forgets reveals: the window opened again.
    expect(visibleText(secretCodeMarkup("ABCDE"))).not.toContain("ABCDE");
    const again = fakeButton("ABCDE", "room code");
    toggleSecretCode(again);
    expect(toggleSecretCode(again)).toBe(false);
    expect(again.text.textContent).toBe("•••••");
  });
});
