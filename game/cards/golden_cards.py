"""Permanent Golden Card Sleeve choices shared by solo and tag campaigns."""

from game_types import Card, Run


def choices(run: Run):
    cards = run.setdefault("golden_cards", [])
    if not cards and run.get("golden_card"):
        cards.append(run.pop("golden_card"))
    return cards


def pending(run: Run):
    # Discord, review Dec 21 (BlueWhiteBrosVT): Tag teams share their relics, so a teammate's Golden Card Sleeve asked a player
    # whose deck was already all golden; the window had no card to choose, could not be closed and came back after a restart.
    # A choice waits only while the deck has a card without a sleeve (the shop already refuses a sleeve with none left).
    pool = run.get("pool", [])
    free = set(pool[i] for i in run.get("selected", []) if 0 <= i < len(pool)) - set(
        choices(run)
    )
    return max(
        0,
        min(
            run.get("artifacts", []).count("golden_sleeve") - len(choices(run)),
            len(free),
        ),
    )


def choose(run: Run, card: int | str):
    card = int(card)
    if run.get("challenge_level") == -1 or not pending(run):
        raise ValueError("No Golden Card Sleeve is waiting for a choice.")
    if card not in [run["pool"][i] for i in run.get("selected", [])]:
        raise ValueError("Choose a card from your current deck.")
    if card in choices(run):
        raise ValueError("This card already has a permanent Golden Card Sleeve.")
    choices(run).append(card)
