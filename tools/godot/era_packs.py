"""The booster packs after the campaign's own (2002 to 2005), for the eras a roguelike run travels through.

Every core booster the TCG released from June 2005 on, with its cards and their rarities, from YGOPRODeck. Only cards the
rules engine has are listed, so tools/build_android.py must have written content.json and all-cards.json before. Rush
Duel cards are in neither.

    python tools/godot/era_packs.py
Writes assets/data/era-packs.json; run it again when a new set is out. Its picture then goes to assets/img/packs/EN-<set code>.jpg,
600 px wide (from "<set code>-BoosterEN" on Yugipedia; the ones on YGOPRODeck are tiny).
"""

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "android/web/public"
TARGET = ROOT / "assets/data/era-packs.json"
CARD_LIST = "https://db.ygoprodeck.com/api/v7/cardinfo.php"
SET_LIST = "https://db.ygoprodeck.com/api/v7/cardsets.php"
PACK_PICTURE = "https://images.ygoprodeck.com/images/sets/{}.jpg"
# Each era's core boosters by set code, oldest first. Tins, reprint sets and Speed Duel products are left out.
ERAS = {
    "gx": "TLM CRV EEN SOI EOJ POTD CDIP STON FOTB TAEV GLAS PTDN LODT",
    "synchro": "TDGS CSOC CRMS RGBT ANPR SOVR ABPF TSHD DREV STBL STOR EXVC",
    "xyz": "GENF PHSW ORCS GAOV REDU ABYR CBLZ LTGY JOTL SHSP LVAL PRIO",
    "pendulum": "DUEA NECH SECE CROS CORE DOCS BOSH SHVI TDIL INOV RATE MACR",
    "link": "COTD CIBR EXFO FLOD CYHO SOFU SAST DANE RIRA CHIM IGAS ETCO",
    "modern": "ROTD PHRA BLVO LIOV DAMA BODE BACH DIFO POTE DABL PHHY CYAC DUNE AGOV PHNI LEDE INFO ROTA SUDA ALIN "
    "DOOD BPRO BLZD CORI",
}
PACK_SIZE = 9
COMMON = ("Common", "Short Print", "Super Short Print")


def fetch(url):
    """A JSON answer of YGOPRODeck."""
    answer = subprocess.run(["curl", "-sfL", url], capture_output=True, check=True)
    return json.loads(answer.stdout)


def playable():
    """The ids of every card the rules engine has."""
    cards = []
    for name in ("content.json", "all-cards.json"):
        cards += json.loads((PUBLIC / name).read_text("utf8"))["cards"]
    return {card["id"] for card in cards}


def rarities_by_set(cards, known):
    """{set name: {card id: its rarities there}}"""
    found = {}
    for card in cards:
        if card["id"] not in known:
            continue
        for printing in card.get("card_sets", []):
            in_set = found.setdefault(printing["set_name"], {})
            in_set.setdefault(card["id"], set()).add(printing["set_rarity"])
    return found


def booster(info, era, cards):
    """One set in the form of data/packs.json."""
    common = sorted(i for i, found in cards.items() if found & set(COMMON))
    return {
        "id": f"EN-{info['set_code']}",
        "name": info["set_name"],
        "region": "EN",
        "code": info["set_code"],
        "date": info["tcg_date"],
        "era": era,
        "image": PACK_PICTURE.format(info["set_code"]),
        "size": PACK_SIZE,
        "common": common,
        "rare": sorted(set(cards) - set(common)),
        "rarities": {str(i): sorted(cards[i]) for i in sorted(cards)},
    }


def main():
    """Writes every era's packs, oldest first."""
    # Special Editions share the booster's code but only hold a few cards.
    by_size = sorted(fetch(SET_LIST), key=lambda info: info["num_of_cards"])
    sets = {info["set_code"]: info for info in by_size}
    printed = rarities_by_set(fetch(CARD_LIST)["data"], playable())
    packs = [
        booster(sets[code], era, printed[sets[code]["set_name"]])
        for era, codes in ERAS.items()
        for code in codes.split()
    ]
    TARGET.write_text(json.dumps(packs, separators=(",", ":")) + "\n", "utf8")
    for era in ERAS:
        mine = [pack for pack in packs if pack["era"] == era]
        cards = {i for pack in mine for i in pack["common"] + pack["rare"]}
        print(era, len(mine), "packs,", len(cards), "cards")


if __name__ == "__main__":
    main()
