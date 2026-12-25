"""What the Godot duel screen must know about every card before the rules engine tells it: Master Duel's rarity of the
card and whether its artwork is the wide one of a Pendulum Monster.

    python tools/godot/card_facts.py
Writes android/godot/art/card-facts.json, and the Ultra Rares to assets/data/ultra-rares.json for the roguelike's packs and
shops (game/cards/card_rarity.py); run it again when new cards are added to the game.
"""

import json
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
FACTS = ROOT / "android/godot/art/card-facts.json"
ULTRA_RARES = ROOT / "assets/data/ultra-rares.json"
CARD_LIST = "https://db.ygoprodeck.com/api/v7/cardinfo.php?misc=yes"
AGENT = "Mozilla/5.0 (compatible; card-game-tool)"
RARITIES = {"Common": "N", "Rare": "R", "Super Rare": "SR", "Ultra Rare": "UR"}


def rarity(card):
    """Master Duel's rarity, or None for a card that is not in that game."""
    return RARITIES.get(card.get("misc_info", [{}])[0].get("md_rarity"))


def ids(card):
    """A card's number and those of its other artworks."""
    return {card["id"], *(image["id"] for image in card.get("card_images", []))}


def gather(cards):
    """{"rarity": {"UR": [ids] ...}, "wide": [ids]}"""
    by_rarity = {name: set() for name in RARITIES.values()}
    wide = set()
    for card in cards:
        if rarity(card):
            by_rarity[rarity(card)] |= ids(card)
        if "pendulum" in card["frameType"]:
            wide |= ids(card)
    return {
        "rarity": {name: sorted(found) for name, found in by_rarity.items()},
        "wide": sorted(wide),
    }


def main():
    """Asks the card database and writes the file."""
    with urlopen(Request(CARD_LIST, headers={"User-Agent": AGENT})) as answer:
        cards = json.load(answer)["data"]
    facts = gather(cards)
    FACTS.write_text(json.dumps(facts, separators=(",", ":")) + "\n")
    ultra_rares = {"cards": facts["rarity"]["UR"]}
    ULTRA_RARES.write_text(json.dumps(ultra_rares, separators=(",", ":")) + "\n")
    print({name: len(found) for name, found in facts["rarity"].items()})
    print("wide", len(facts["wide"]))


if __name__ == "__main__":
    main()
