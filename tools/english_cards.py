"""English names, texts and pictures for the added cards that were only printed in Japan.

BabelCDB translates new sets before their English release, so some names differ from the printed ones; and the picture
server only has Japanese scans of some cards. This asks YGOPRODeck for the official English names and texts, and turns
each Japanese scan into an English card: the scan stays (illustration, stars, arrows, ATK/DEF), while its name bar and
text box are replaced by clean ones and written in English. A clean bar or box is what many English cards of the same
frame have in common once their letters are taken away.

Run it after moving the BabelCDB submodule, then build the web app (tools/all_cards.py reads the result):
    python tools/english_cards.py CACHE_FOLDER   (downloads go there; about 200 MB)
Writes assets/data/english-cards.json and a picture <id>.jpg in all_cards.ENGLISH_PICTURES.
"""

import json
import re
import sqlite3
import subprocess
import sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import all_cards
import card_databases
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
TEXTS = all_cards.ENGLISH
# The iOS app shows these cards' own pictures instead of downloading the scan.
KEPT_ON_IOS = ROOT / "tools/ios/keep-pictures.json"
PICTURES = all_cards.ENGLISH_PICTURES
CARD_LIST = "https://db.ygoprodeck.com/api/v7/cardinfo.php?misc=yes"
PICTURE = "https://images.ygoprodeck.com/images/cards/%d.jpg"
DOWNLOADS = 12

# The size of every English picture on the server; anything else is a scan of a Japanese card.
ENGLISH_SIZE = (813, 1185)
QUALITY = 84
# What the server sends for a card without a picture: the card back. The game draws those itself.
CARD_BACKS = (19438484,)
# Cards long out in English whose scan on the server became a Japanese one.
REPLACED_SCANS = (95658967,)
# Entries of the list that are wrong: two cards mixed up, and Greek letters spelled out.
KEEP_NAMES = (48739627, 74733322, 86170989, 98535702)
# Entries whose names have a Japanese dot that the game's fonts lack (Trap Reactor Y FI and the cards that name it).
KEEP_NAMES += (15175429, 16898077, 41234315, 52286175, 89493368)
# Announced cards the list has under their passcode only: {BabelCDB's number: passcode}.
PASSCODES = {101403041: 94078362, 101403048: 59128241}
# Archetype names the databases and the list spell differently.
WORDS = {
    "Happiña": "Happy Pinya",
    "Piña": "Pinya",
    "LP减半": "Halve your opponent's LP",
}

OCG, TCG = 1, 2
SPELL, TRAP, RITUAL = 0x2, 0x4, 0x80
FUSION, SYNCHRO, XYZ, PENDULUM, LINK = 0x40, 0x2000, 0x800000, 0x1000000, 0x4000000
NORMAL, EFFECT = 0x10, 0x20
FRAMES = {
    SPELL: "spell",
    TRAP: "trap",
    RITUAL: "ritual",
    FUSION: "fusion",
    SYNCHRO: "synchro",
    XYZ: "xyz",
    LINK: "link",
}
# The words of the line above a monster's text, in printing order.
TYPE_WORDS = {
    RITUAL: "Ritual",
    FUSION: "Fusion",
    SYNCHRO: "Synchro",
    XYZ: "Xyz",
    PENDULUM: "Pendulum",
    LINK: "Link",
    0x400000: "Toon",
    0x200: "Spirit",
    0x400: "Union",
    0x800: "Gemini",
    0x200000: "Flip",
    0x1000: "Tuner",
    NORMAL: "Normal",
    EFFECT: "Effect",
}
LIGHT_NAMES = ("spell", "trap", "xyz", "link")

# Regions of a picture in pixels (left, top, right, bottom).
NAME_BAR = (44, 48, 678, 128)
NAME = (62, 54, 672, 124)
PROPERTY = (330, 140, 764, 188)
SPELL_BOX = (50, 892, 764, 1108)
MONSTER_BOX = (50, 892, 764, 1072)
PENDULUM_BOX = (128, 752, 686, 872)
# Room between a box's side and its text.
INSET = 8
# In a monster's box: the type line, then the text.
TYPE_LINE_HEIGHT = 27
TEXT_MARGIN = 2
# Rows of a monster's box that no English card writes the same thing in, unlike the bracket of its type line.
EMPTY_ROWS = 60
NAME_SIZE, TYPE_SIZE, TEXT_SIZE, SMALLEST_TEXT = 62, 27, 25, 11
LINE_HEIGHT = 0.98
NARROWEST_TEXT = 0.8
# How many English cards a clean frame is made from, and which of their pixels, dark to light, are free of letters.
FRAME_CARDS = 60
TWIN_CARDS = 9
BEHIND_LIGHT_LETTERS = (0.08, 0.22)
BEHIND_DARK_LETTERS = (0.88, 0.97)

