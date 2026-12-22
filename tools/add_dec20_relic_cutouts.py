"""Nori's and Deds' relic cutouts of Dec 15-20 (Discord #Relic Cutouts, after the Dec 14 round). The user, Dec 20:
"apply the new cutouts from the discord thread for cutouts to the game". Each relic below still showed a square card
crop; its cut is fitted onto a 500x500 transparent square (longest side 486, centred, the Dec 10 recipe), saved as
assets/img/relics/<Relic name>.png and listed in data/relic-custom-art.json; the old crop is removed and old patch notes
(data/patch-notes, the source, and the built android/web/patch-notes) point to the cutout.
The user's pick (Dec 20: "use the deds emblem on skin, ignore the rest that is waiting for my pick"): Scorpion Emblem
shows Deds' scorpion emblem on a piece of skin (Dec 17) instead of Don Zaloog, whose picture stays on Don Zaloog's
Hideout. Deds' three Spirit Sanctuary pictures are not used.
  python/python.exe -B tools/add_dec20_relic_cutouts.py <Discord export images folder>
  python/python.exe -B tools/add_dec20_relic_cutouts.py --picks <Discord export images folder>   (the pick only)
"""

import json, sys, urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "tools"))
import content, campaign
import add_dec13_relic_cutouts as dec13

# relic key -> (artist, Discord image file '<message id>-<attachment index>'); the last version when one was reposted.
CUTS = {
    "tenacity_of_the_weak": ("Deds", "1582269709922074685-1"),  # Mokey Mokey
    "cursed_reversed_remedy": (
        "Nori",
        "1583148690019717161-0",
    ),  # Bad Reaction to Simochi
    "photosynthesis": (
        "Nori",
        "1583327218602606685-0",
    ),  # The World Tree, base of the tree redone
    "copycat_mirror": (
        "Nori",
        "1583325766672846950-0",
    ),  # Mystical Refpanel, brighter beams
    "crump_card": (
        "Nori",
        "1584033027405783082-0",
    ),  # Compulsory Evacuation Device, speck removed
    "dark_rulers_court": (
        "Nori",
        "1583372656013746227-0",
    ),  # Skull Archfiend of Lightning
    "gaias_bulwark": ("Deds", "1583561862409097418-0"),  # Granmarg the Rock Monarch
    "destiny_draw": (
        "Nori",
        "1584032368497270885-0",
    ),  # Card of Demise, background removed
    "dimensional_sovereign": ("Nori", "1584217349580521552-0"),  # Dimension Fusion
    # Tytannial: the cut-out an opponent's portrait already uses (some AI clean-up around the leaves); Nori offers to
    # redraw the leaves by hand if the user wants.
    "eternal_garden": ("Nori", "1584222282287546431-0"),
}
# The user's picks: cuts that replace art the relic already had.
PICKS = {"scorpion_emblem": ("Deds", "1582938896528973865-0")}


def card_id(key):
    return campaign.BY_NAME[content.ART_INFO[key]["art"]]["id"]


def main(images):
    from safe_write import write_bytes

    path = ROOT / "assets/data/relic-custom-art.json"
    custom = json.loads(path.read_text(encoding="utf8"))
    for key, (_, img) in CUTS.items():
        assert key not in custom, f"{key} already has its own art"
        name = content.ARTIFACTS[key][0] + ".png"
        assert not (ROOT / "assets/img/relics" / name).exists(), name
        write_bytes(
            ROOT / "assets/img/relics" / name, dec13.fit(Path(images) / f"{img}.png")
        )
        custom[key] = name
    write_bytes(
        path, (json.dumps(custom, indent=2, ensure_ascii=False) + "\n").encode("utf8")
    )
    for key in CUTS:
        art = content.ART_INFO[key]["art"]
        crop = ROOT / f"assets/img/relics/{card_id(key)}.jpg"
        if crop.exists() and not any(
            k not in custom and v.get("art") == art for k, v in content.ART_INFO.items()
        ):
            crop.unlink()
        link = "relics/" + urllib.parse.quote(custom[key])
        for folder in ("assets/data/patch-notes", "android/web/patch-notes"):
            for page in (ROOT / folder).rglob("*.html"):
                s = page.read_text(encoding="utf8")
                if f"relics/{card_id(key)}.jpg" in s:
                    write_bytes(
                        page,
                        s.replace(f"relics/{card_id(key)}.jpg", link).encode("utf8"),
                    )


def apply_picks(images):
    from safe_write import write_bytes

    path = ROOT / "assets/data/relic-custom-art.json"
    custom = json.loads(path.read_text(encoding="utf8"))
    for key, (_, img) in PICKS.items():
        was = custom.get(key)
        name = content.ARTIFACTS[key][0] + ".png"
        write_bytes(
            ROOT / "assets/img/relics" / name, dec13.fit(Path(images) / f"{img}.png")
        )
        custom[key] = name
        if was and was != name and was not in custom.values():
            (ROOT / "assets/img/relics" / was).unlink()
    write_bytes(
        path, (json.dumps(custom, indent=2, ensure_ascii=False) + "\n").encode("utf8")
    )


if __name__ == "__main__":
    if sys.argv[1] == "--picks":
        apply_picks(sys.argv[2])
    else:
        main(sys.argv[1])
        apply_picks(sys.argv[1])
