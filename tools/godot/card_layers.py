"""What lies behind the monster of a living card: the artwork's background, continued where the monster hides it.

Every monster of android/godot/art/figures can have one. The game shows a royal card's monster before it, so that both
can move on their own (android/godot/shaders/finish.gdshaderinc); card_pictures.gd does the same for own artworks.

    python tools/godot/card_layers.py CARD_ID...
Writes <card id>.webp in android/godot/art/behind: the continued background, its alpha the place it is needed.
"""

import subprocess
import sys
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
FIGURES = ROOT / "android/godot/art/figures"
BEHIND = ROOT / "android/godot/art/behind"
SCAN = "https://images.ygoprodeck.com/images/cards/{}.jpg"
# The window every figure was cut from, as shares of the scan (CUT_WINDOW in finish.gd).
WINDOW = (0.1218, 0.1899, 0.7565, 0.5139)
SIZE = 256
# The background right beside the monster still has its colours.
GROWN = 9
# Half seen parts of a figure belong to it or do not, or they would show twice (firm() in finish.gdshaderinc).
FIRM = (0.3, 0.6)
# How much more a seen pixel counts than an unseen one: the nearest colours win.
NEAREST = 4
QUALITY = 88


def artwork(card_id):
    """The card's artwork, SIZE pixels square."""
    answer = subprocess.run(
        ["curl", "-sf", SCAN.format(card_id)], capture_output=True, check=True
    )
    scan = Image.open(BytesIO(answer.stdout)).convert("RGB")
    left, top, width, height = WINDOW
    box = (left, top, left + width, top + height)
    pixels = [round(share * scan.size[i % 2]) for i, share in enumerate(box)]
    return scan.crop(pixels).resize((SIZE, SIZE), Image.LANCZOS)


def firm(shape):
    """The shape without its half seen parts."""
    low, high = (255 * share for share in FIRM)
    return shape.point(
        [round(255 * min(max((v - low) / (high - low), 0), 1)) for v in range(256)]
    )


def resized(values, size):
    """An array of colours and weights in another size."""
    parts = [Image.fromarray(values[..., i]) for i in range(values.shape[2])]
    return np.dstack([part.resize((size, size), Image.BILINEAR) for part in parts])


def continued(picture, hole):
    """The picture with its hole filled from around it: coarse far inside, finer near the edge."""
    seen = 1 - np.asarray(hole, np.float32)[..., None] / 255
    level = np.dstack([np.asarray(picture, np.float32) * seen, seen])
    levels = [level]
    while level.shape[0] > 1:
        level = resized(level, level.shape[0] // 2)
        weight = level[..., 3:]
        level = level * (np.minimum(weight * NEAREST, 1) / np.maximum(weight, 1e-4))
        levels.append(level)
    filled = levels[-1][..., :3] / np.maximum(levels[-1][..., 3:], 1e-4)
    for level in reversed(levels[:-1]):
        filled = level[..., :3] + resized(filled, level.shape[0]) * (1 - level[..., 3:])
    return Image.fromarray(filled.clip(0, 255).astype(np.uint8))


def main():
    """Makes the background of every card asked for."""
    BEHIND.mkdir(exist_ok=True)
    for card_id in sys.argv[1:]:
        figure = Image.open(FIGURES / f"{card_id}.webp").convert("RGBA")
        shape = figure.getchannel("A").resize((SIZE, SIZE), Image.LANCZOS)
        grown = firm(shape).filter(ImageFilter.MaxFilter(GROWN))
        behind = continued(artwork(card_id), grown)
        behind.putalpha(grown.filter(ImageFilter.GaussianBlur(1.5)))
        behind.save(BEHIND / f"{card_id}.webp", quality=QUALITY, exact=True)
        print(card_id)


if __name__ == "__main__":
    main()