FONTS = ROOT / "assets/fonts"
NAME_FONT = FONTS / "SpectralSC-SemiBold.ttf"
TEXT_FONT = FONTS / "Spectral-Medium.ttf"
# Has the signs the other two lack.
SIGN_FONT = FONTS / "DotGothic16-Regular.ttf"
SIGNS = "★☆Ωβ◎"
SIGN_SCALE = 0.8
# How far a clean name bar may be tinted to match the scan's, and the pixels of a scanned bar without letters.
TINT_LIMITS = (0.8, 1.35)
SCAN_LIGHT_LETTERS, SCAN_DARK_LETTERS = 30, 70


def download(url, target):
    """Fetches a file once; returns it, or None when the server has none."""
    if not target.is_file():
        target.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["curl", "-sfL", "-o", target, url], check=False)
    return target if target.is_file() else None


def picture(cache, code):
    return download(PICTURE % code, cache / "cards" / f"{code}.jpg")


def is_english(path):
    with Image.open(path) as image:
        return image.size == ENGLISH_SIZE


def recent_cards():
    """Codes of the cards printed in only one of the regions, or in a set too new for cards.cdb."""
    codes = set()
    for name in ("cards.cdb", *card_databases.new_sets()):
        with sqlite3.connect(card_databases.UPSTREAM / name) as db:
            for code, region in db.execute("SELECT id, ot FROM datas"):
                if name != "cards.cdb" or region in (OCG, TCG):
                    codes.add(code)
    return codes


def official_texts(cards, listed):
    """{code: {name, desc}} where the list's English differs. Pendulum texts are laid out differently there."""
    recent = recent_cards()
    texts = {}
    for card in cards:
        entry = listed.get(card["id"])
        if not entry or card["id"] in KEEP_NAMES:
            continue
        change = {}
        if entry["name"] != card["name"]:
            change["name"] = entry["name"]
        pendulum = card["data"]["type"] & PENDULUM
        if card["id"] in recent and not pendulum and entry["desc"] != card["desc"]:
            change["desc"] = entry["desc"]
        if change:
            texts[str(card["id"])] = change
    return texts


def frame_of(card):
    kind = card["data"]["type"]
    frame = next((name for bit, name in FRAMES.items() if kind & bit), None)
    frame = frame or ("effect" if kind & EFFECT else "normal")
    return frame + "_pendulum" if kind & PENDULUM else frame


