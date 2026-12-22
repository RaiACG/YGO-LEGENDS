"""Cards and packs are permanently available; only characters have unlock rules.

The compatibility helpers remain shared by drafting, shops and old saves.
"""

from game_types import Card, Profile, Run

PACK_RULES = {}
CARD_RULES = {}


def available(kind: str, key: str, p=None):
    # Packs (and other things) a mod locks behind an achievement (mod_unlocks.py).
    import mod_unlocks

    return mod_unlocks.available(kind, key, p) if mod_unlocks.LOCKS else True


def card_allowed(card: Card, p=None) -> bool:
    return True


def won_as(metric, won):
    # "won_as:<id>", or "won_as:<key>" for a mod's duelist (MODDING.md; Sairox's Mod Studio GX duelists, user Dec 21). An
    # unknown key counts as not won instead of stopping the run's result.
    ref = str(metric).split(":", 1)[1] if ":" in str(metric) else ""
    if ref.lstrip("-").isdigit():
        cid = int(ref)
    else:
        import mod_hooks

        cid = mod_hooks.CHARACTER_KEYS.get(ref)
    return int(cid is not None and cid in (won or []))


def entries():
    return iter(())


def award(profile: Profile, run: Run, opponent=None) -> None:
    # Old collection unlock receipts are obsolete, not new achievement rewards.
    run["content_unlocks_earned"] = []
