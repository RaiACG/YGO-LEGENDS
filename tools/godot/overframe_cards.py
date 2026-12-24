"""Pictures of the Over-Frame cards (artwork that breaks out of its frame) for the Godot duel screen.

YGOPRODeck, where the duel screen gets its other cards, only has the framed prints. Yugipedia lists the cards and has
photos of the printed ones; this keeps the English prints, not the pictures of video games or the "SAMPLE" previews.

    python tools/godot/overframe_cards.py
Writes <card id>.jpg in android/godot/art/overframe; run it again when a new set is out.
"""

import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.parse import urlencode

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PICTURES = ROOT / "android/godot/art/overframe"
CARD_LIST = "https://db.ygoprodeck.com/api/v7/cardinfo.php"
WIKI = "https://yugipedia.com/api.php?"
LIST_PAGE = "Extended_art"
# File names: CardName-SET-LANGUAGE-RARITY-EDITION-EA.png. Only printed cards have an edition.
ENGLISH_PRINT = re.compile(r"-(EN|NA|EU)-.+-(1E|UE|LE)-EA\.\w+$")
AGENT = "Mozilla/5.0 (compatible; card-game-tool)"
# Few at a time, to go easy on the wiki.
DOWNLOADS = 3
QUALITY = 90


def fetch(url):
    command = ["curl", "-sfL", "--retry", "3", "-A", AGENT, url]
    return subprocess.run(command, capture_output=True, check=True).stdout


def ask_wiki(**query):
    return json.loads(fetch(WIKI + urlencode({"format": "json", **query})))


def listed_cards():
    page = ask_wiki(action="parse", page=LIST_PAGE, prop="wikitext", redirects=1)
    text = page["parse"]["wikitext"]["*"]
    names = re.findall(r'^\* "\[\[([^\]|]+)', text, re.M)
    return sorted({name.removesuffix(" (card)") for name in names})


def english_print(name):
    """The address of the largest picture of the card's English print, or None."""
    prefix = re.sub(r"[^A-Za-z0-9]", "", name)
    found = ask_wiki(
        action="query",
        list="allimages",
        aiprefix=f"{prefix}-",
        ailimit=200,
        aiprop="url|size",
    )["query"]["allimages"]
    prints = [image for image in found if ENGLISH_PRINT.search(image["name"])]
    return max(prints, key=lambda image: image["width"])["url"] if prints else None


def save_picture(card):
    name, code = card
    address = english_print(name)
    if address:
        picture = Image.open(BytesIO(fetch(address))).convert("RGB")
        picture.save(PICTURES / f"{code}.jpg", quality=QUALITY)
    return bool(address)


def main():
    codes = {card["name"]: card["id"] for card in json.loads(fetch(CARD_LIST))["data"]}
    names = listed_cards()
    PICTURES.mkdir(parents=True, exist_ok=True)
    cards = [(name, codes[name]) for name in names if name in codes]
    with ThreadPoolExecutor(DOWNLOADS) as pool:
        saved = dict(zip(cards, pool.map(save_picture, cards)))
    print(f"{sum(saved.values())} pictures of {len(names)} Over-Frame cards")
    print("Not in the card list:", [name for name in names if name not in codes])
    print(
        "No English print yet:", [name for (name, _), done in saved.items() if not done]
    )


if __name__ == "__main__":
    main()
