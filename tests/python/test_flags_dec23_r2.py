"""Flags of Dec 23 (r2): Relic Seal is applied once per Duel, not again by the script's AI block."""

import json

import approved_relics as ar
import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run)
import passives


def test_relic_seal_ai_block_matches_the_relics_the_script_runs():
    # flag e6e28a56: script() sealed half, then ai_modifiers sealed half of that again, so the client's forecasts
    # (statRelics/activeRelics) left out relics the core still applied.
    run = g.new_run(0)
    run["artifacts"] = ["bone", "insect_swarm", "attribute_dark", "tide", "blade", "sword", "normal", "dark"]
    run["curses"] = ["relic_seal"]
    run["started_at"] = 12345
    kept = ar.duel_run(run)["artifacts"]
    assert len(kept) == 4
    assert ar.duel_run(ar.duel_run(run))["artifacts"] == kept
    line = next(l for l in passives.script(run).split("\n") if l.startswith("-- SHADOW_RUN_AI "))
    ai = json.loads(line[len("-- SHADOW_RUN_AI "):])
    assert ai["activeRelics"][0] == kept
    assert [r["key"] for r in ai["statRelics"][0]] == kept
    assert "relics_sealed" not in run  # the saved run is untouched


def test_standby_once_checks_its_condition_again_when_it_resolves():
    # flag 340dcb6a: Overwhelming Power took the only Blue-Eyes in the Deck in the same Standby Phase, then My Pride and
    # Soul's operation summoned nil (a script error). The operation must test the condition again and wait if it fails.
    import approved_relic_effects as a

    lua = a.standby_once("COND()", "OP()")
    op = lua.split("e:SetOperation(", 1)[1]
    assert op.index("COND()") < op.index("done=true") < op.index("OP()")
    assert "if done or not (COND()) then return end" in a.my_pride_and_soul().replace(
        "Duel.GetLocationCount(0,LOCATION_MZONE)>0 and Duel.IsExistingMatchingCard(eyes,0,LOCATION_DECK,0,1,nil,e,tp)", "COND()"
    )
