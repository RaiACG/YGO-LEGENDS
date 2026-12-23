"""What a release leaves out is worked out from what the client mentions, so the packager must read every client module."""

from pathlib import Path

import package_assets

WEB = Path(__file__).resolve().parents[2] / "android/web"


def test_modules_in_every_feature_folder_are_read():
    read = set(package_assets.client_code(WEB))
    assert WEB / "mobile.js" in read
    assert set((WEB / "src").rglob("*.js")) <= read


def test_textures_named_only_by_modules_are_packaged(tmp_path):
    for name in ("used.png", "unused.png", "NOTICE.txt"):
        (tmp_path / "public/textures").mkdir(parents=True, exist_ok=True)
        (tmp_path / "public/textures" / name).write_bytes(b"")
    (tmp_path / "src/duel").mkdir(parents=True)
    (tmp_path / "src/duel/field.js").write_text(
        'image("textures/used.png")', encoding="utf8"
    )
    assert package_assets.unused_textures(tmp_path) == {"textures/unused.png"}
