"""The paths mods, saves and the online servers use must not follow the source folders (tools/asset_paths.py)."""

from asset_paths import ASSETS, served, sources


def test_sorting_folders_are_not_served():
    assert served(ASSETS / "img/cards/4031928.jpg").as_posix() == "cards/4031928.jpg"
    assert served(ASSETS / "audio/sfx/summon.mp3").as_posix() == "sfx/summon.mp3"
    assert served(ASSETS / "fonts/a.ttf").as_posix() == "fonts/a.ttf"


def test_folders_mods_replace_are_served_where_they_always_were():
    top = {path.parts[0] for _, path in sources()}
    assert {"cards", "packs", "sfx", "music", "fonts"} <= top
    assert not {"img", "audio", "data"} & top
