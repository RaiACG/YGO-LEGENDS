"""Gives cards back the Japanese artwork that was altered for other countries (halos, blood, guns, clothes).

The picture server's scans show the Japanese artwork of nearly every card. The rest are listed in
assets/data/original-artworks.json as {card id: [name, Japanese artwork, international artwork]}, both artworks files of
Yugipedia. The scan stays; only the places where the two artworks differ are taken from the Japanese one, so the rest keeps
its sharpness.

    python tools/original_artworks.py CACHE_FOLDER   (downloads go there; about 60 MB)
Writes a picture <id>.jpg in the Godot game's art/original, which it shows instead of the scan (card_art.gd).
"""

import hashlib
import json
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import all_cards
import cv2
import numpy as np

LIST = all_cards.ROOT / "assets/data/original-artworks.json"
PICTURES = all_cards.ROOT / "android/godot/art/original"
WIKI = "https://img.yugipedia.com/%s/%s/%s"
SCAN = "https://images.ygoprodeck.com/images/cards/%s.jpg"
CLIENT = {"User-Agent": "card-art-tool/1.0"}
DOWNLOADS = 4
QUALITY = 88

# Where the artwork lies on a scan of 813 x 1185 points: about here, and this wide.
CORNER = (96, 216)
WIDTHS = range(609, 634)
SEARCH = 12  # points around CORNER that are tried
RIM = 24  # of the artwork, left out when it is looked for: the card's frame covers some of it
FRAME = 16  # the frame's points inside the artwork, which stay
DIFFERENT = 12  # levels of brightness
GROWTH = 21  # points a different place is grown by, and how softly it ends
SOFTNESS = 5


def _wiki(name: str) -> str:
    digest = hashlib.md5(name.encode()).hexdigest()
    return WIKI % (digest[0], digest[:2], urllib.parse.quote(name))


def _picture(url: str, file: Path):
    if not file.exists():
        request = urllib.request.Request(url, headers=CLIENT)
        file.write_bytes(urllib.request.urlopen(request, timeout=60).read())
    return cv2.imread(str(file))


def _fitted(artwork, width: int):
    return cv2.resize(artwork, (width, width), interpolation=cv2.INTER_AREA)


def _place(scan, artwork):
    """(x, y, width) of the artwork on the scan."""
    left, top = (corner - SEARCH + RIM for corner in CORNER)
    best = (-1.0, 0, 0, 0)
    for width in WIDTHS:
        inner = _fitted(artwork, width)[RIM:-RIM, RIM:-RIM]
        reach = inner.shape[0] + 2 * SEARCH
        area = scan[top : top + reach, left : left + reach]
        _, likeness, _, at = cv2.minMaxLoc(
            cv2.matchTemplate(area, inner, cv2.TM_CCOEFF_NORMED)
        )
        if likeness > best[0]:
            best = (likeness, at[0] + left - RIM, at[1] + top - RIM, width)
    return best[1:]


def _changes(original, altered):
    """How much of each point to take from the original: 1 where the artworks differ, softly down to 0."""
    blurred = [
        cv2.GaussianBlur(art, (0, 0), 2).astype(int) for art in (original, altered)
    ]
    mask = (np.abs(blurred[0] - blurred[1]).mean(axis=2) > DIFFERENT).astype(np.uint8)
    mask = cv2.dilate(mask, np.ones((GROWTH, GROWTH), np.uint8)).astype(np.float32)
    mask[:FRAME] = mask[-FRAME:] = 0
    mask[:, :FRAME] = mask[:, -FRAME:] = 0
    return cv2.GaussianBlur(mask, (0, 0), SOFTNESS)[..., None]


def restore(card: str, files, cache: Path) -> None:
    """Writes the picture of one card."""
    _, original, altered = files
    original = _picture(_wiki(original), cache / f"{card}-original.png")
    altered = _picture(_wiki(altered), cache / f"{card}-altered.png")
    scan = _picture(SCAN % card, cache / f"{card}.jpg")
    x, y, width = _place(scan, altered)
    original, altered = _fitted(original, width), _fitted(altered, width)
    share = _changes(original, altered)
    area = scan[y : y + width, x : x + width]
    area[:] = np.rint(original * share + area * (1 - share)).astype(np.uint8)
    target = PICTURES / f"{card}.jpg"
    cv2.imwrite(str(target), scan, [cv2.IMWRITE_JPEG_QUALITY, QUALITY])


def main() -> None:
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    cards = json.loads(LIST.read_text(encoding="utf8"))
    with ThreadPoolExecutor(DOWNLOADS) as pool:
        list(pool.map(lambda card: restore(card, cards[card], cache), cards))
    print(len(cards), "cards")


if __name__ == "__main__":
    main()
