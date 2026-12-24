"""Where the game's source assets are, and the path each is served at.

    assets/img/cards/4031928.jpg    ->  assets/cards/4031928.jpg
    assets/audio/sfx/summon.mp3     ->  assets/sfx/summon.mp3
    assets/fonts/Spectral-Medium.ttf -> assets/fonts/Spectral-Medium.ttf
    assets/data/packs.json          ->  data/packs.json, inside campaign-files.json (build_android.sync)

The served paths are a promise: mods replace pictures and sounds by them, and saves, replays and the online servers name
them. Sort the source folders as you like; served() must keep giving the same paths.
"""

from collections.abc import Iterator
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
DATA = ASSETS / "data"
# Folders that only sort the sources: their name is not part of the served path.
SORTED = ("img", "audio")
# Folders served under another name: English pictures of Japanese cards (english_cards.py) are card pictures.
SERVED_AS = {"cards-english": "cards"}


def served(source: Path) -> PurePosixPath:
    """The path under assets/ a source file is served at."""
    relative = source.relative_to(ASSETS)
    parts = relative.parts[1:] if relative.parts[0] in SORTED else relative.parts
    return PurePosixPath(SERVED_AS.get(parts[0], parts[0]), *parts[1:])


def sources() -> Iterator[tuple[Path, PurePosixPath]]:
    """(source file, its path under the served assets/) of every picture, sound and font."""
    seen: dict[PurePosixPath, Path] = {}
    for source in sorted(ASSETS.rglob("*")):
        if not source.is_file() or DATA in source.parents:
            continue
        path = served(source)
        if path in seen:
            raise RuntimeError(
                f"{source} and {seen[path]} would both be served at assets/{path}"
            )
        seen[path] = source
        yield source, path
