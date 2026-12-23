// Shiny cards (user, 2026-12-19). Each solo duel has a 1 in 100 chance that one card of the player's deck turns shiny
// for good (storage.roll_shiny, run at "begin"); profile.shiny_cards keeps the passcodes. A shiny card shows the foil
// the user picked from the demo (look A): a blue-to-lilac sweep plus a red/blue glow around the picture box.
// It shows wherever the card is the player's own: rewards, packs, run deck, deck editor, Collection, and in duels by
// the card's OWNER, so a stolen card stays shiny on the other side. Online opponents send theirs like sleeves do
// (Draft/Ultimate Collector rooms through the rooms Worker, Tag in the hello's profile).
// Markup: SHINY_FOIL goes right after the card's <img>. The <b> inside it is the card picture itself (object-fit:
// contain), found with container units; see .shiny-foil in mobile.css.
// The glow is drawn once; only the sweep moves (transform), and Performance Mode / reduced motion stop it.
import { effectChosen, effectOn } from "../ui/effect-options.js";
const MAX = 3000;
export function cleanShiny(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const v of list) {
    const n = Number(v);
    if (Number.isInteger(n) && n > 0 && n < 1e10 && !out.includes(n))
      out.push(n);
    if (out.length >= MAX) break;
  }
  return out;
}
let ownSource = () => null,
  partnerSource = () => null,
  mateSource = () => null,
  ownList = null,
  ownSet = new Set(),
  partnerList = null,
  partnerSet = new Set(),
  mateList = null,
  mateSet = new Set();
// mobile.js gives the live profile, the online opponent's list (null when there is none, e.g. the CPU) and a Tag co-op
// teammate's list (from their hello, like their sleeve).
export function setShinySources(own, partner, mate) {
  ownSource = own || ownSource;
  partnerSource = partner || partnerSource;
  mateSource = mate || mateSource;
}
function own() {
  const l = ownSource()?.shiny_cards;
  if (l !== ownList) {
    ownList = l;
    ownSet = new Set(cleanShiny(l));
  }
  return ownSet;
}
function mate() {
  const l = mateSource();
  if (l !== mateList) {
    mateList = l;
    mateSet = new Set(cleanShiny(l));
  }
  return mateSet;
}
function partner() {
  const l = partnerSource();
  if (l !== partnerList) {
    partnerList = l;
    partnerSet = new Set(cleanShiny(l));
  }
  return partnerSet;
}
// The foil sits right after the card's <img> and is laid over it from the image's own box (offsetLeft/Top/Width/Height),
// so it fits every layout (grid inspect panes, tiles with a name under the picture, field zones) without changing the
// markup around the image. A ResizeObserver keeps it in place when the image loads or resizes; only shiny images are
// observed, so this costs nothing for ordinary cards. The image's parent is made the positioned box both are measured from.
export const SHINY_FOIL =
  '<i class="shiny-foil" aria-hidden="true"><b></b></i>';
const watcher =
  typeof ResizeObserver === "function"
    ? new ResizeObserver((entries) => {
        for (const e of entries) place(e.target);
      })
    : null;
function place(img) {
  const f = img.nextElementSibling;
  if (!img.isConnected || !f?.classList?.contains("shiny-foil")) {
    watcher?.unobserve(img);
    return;
  }
  const parent = img.parentElement;
  if (parent && !parent.dataset.shinyPositioned) {
    parent.dataset.shinyPositioned = "1";
    if (getComputedStyle(parent).position === "static")
      parent.style.position = "relative";
  }
  const s = f.style;
  s.left = img.offsetLeft + "px";
  s.top = img.offsetTop + "px";
  s.width = img.offsetWidth + "px";
  s.height = img.offsetHeight + "px";
}
let queued = false;
export function placeFoils() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    for (const f of document.querySelectorAll(".shiny-foil")) {
      const img = f.previousElementSibling;
      if (img?.tagName !== "IMG") continue;
      place(img);
      watcher?.observe(img);
      if (!img.complete)
        img.addEventListener("load", () => place(img), { once: true });
    }
  });
}
// owner: 0 = the player (default, every screen outside a duel), 1 = the duel opponent, 2 = the Tag co-op teammate.
export function isShiny(id, owner = 0) {
  const n = Number(id);
  if (!n) return false;
  return (owner === 1 ? partner() : owner === 2 ? mate() : own()).has(n);
}
// Settings > Effects > Shiny Cards off (Dec 23): no foil at all, so no ResizeObserver work either.
export function shinyFoil(id, owner = 0) {
  if (!effectOn("shiny") || !isShiny(id, owner)) return "";
  placeFoils();
  return SHINY_FOIL;
}
// What an online opponent receives (rooms POST and Tag hello).
export function shinyPayload(profile) {
  return cleanShiny(profile?.shiny_cards).slice(-300);
}
// After a duel (user, Dec 22): a small window shows the card that turned shiny in it. The roll happens at "begin"
// (storage.roll_shiny never picks a card that is already shiny) and run.mobile_duel.new_shiny keeps it until "finish",
// so mobile.js reads it right before "finish" and opens this after the result screen. Each duel shows it once.
const shownShiny = new Set();
export function duelShiny(duel, seen = shownShiny) {
  const code = cleanShiny([duel?.new_shiny])[0];
  if (!code) return 0;
  const key = (duel.seed ?? "") + ":" + code;
  if (seen.has(key)) return 0;
  seen.add(key);
  return code;
}
const escText = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function showShinyPopup({ code, name, src, sound } = {}) {
  if (!code || typeof document === "undefined" || !effectChosen("shiny"))
    return null;
  const d = document.createElement("dialog");
  d.className = "shiny-popup";
  d.setAttribute("aria-label", "A card turned shiny!");
  d.innerHTML = `<form method="dialog"><h2>A card turned shiny!</h2><div class="shiny-popup-card"><img draggable="false" src="${escText(src)}" alt="${escText(name || "Card")}">${SHINY_FOIL}</div><strong>${escText(name || "Card")}</strong><p>It keeps its shine for good.</p><button class="primary" autofocus>OK</button></form>`;
  document.body.append(d);
  d.addEventListener("close", () => d.remove(), { once: true });
  d.showModal();
  placeFoils();
  sound?.();
  return d;
}
