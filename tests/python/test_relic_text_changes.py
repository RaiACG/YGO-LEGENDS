"""Dec 23 backlog (GNiko on Discord, Dec 22): tools/relic_text_changes.py lists relic and curse text changes per
release, and never lists fused relics."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
import relic_text_changes as r  # noqa: E402


def content(artifacts, curses=None, fused=()):
    return {"artifacts": artifacts, "curses": curses or {}, "fusedRelics": list(fused), "retiredArtifacts": []}


def test_changes_added_removed_and_fused_left_out():
    old = r.texts(content({"a": ["Alpha", 10, "Gain 100 LP."], "b": ["Beta", 5, "Draw 1."]}, {"c": ["Curse", "Lose 1."]}))
    new = r.texts(
        content(
            {"a": ["Alpha", 10, "Gain 200 LP."], "n": ["New One", 3, "Fresh."], "f": ["Fused", 0, "Secret mix."]},
            {"c": ["Curse", "Lose 1."]},
            fused=["f"],
        )
    )
    text = r.changelog(old, new, "(1 → 2)")
    assert "- **Alpha** (`a`)" in text and "Old: Gain 100 LP." in text and "New: Gain 200 LP." in text
    assert "New: **New One** (`n`): Fresh." in text
    assert "Removed: **Beta** (`b`)" in text
    assert "Fused" not in text and "Curses" not in text


def test_no_change_and_snapshot_shape():
    same = r.texts(content({"a": ["Alpha", 1, "x"]}))
    assert "No relic or curse text changed." in r.changelog(same, same)
    assert same == {"relics": {"a": ["Alpha", "x"]}, "curses": {}}


def test_baseline_snapshot_is_kept():
    base = r.SNAPSHOTS / "0.2.66.json"
    data = r.load(base)
    assert len(data["relics"]) > 200 and data["curses"]
