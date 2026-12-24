// X-Ray Glasses (relics_dec24.py; Discord #10 UberTrainer3000, user 2026-12-24: "Put a new button on the packs when the
// player owns this that lets them see what this exact pack holds before buying it"). Each booster on sale gets an X-RAY
// button; the backend rolls the pack once ('xray-pack', kept on the shop item as `xray`) and buying it gives those cards.

export const XRAY_RELIC = "x_ray_glasses";

// Whether the run sees inside its shop packs: X-Ray Glasses owned or copied by Magic Mirror.
export function hasXray(run) {
  return !!(
    run?.artifacts?.includes(XRAY_RELIC) || run?.mirror_copy === XRAY_RELIC
  );
}

// The X-RAY button on shop pack `index`, or "" when it has none (no relic, not a pack, or sold).
export function xrayButton(run, item, index) {
  if (!hasXray(run) || item?.kind !== "pack" || item.sold) return "";
  return `<button type="button" class="xray-pack" data-do="xray-pack" data-index="${index}" aria-label="See the cards inside this pack" title="See the cards inside this pack">X-RAY</button>`;
}

// The window body listing the pack's cards; `cardButton(id, attrs)` is mobile.js's card tile.
export function xrayContents(ids, cardButton) {
  return `<p>This pack holds exactly these cards. Buying it gives you these ${ids.length} cards.</p><div class="cardgrid xray-cards">${ids.map((id) => cardButton(id, `data-inspect="${id}"`)).join("")}</div>`;
}
