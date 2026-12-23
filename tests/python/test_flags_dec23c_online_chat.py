"""Dec 23c: the Online chat switch (Settings > Gameplay) survives the next settings save."""

import json

import storage


def test_online_chat_off_survives_settings(tmp_path):
    old = storage.ROOT
    storage.ROOT = tmp_path
    try:
        (tmp_path / "settings.json").write_text(json.dumps({"onlineChat": False}))
        assert storage.settings()["onlineChat"] is False
        (tmp_path / "settings.json").write_text("{}")
        assert storage.settings()["onlineChat"] is True
    finally:
        storage.ROOT = old
