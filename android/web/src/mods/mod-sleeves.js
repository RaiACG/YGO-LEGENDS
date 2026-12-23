// Card sleeves for mods' duelists (review Dec 23b; Pennybags on Discord, Dec 22: the duelists of a mod had empty
// sleeve slots in Settings › Display, "I'm assuming they're generated automatically"). The game's duelist sleeves are
// drawn ahead of time (tools/generate_character_sleeves.cjs), so a mod's duelist pointed at a file that is not there.
// A duelist with its own picture (characters.json "sleeve") or a mod file at assets/sleeves/<slug>.jpg keeps it; the
// others get one drawn here once at start, in the same spirit: the portrait over its signature card's art (else the
// card back) in a thin frame, card-back sized (214 x 307, as the game's ship). One small canvas per duelist, one at a
// time after start-up work, nothing per frame.
import { CARD_BACK, setMadeSleeve, sleeveSlug } from "../cosmetics/sleeves.js";

export const SLEEVE_W = 214,
  SLEEVE_H = 307;
// What to draw: [{slug, sprite, art}] for the playable mod duelists without a sleeve of their own.
export function modSleeveJobs(content, hasAsset = () => false) {
  const chars = content?.characters || [],
    game = new Set(
      chars.filter((c) => c && !c.mod_key).map((c) => sleeveSlug(c.name)),
    ),
    byName = new Map((content?.cards || []).map((c) => [c.name, c.id])),
    seen = new Set();
  const jobs = [];
  for (const i of content?.playable || []) {
    const c = chars[i];
    if (!c?.mod_key || c.sleeve || !c.sprite) continue;
    const slug = sleeveSlug(c.name);
    if (!slug || game.has(slug) || seen.has(slug)) continue;
    seen.add(slug);
    if (hasAsset(`assets/sleeves/${slug}.jpg`)) continue;
    const card = byName.get(c.cards?.[0]);
    jobs.push({
      slug,
      sprite: "assets/" + String(c.sprite).replace(/^assets\//, ""),
      art: card ? `assets/cards/${card}.jpg` : null,
    });
  }
  return jobs;
}
const load = async (src) => {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
};
// Cover-fit of the picture's part (sx, sy, sw, sh) into the canvas box.
function cover(
  ctx,
  img,
  box,
  part = [0, 0, img.naturalWidth, img.naturalHeight],
) {
  const [sx, sy, sw, sh] = part,
    s = Math.max(box.w / sw, box.h / sh),
    w = box.w / s,
    h = box.h / s;
  ctx.drawImage(
    img,
    sx + (sw - w) / 2,
    sy + (sh - h) / 2,
    w,
    h,
    box.x,
    box.y,
    box.w,
    box.h,
  );
}
async function draw(job, url) {
  const canvas = document.createElement("canvas");
  canvas.width = SLEEVE_W;
  canvas.height = SLEEVE_H;
  const ctx = canvas.getContext("2d"),
    inner = { x: 7, y: 7, w: SLEEVE_W - 14, h: SLEEVE_H - 14 };
  ctx.fillStyle = "#0b1626";
  ctx.fillRect(0, 0, SLEEVE_W, SLEEVE_H);
  // The signature card's illustration (its art box), else the card back.
  const art = job.art ? await load(url(job.art)).catch(() => null) : null;
  if (art) {
    const w = art.naturalWidth,
      h = art.naturalHeight;
    cover(ctx, art, inner, [w * 0.12, h * 0.19, w * 0.76, h * 0.51]);
  } else {
    const back = await load(url(CARD_BACK)).catch(() => null);
    if (back) cover(ctx, back, inner);
  }
  ctx.fillStyle = "rgba(5, 10, 20, 0.35)";
  ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
  const sprite = await load(url(job.sprite));
  const s = Math.min(
      (inner.w * 0.96) / sprite.naturalWidth,
      (inner.h * 0.9) / sprite.naturalHeight,
    ),
    sw = sprite.naturalWidth * s,
    sh = sprite.naturalHeight * s;
  ctx.drawImage(
    sprite,
    inner.x + (inner.w - sw) / 2,
    inner.y + inner.h - sh,
    sw,
    sh,
  );
  // The frame: the UI's pastel blue (no yellow).
  ctx.strokeStyle = "#bcdff6";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, SLEEVE_W - 6, SLEEVE_H - 6);
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) throw Error("encode");
  return URL.createObjectURL(blob);
}
// mod-loader.js calls this once the mods' duelists are in content (not awaited). url: a path to what to load.
const made = new Set(); // content can be refreshed again: each sleeve is drawn once
export async function makeModSleeves(
  content,
  { hasAsset, url = (p) => p } = {},
) {
  for (const job of modSleeveJobs(content, hasAsset)) {
    if (made.has(job.slug)) continue;
    made.add(job.slug);
    await new Promise((resolve) => setTimeout(resolve, 0));
    try {
      setMadeSleeve(job.slug, await draw(job, url));
    } catch {
      setMadeSleeve(job.slug, CARD_BACK); // the standard back rather than an empty slot
    }
  }
}
