"""The relic list site (user, Dec 23: "host a site on cloudflare (similar to the press kit) that just has every relic and
relic fusion with all their details. It should also allow for searching and sorting").

Builds exports/relic-site/ (git-ignored) from a game build's content.json, by default the live webapp's, so the site
shows what players play: every relic, shadow relic and fused relic with its picture, price, kind, effect text and the
duelists who start with it, and each fused relic's recipe (the user, Dec 23: "Show the recipes"; --no-recipes leaves
them out). Retired relics are left out. Rebuild and redeploy after each release.

  python tools/build_relic_site.py [--content <content.json path or URL>] [--no-recipes]
Deploy (from multiplayer/cloudflare):
  ../../runtime/ai/node.exe node_modules/wrangler/bin/wrangler.js pages deploy ../../exports/relic-site \
      --project-name ygo-rogue --branch relics --commit-dirty=true
  -> https://relics.ygo-rogue.pages.dev
"""

from __future__ import annotations

import html
import json
import shutil
import sys
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
LIVE = "https://ygo-rogue.pages.dev/"
OUT = ROOT / "exports/relic-site"
RELIC_ART = ROOT / "android/web/public/assets/relics"
KINDS = {
    "offense": "Offense",
    "defense": "Defense",
    "economy": "Economy",
    "draw": "Draw",
    "healing": "Healing",
    "summoning": "Summoning",
    "summon": "Summoning",
    "other": "Other",
}


def fetch(src: str) -> bytes:
    if src.startswith("http"):
        req = urllib.request.Request(src, headers={"User-Agent": "relic-site-build"})
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read()
    return Path(src).read_bytes()


def art_file(art) -> Path | None:
    for p in (RELIC_ART / str(art), RELIC_ART / f"{art}.jpg"):
        if p.is_file():
            return p
    return None


def main(source: str, recipes: bool) -> None:
    c = json.loads(fetch(source))
    version = (
        json.loads(fetch(LIVE + "live-version.json"))["version"]
        if source.startswith(LIVE)
        else (ROOT / "VERSION").read_text(encoding="utf8").strip()
    )
    names = {k: v[0] for k, v in c["artifacts"].items()}
    starting: dict[str, list[str]] = {}
    for ch in c["characters"]:
        if ch.get("starting_relic") and ch.get("name"):
            starting.setdefault(ch["starting_relic"], []).append(ch["name"])
    fused = set(c.get("fusedRelics") or [])
    retired = set(c.get("retiredArtifacts") or [])
    recipes_of = c.get("fusionMaterials") or {}
    # Pictures are kept between builds (a picture is redrawn when its source is newer); the rest is written again.
    (OUT / "img").mkdir(parents=True, exist_ok=True)
    keep = set()
    rows = []
    for key, row in c["artifacts"].items():
        if key in retired:
            continue
        name, price, text = row[0], row[1], row[2]
        info = c["artifactInfo"].get(key, {})
        kind = "fused" if key in fused else "shadow" if key.startswith("cursed_") else "relic"
        entry = dict(
            key=key,
            name=name,
            price=price,
            text=text,
            tag=KINDS.get(info.get("tag"), "Other"),
            type=kind,
            starts=sorted(set(starting.get(key, []))),
        )
        if info.get("parts"):
            entry["parts"] = [names[p] for p in info["parts"] if p in names]
        if recipes and key in recipes_of:
            entry["recipe"] = [names[p] for p in recipes_of[key]["pieces"] if p in names]
            entry["needed"] = recipes_of[key].get("needed", len(entry["recipe"]))
            # Fixed pieces first, then "any N of" the rest, as the game's recipe window shows it (Unstable DNA).
            req = [names[p] for p in recipes_of[key].get("required", []) if p in names]
            if req:
                entry["required"] = req
        src = art_file(info.get("art"))
        if src and src.suffix.lower() == ".svg":
            shutil.copy2(src, OUT / "img" / f"{key}.svg")
            entry["img"] = f"img/{key}.svg"
        elif src:
            dest = OUT / "img" / f"{key}.webp"
            if not dest.exists() or dest.stat().st_mtime < src.stat().st_mtime:
                with Image.open(src) as im:
                    im = im.convert("RGBA")
                    im.thumbnail((240, 240), Image.Resampling.LANCZOS)
                    im.save(dest, "WEBP", quality=82, method=4)
            entry["img"] = f"img/{key}.webp"
        if "img" in entry:
            keep.add(entry["img"].split("/")[1])
        rows.append(entry)
    for old in (OUT / "img").iterdir():
        if old.name not in keep:
            old.unlink()
    rows.sort(key=lambda r: r["name"].casefold())
    (OUT / "relics.js").write_text(
        "window.RELICS=" + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf8"
    )
    page = (ROOT / "tools/relic-site/index.html").read_text(encoding="utf8")
    page = page.replace("{{VERSION}}", html.escape(version)).replace("{{COUNT}}", str(len(rows)))
    (OUT / "index.html").write_text(page, encoding="utf8")
    shutil.copy2(ROOT / "assets/img/zgo rogue iconArtboard 1.png", OUT / "icon.png")
    with Image.open(OUT / "icon.png") as im:
        im.convert("RGBA").resize((96, 96), Image.Resampling.LANCZOS).save(OUT / "icon.png")
    size = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
    counts = {t: sum(r["type"] == t for r in rows) for t in ("relic", "shadow", "fused")}
    print(f"{len(rows)} relics {counts}, {size / 1e6:.1f} MB in {OUT}")


if __name__ == "__main__":
    args = sys.argv[1:]
    src = args[args.index("--content") + 1] if "--content" in args else LIVE + "content.json"
    main(src, "--no-recipes" not in args)
