"""Deds' relic cutouts of Dec 22-23 (Discord #Relic Cutouts; the task: apply the new cutouts from that thread).

Six relics show a transparent 500x500 cutout from assets/img/relics instead of the square crop of their card art (the
recipe of the earlier rounds: longest side 486, centred). The old crop is gone and no patch notes page, in the source
or the built copy, links it. Bottomless Draw keeps its art: Deds' new picture for it waits for the user's pick.
"""

import json
from pathlib import Path

import campaign
import content
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RELIC_ART = ROOT / "assets/img/relics"
PATCH_NOTES = ("assets/data/patch-notes", "android/web/public/patch-notes")
CUTOUT_SIZE = (500, 500)
# The fit is 486 px; the alpha box may lose a few faint edge pixels.
FITTED_SIDE = range(470, 491)
MAX_BYTES = 600_000  # light enough for low-end phones

# relic key -> the card whose square crop the relic showed before
CUTS = {
    "grandmasters_scroll": 4041838,  # Ninja Grandmaster Sasuke
    "lucky_loot": 77876207,  # Secret Pass to the Treasures
    "shadow_of_anubis": 55256016,  # Judgment of Anubis
    "normal_barrier": 38275183,  # Spell Shield Type-8
    "seal_of_the_sun": 49010598,  # Divine Wrath
    "disturbed_sleep": 59237154,  # Shifting Shadows
}


def _custom_art():
    return json.loads(
        (ROOT / "assets/data/relic-custom-art.json").read_text(encoding="utf8")
    )


def test_each_relic_lists_its_cutout():
    custom = _custom_art()
    for key in CUTS:
        assert custom.get(key) == content.ARTIFACTS[key][0] + ".png", key


def test_cutouts_are_fitted_transparent_squares():
    for key in CUTS:
        path = RELIC_ART / (content.ARTIFACTS[key][0] + ".png")
        image = Image.open(path)
        assert image.size == CUTOUT_SIZE and image.mode == "RGBA", path.name
        alpha = image.getchannel("A")
        box = alpha.getbbox()
        assert box and max(box[2] - box[0], box[3] - box[1]) in FITTED_SIDE, path.name
        assert path.stat().st_size < MAX_BYTES, path.name


def test_old_crops_are_gone_and_unlinked():
    pages = [
        page.read_text(encoding="utf8")
        for folder in PATCH_NOTES
        for page in (ROOT / folder).rglob("*.html")
    ]
    for key, card_id in CUTS.items():
        assert campaign.BY_NAME[content.ART_INFO[key]["art"]]["id"] == card_id, key
        assert not (RELIC_ART / f"{card_id}.jpg").exists(), key
        assert not any(f"relics/{card_id}.jpg" in page for page in pages), key


def test_bottomless_draw_keeps_its_art():
    assert _custom_art()["inkwell"] == "Bottomless Draw.png"
