"""Dec 23 backlog (Discord Dec 22, Dingosig; dev: "if an opponent is revealed you can check their deck list").

View deck (peek-deck) works for every revealed opponent, not only with Deck Spyglass; an unrevealed one stays hidden.
"""

import json

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import deck_view
import mobile_backend
import pytest


def routes_run():
    run = g.new_run(0)
    run.update(stage="routes", round=1, routes=[1, 2, 3], revealed_opponents=[2])
    run["artifacts"] = [a for a in run["artifacts"] if a != "deck_spyglass"]
    return run


def test_revealed_opponent_deck_is_viewable(save_dir):
    run = routes_run()
    assert deck_view.revealed(run, 2) and not deck_view.revealed(run, 3)
    mobile_backend.run = run
    out = json.loads(mobile_backend.dispatch(json.dumps({"action": "peek-deck", "value": 2})))
    result = out.get("result", out)
    assert isinstance(result, list) and len(result) >= 20


def test_unrevealed_opponent_stays_hidden(save_dir):
    mobile_backend.run = routes_run()
    with pytest.raises(ValueError):
        mobile_backend.dispatch(json.dumps({"action": "peek-deck", "value": 3}))