def clean_frame(cache, frame, listed):
    """The frame with empty name bar and text boxes, from English cards that have it."""
    codes = [c["id"] for c in listed.values() if c["frameType"] == frame]
    codes = sorted(set(codes))
    step = max(len(codes) // FRAME_CARDS, 1)
    with ThreadPoolExecutor(DOWNLOADS) as pool:
        files = pool.map(lambda code: picture(cache, code), codes[::step])
    stack = np.stack(
        [
            np.asarray(Image.open(file).convert("RGB"))
            for file in files
            if file and is_english(file)
        ]
    )
    result = Image.new("RGB", ENGLISH_SIZE)
    name_share = BEHIND_LIGHT_LETTERS if frame in LIGHT_NAMES else BEHIND_DARK_LETTERS
    regions = [(NAME_BAR, name_share), (SPELL_BOX, BEHIND_DARK_LETTERS)]
    if "pendulum" in frame:
        regions.append((PENDULUM_BOX, BEHIND_DARK_LETTERS))
    for region, (darkest, lightest) in regions:
        left, top, right, bottom = region
        part = stack[:, top:bottom, left:right]
        order = np.argsort(part.sum(axis=3), axis=0)
        chosen = order[int(len(part) * darkest) : int(len(part) * lightest) + 1]
        pixels = np.take_along_axis(part, chosen[..., None], axis=0).mean(axis=0)
        result.paste(Image.fromarray(pixels.astype("uint8")), (left, top))
    if frame not in ("spell", "trap"):
        left, top, right, _ = MONSTER_BOX
        rows = (left, top + EMPTY_ROWS, right, top + EMPTY_ROWS + TYPE_LINE_HEIGHT)
        result.paste(result.crop(rows), (left, top))
    return result


def tinted(patch, scan, frame):
    """A clean name bar in the shade of the scan's: Japanese frames are printed a little differently."""
    clear = SCAN_LIGHT_LETTERS if frame in LIGHT_NAMES else SCAN_DARK_LETTERS
    pixels = np.asarray(patch).astype(float)
    wanted = np.percentile(np.asarray(scan), clear, axis=(0, 1))
    tint = np.clip(wanted / pixels.mean(axis=(0, 1)), *TINT_LIMITS)
    return Image.fromarray((pixels * tint).clip(0, 255).astype("uint8"))


def draw_line(draw, position, text, fill, font):
    """Writes text from its baseline, taking signs the font lacks from SIGN_FONT; returns where it ends."""
    x, baseline = position
    signs = ImageFont.truetype(SIGN_FONT, font.size * SIGN_SCALE)
    for part in re.split(f"([{SIGNS}])", text):
        used = signs if part and part in SIGNS else font
        draw.text((x, baseline), part, fill, used, anchor="ls")
        x += used.getlength(part)
    return x


def wrapped(text, font, width):
    lines = []
    for paragraph in text.replace("\r", "").split("\n"):
        line = ""
        for word in paragraph.split():
            longer = f"{line} {word}".strip()
            if line and font.getlength(longer) > width:
                lines.append(line)
                line = word
            else:
                line = longer
        if line:
            lines.append(line)
    return lines


def write_text(image, region, text):
    """Fills a box with text as large as fits. Long texts get narrower letters first, as on real cards."""
    left, top, right, bottom = region
    left, right = left + INSET, right - INSET
    for size in range(TEXT_SIZE, SMALLEST_TEXT - 1, -1):
        font = ImageFont.truetype(TEXT_FONT, size)
        for narrowing in (1, NARROWEST_TEXT):
            width = round((right - left) / narrowing)
            lines = wrapped(text, font, width)
            fits = len(lines) * size * LINE_HEIGHT <= bottom - top
            if fits:
                break
        if fits:
            break
    mask = Image.new("L", (width, bottom - top))
    draw = ImageDraw.Draw(mask)
    for index, line in enumerate(lines):
        draw_line(draw, (0, size * (0.86 + index * LINE_HEIGHT)), line, 255, font)
    if width > right - left:
        mask = mask.resize((right - left, mask.height), Image.Resampling.LANCZOS)
    image.paste("black", (left, top), mask)


def write_line(image, region, text, size, color):
    """One line, pressed together when it is too wide, like the names on real cards."""
    left, top, right, bottom = region
    font = ImageFont.truetype(NAME_FONT, size)
    ruler = ImageDraw.Draw(Image.new("L", (1, 1)))
    width = round(draw_line(ruler, (0, 0), text, 0, font)) + 2
    mask = Image.new("L", (width, bottom - top))
    middle = (bottom - top) * 0.5 + size * 0.24
    draw_line(ImageDraw.Draw(mask), (0, middle), text, 255, font)
    if width > right - left:
        mask = mask.resize((right - left, mask.height), Image.Resampling.LANCZOS)
    image.paste(color, (left, top), mask)


def type_line(card):
    kind = card["data"]["type"]
    words = [card["race"], *(word for bit, word in TYPE_WORDS.items() if kind & bit)]
    return f"[{'/'.join(words)}]"


def split_pendulum(desc):
    """A Pendulum card's two texts, without their headings."""
    scale_text, _, monster_text = desc.partition("[ Monster Effect ]")
    scale_text = scale_text.replace("[ Pendulum Effect ]", "").strip("-\r\n ")
    return scale_text, monster_text.strip()


def english_card(scan, card, frame, clean, english_twin):
    """The scan of a Japanese card with its writing replaced."""
    image = scan.convert("RGB").resize(ENGLISH_SIZE, Image.Resampling.LANCZOS)

    def put(source, region):
        image.paste(source.crop(region), region[:2])

    bar = tinted(clean.crop(NAME_BAR), image.crop(NAME_BAR), frame)
    image.paste(bar, NAME_BAR[:2])
    name_color = "white" if frame in LIGHT_NAMES else "black"
    write_line(image, NAME, card["name"], NAME_SIZE, name_color)
    text = card["desc"]
    if card["data"]["type"] & (SPELL | TRAP):
        put(english_twin, PROPERTY)
        put(clean, SPELL_BOX)
        write_text(image, SPELL_BOX, text)
        return image
    if card["data"]["type"] & PENDULUM:
        scale_text, text = split_pendulum(text)
        put(clean, PENDULUM_BOX)
        write_text(image, PENDULUM_BOX, scale_text)
    put(clean, MONSTER_BOX)
    left, top, right, bottom = MONSTER_BOX
    line_end = top + TYPE_LINE_HEIGHT
    write_line(
        image, (left + INSET, top, right, line_end), type_line(card), TYPE_SIZE, "black"
    )
    write_text(image, (left, line_end, right, bottom - TEXT_MARGIN), text)
    return image


def write_pictures(cache, cards, listed):
    """An English picture for every card whose own is Japanese; returns how many."""
    by_name = {entry["name"]: entry for entry in listed.values()}
    recent = recent_cards() | {*REPLACED_SCANS}
    cards = [c for c in cards if c["id"] in recent and c["id"] not in CARD_BACKS]
    with ThreadPoolExecutor(DOWNLOADS) as pool:
        files = list(pool.map(lambda card: picture(cache, card["id"]), cards))
    PICTURES.mkdir(exist_ok=True)
    clean, count = {}, 0
    for card, file in zip(cards, files, strict=True):
        if file and is_english(file):
            continue
        entry = listed.get(card["id"]) or by_name.get(card["name"])
        twins = [i["id"] for i in entry["card_images"]] if entry else []
        # A card announced under a temporary number may have its English picture under the final one.
        for twin in filter(None, [picture(cache, code) for code in twins]):
            file = twin if not file or is_english(twin) else file
        if not file:
            print("no picture:", card["id"], card["name"])
            continue
        with Image.open(file) as scan:
            if is_english(file):
                image = scan.convert("RGB")
            else:
                frame = frame_of(card)
                if frame not in clean:
                    clean[frame] = clean_frame(cache, frame, listed)
                twin = property_twin(cache, card, frame, listed)
                image = english_card(scan, card, frame, clean[frame], twin)
        image.save(PICTURES / f"{card['id']}.jpg", quality=QUALITY)
        count += 1
    return count


def property_twin(cache, card, frame, listed):
    """The average English Spell or Trap of the same kind (Continuous ...), for the line that says so."""
    if frame not in ("spell", "trap"):
        return None
    kinds = {
        0x10000: "Quick-Play",
        0x20000: "Continuous",
        0x40000: "Equip",
        0x80000: "Field",
        0x100000: "Counter",
        RITUAL: "Ritual",
    }
    kind = next((n for bit, n in kinds.items() if card["data"]["type"] & bit), "Normal")
    codes = [
        entry["id"]
        for entry in listed.values()
        if (entry["frameType"], entry["race"]) == (frame, kind)
        # Real, printed cards only.
        and entry.get("card_sets")
    ]
    files = [picture(cache, code) for code in codes[:TWIN_CARDS]]
    pictures = [Image.open(f).convert("RGB") for f in files if f and is_english(f)]
    return Image.fromarray(np.median(np.stack(pictures), axis=0).astype("uint8"))


def main():
    cache = Path(sys.argv[1])
    entries = json.loads(download(CARD_LIST, cache / "list.json").read_text("utf8"))
    listed = defaultdict(dict)
    for entry in entries["data"]:
        # BabelCDB keeps a new set's cards under the numbers they had before the passcodes were known.
        announced = [info.get("beta_id") for info in entry.get("misc_info", [])]
        for code in (*announced, *(image["id"] for image in entry["card_images"])):
            if code:
                listed[code] = entry
    cards = json.loads(all_cards.TARGET.read_text("utf8"))["cards"]
    listed |= {code: listed[passcode] for code, passcode in PASSCODES.items()}
    # The cards read above already have the texts found earlier, so those stay unless the list has changed them.
    known = json.loads(TEXTS.read_text("utf8"))["cards"]
    for code, change in official_texts(cards, listed).items():
        known[code] = known.get(code, {}) | change
    texts = dict(cards=known, words=WORDS)
    TEXTS.write_text(
        json.dumps(texts, ensure_ascii=False, indent=1) + "\n", encoding="utf8"
    )
    all_cards.translate(cards, texts)
    count = write_pictures(cache, cards, listed)
    kept = set(json.loads(KEPT_ON_IOS.read_text("utf8")))
    kept |= {int(path.stem) for path in PICTURES.glob("*.jpg")}
    KEPT_ON_IOS.write_text(json.dumps(sorted(kept), indent=2) + "\n", encoding="utf8")
    print(len(texts["cards"]), "texts,", count, "pictures")


if __name__ == "__main__":
    main()
