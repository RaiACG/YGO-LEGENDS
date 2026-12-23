"""Review Dec 23b (rules2): Germ Infection's dev note (flag ddde71cf, user: "add a dev note").

The English "each of its Standby Phases" is unclear; the game follows the Japanese text (自分スタンバイフェイズ), the
Standby Phases of Germ Infection's controller. The note is in data/card-dev-notes.json in English and all 12 languages,
and the card text the game shows carries it.
"""

import json
from pathlib import Path

import game_path

ROOT = Path(__file__).resolve().parents[2]
GERM = "24668830"
LANGS = ("en", "de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id")


def test_germ_infection_dev_note_in_every_language():
    notes = json.loads(
        (game_path.DATA / "card-dev-notes.json").read_text(encoding="utf-8-sig")
    )["cards"]
    row = notes[GERM]
    assert row["name"] == "Germ Infection"
    for lang in LANGS:
        assert row.get(lang), lang
    assert "controller" in row["en"] and "Standby Phase" in row["en"]


def test_germ_infection_is_a_game_card_with_translations():
    # campaign_expansion.install and tools/i18n/build_bundles.py append a note only to cards they know
    era = json.loads((game_path.DATA / "era-cards.json").read_text(encoding="utf8"))
    assert any(c["id"] == int(GERM) for c in era)
    for lang in LANGS[1:]:
        cards = json.loads(
            (game_path.DATA / f"i18n/cards/{lang}.json").read_text(encoding="utf8")
        )
        if lang in ("de", "es", "fr", "it", "pt", "ja", "ko", "zh"):
            assert GERM in cards, lang
