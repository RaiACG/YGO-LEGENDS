"""Fetches the lion of the Veiled Court (android/godot/art/court) from Poly Haven, CC0 1.0.

usage: court_assets.py

Needs Pillow and the network. Only its shape is used, with its relief and the shade in its hollows: the arena paints
them itself (painted.gdshader), so that no photographed surface enters the game.
"""

import io
import json
import urllib.request
from pathlib import Path

from PIL import Image

TARGET = Path(__file__).resolve().parents[2] / "android/godot/art/court"
FILES = "https://api.polyhaven.com/files/{}"
AGENT = {"User-Agent": "asset-fetch/1.0"}
QUALITY = 92
# id: (name here, resolution to fetch, largest side here)
MODELS = {"lion_head": ("lion", "2k", 2048)}
# The pictures that belong to the shape: relief, and shade in the red channel.
KEPT = {"_nor_gl": "_normal", "_arm": "_shade"}


def fetch(url):
    request = urllib.request.Request(url, headers=AGENT)
    return urllib.request.urlopen(request, timeout=90).read()


def save_picture(url, name, largest):
    picture = Image.open(io.BytesIO(fetch(url))).convert("RGB")
    picture.thumbnail((largest, largest), Image.LANCZOS)
    picture.save(TARGET / name, quality=QUALITY)


def save_model(ident, name, resolution, largest):
    """Saves a model's shape as glTF, without its materials, and the pictures that belong to the shape."""
    files = json.loads(fetch(FILES.format(ident)))["gltf"][resolution]["gltf"]
    scene = json.loads(fetch(files["url"]))
    parts = files["include"]
    for buffer in scene["buffers"]:
        data = fetch(parts[buffer["uri"]]["url"])
        buffer["uri"] = f"{name}.bin"
        (TARGET / buffer["uri"]).write_bytes(data)
    for source, part in parts.items():
        for ending, name_ending in KEPT.items():
            if ending in source:
                save_picture(part["url"], f"{name}{name_ending}.webp", largest)
    for unused in ("images", "textures", "materials", "samplers"):
        scene.pop(unused, None)
    for mesh in scene["meshes"]:
        for surface in mesh["primitives"]:
            surface.pop("material", None)
    (TARGET / f"{name}.gltf").write_text(json.dumps(scene, indent=1) + "\n")


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    for ident, (name, resolution, largest) in MODELS.items():
        save_model(ident, name, resolution, largest)
        print(name)


if __name__ == "__main__":
    main()
