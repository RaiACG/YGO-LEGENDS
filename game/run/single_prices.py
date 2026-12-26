"""Shop single prices by tier (user, Dec 23): a card's tier comes from assets/data/card-price-tiers.json (written by
tools/card_price_tiers.py; a card not listed is tier 2), and a single costs a random price inside its tier's range when
the shop stocks it: tier 1 8-12 (stinkers), tier 2 10-15, tier 3 13-20, tier 4 20-30 (very strong cards only).
"""

import json

import game_path
from game_types import Rng

_DATA = None


def _data():
    global _DATA
    if _DATA is None:
        try:
            _DATA = json.loads(
                (game_path.DATA / "card-price-tiers.json").read_text(encoding="utf8")
            )
        except (OSError, ValueError):
            _DATA = {"ranges": {"2": [10, 15]}, "tiers": {}}
    return _DATA


def tier(card_id) -> int:
    return int(_data()["tiers"].get(str(card_id), 2))


def price_range(card_id) -> tuple[int, int]:
    ranges = _data()["ranges"]
    lo, hi = ranges.get(str(tier(card_id))) or ranges.get("2") or [10, 15]
    return int(lo), int(hi)


def single_price(card_id, rng: Rng) -> int:
    lo, hi = price_range(card_id)
    return rng.randint(lo, hi)
