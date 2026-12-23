// Secret codes on screen (Discord, 2026-12-23): a big streamer played live and his whole audience could read his cloud
// save code. Cloud save codes and room codes now show as dots with a Show button; Copy still copies the real code.
// Every window opens with its code hidden. A lobby (remember) redraws on every player change, so a revealed room code
// stays shown through those redraws and is forgotten when a lobby control is drawn while none is on screen yet.
const revealed = new Set();
const EYE =
  '<svg class="secret-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><svg class="secret-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

// Letters and digits become dots; dashes stay so the code's shape is still recognisable.
export const maskCode = (code) =>
  String(code || "").replace(/[A-Za-z0-9]/g, "•");

const escAttr = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const onScreen = () =>
  typeof document !== "undefined" && !!document.querySelector("[data-secret-remember]");

// Copies without showing it: the clipboard API, else a hidden text field (older Android WebViews).
export async function copyText(code) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(code);
      return true;
    } catch {}
  }
  const field = document.createElement("textarea");
  field.value = code;
  field.readOnly = true;
  field.style.cssText =
    "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0";
  document.body.append(field);
  const previous = document.activeElement;
  let copied = false;
  try {
    field.focus();
    field.select();
    field.setSelectionRange(0, code.length);
    copied = document.execCommand("copy");
  } catch {
  } finally {
    field.remove();
    previous?.focus?.({ preventScroll: true });
  }
  return copied;
}
export const isRevealed = (code) => revealed.has(String(code || ""));
export const forgetReveals = () => revealed.clear();

// tag: element for the code text; cls: its class; kind: "code" (cloud save) or "room code", for the button labels;
// icon: an eye icon button (room lobbies) instead of a Show/Hide text button (Settings, the cloud save window).
export function secretCodeMarkup(
  code,
  { tag = "strong", cls = "", kind = "code", icon = false, buttonClass = "", remember = false } = {},
) {
  code = String(code || "");
  if (remember && !onScreen()) revealed.clear();
  const shown = remember && revealed.has(code),
    label = (shown ? "Hide " : "Show ") + kind,
    text = shown ? code : maskCode(code);
  return `<${tag} class="secret-code-text ${cls}" data-no-i18n>${escAttr(text)}</${tag}><button type="button" class="secret-code-toggle${icon ? " secret-code-icon" : ""}${shown ? " is-shown" : ""}${buttonClass ? " " + buttonClass : ""}" data-secret-code="${escAttr(code)}" data-secret-kind="${escAttr(kind)}"${remember ? " data-secret-remember" : ""} aria-pressed="${shown}" aria-label="${label}" title="${label}">${icon ? EYE : shown ? "Hide" : "Show"}</button>`;
}

// One delegated handler: flips the code text just before the button and remembers it for re-renders.
export function toggleSecretCode(button) {
  const code = button.dataset.secretCode || "",
    kind = button.dataset.secretKind || "code",
    text = button.previousElementSibling,
    shown = !button.classList.contains("is-shown");
  if (shown && "secretRemember" in button.dataset) revealed.add(code);
  else revealed.delete(code);
  if (text?.classList.contains("secret-code-text"))
    text.textContent = shown ? code : maskCode(code);
  const label = (shown ? "Hide " : "Show ") + kind;
  button.classList.toggle("is-shown", shown);
  button.setAttribute("aria-pressed", String(shown));
  button.setAttribute("aria-label", label);
  button.title = label;
  if (!button.classList.contains("secret-code-icon"))
    button.textContent = shown ? "Hide" : "Show";
  return shown;
}

if (typeof document !== "undefined")
  document.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest?.("[data-secret-code]");
      if (!button) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleSecretCode(button);
    },
    true,
  );
