"""The Extra Deck of a run's opponent (campaign_expansion.opponent_extra), the first duel's included."""

import campaign as g
import campaign_expansion  # noqa: F401  (adds the run rules to campaign)
import content
import deck_files

FUSION = 0x40


def test_the_first_duel_uses_its_decks_extra_deck(monkeypatch):
    fusion = next(i for i, card in g.BY_ID.items() if card["data"]["type"] & FUSION)
    run = g.new_run(0)
    monkeypatch.setattr(deck_files, "read", lambda name, _: {"extra": [fusion]})
    assert g.opponent_extra(run) == [fusion]


def test_later_duels_use_the_opponents_record():
    run = dict(g.new_run(0), round=2, opponent=1)
    record = content.opponent_record(content.deck_round(run), 1)
    assert g.opponent_extra(run) == record["extra"]
