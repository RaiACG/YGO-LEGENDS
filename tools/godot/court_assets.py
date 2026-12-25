"""Fetches what stands around the table of the Veiled Court (android/godot/art/court) from Poly Haven, CC0 1.0.

usage: court_assets.py

Needs numpy, Pillow and the network. The scans keep their own surfaces, graded to the arena's evening light.
"""

import io
import json
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

TARGET = Path(__file__).resolve().parents[2] / "android/godot/art/court"
FILES = "https://api.polyhaven.com/files/{}"
AGENT = {"User-Agent": "asset-fetch/1.0"}
QUALITY = 92
# id: (name here, resolution to fetch, how far its colour is graded, how much lighter it becomes)
MODELS = {
    "gothic_statue": ("queen", "2k", 0.35, 1.9),
    "lion_head": ("lion", "2k", 0.35, 1.6),
    "rock_moss_set_01": ("rocks", "1k", 0.4, 1.1),
    "fern_02": ("fern", "1k", 0.2, 1.0),
}
SURFACES = {
    "seaworn_stone_tiles": ("paving", "2k", 0.55, 1.0),
    "aerial_grass_rock": ("moss", "1k", 0.3, 1.0),
    "marble_rock_01": ("marble", "1k", 0.3, 1.0),
}
# Only the colour of these is used.
FLAT_SURFACES = {"moss"}
# What a picture is called there, for a model and for a surface, and here. ARM: shade, roughness, metal.
PARTS = {"_diff": "", "_nor_gl": "_normal", "_arm": "_surface", "_rough": "_surface"}
SURFACE_PARTS = {"Diffuse": "", "nor_gl": "_normal", "arm": "_surface"}
# Colours are drawn towards this, the shade of a clear evening.
EVENING = np.array([0.82, 0.9, 1.12])
SKY = "citrus_orchard_puresky"
SKY_SIZE = (2048, 1024)
# The sky's colours: its shade, its middle and its light, over the brightness of the photograph.
SKY_TONES = np.array(
    [[0.02, 0.035, 0.11], [0.16, 0.25, 0.5], [0.95, 0.62, 0.46], [1.0, 0.93, 0.78]]
)
SKY_STEPS = [0.0, 0.42, 0.75, 1.0]
SKY_OWN_COLOR = 0.35
SEA_HAZE = np.array([0.1, 0.16, 0.36])  # over the clouds below the horizon


def fetch(url):
    request = urllib.request.Request(url, headers=AGENT)
    return urllib.request.urlopen(request, timeout=90).read()


def files_of(ident):
    return json.loads(fetch(FILES.format(ident)))


def picture_url(ident, part, resolution):
    """Where one picture of a surface or of the sky lies."""
    return files_of(ident)[part][resolution]["jpg"]["url"]


def graded(picture, share, gain):
    """A picture with less of its own hue, tinted by the evening and made lighter."""
    pixels = np.asarray(picture.convert("RGB"), dtype=float) / 255
    grey = pixels.mean(axis=-1, keepdims=True)
    toned = gain * (grey + (pixels - grey) * (1 - share)) * (1 + (EVENING - 1) * share)
    return Image.fromarray((np.clip(toned, 0, 1) * 255 + 0.5).astype(np.uint8))


def save_picture(url, name, grade=None):
    picture = Image.open(io.BytesIO(fetch(url)))
    if name.endswith("_surface") and "_rough_" in url:
        # Only a roughness: no shade in hollows and no metal belong to it.
        rough = picture.convert("L")
        plain = [Image.new("L", rough.size, value) for value in (255, 0)]
        picture = Image.merge("RGB", (plain[0], rough, plain[1]))
    if grade:
        alpha = picture.getchannel("A") if picture.mode == "RGBA" else None
        picture = graded(picture, *grade)
        if alpha:
            picture.putalpha(alpha)
    elif picture.mode not in ("RGB", "RGBA"):
        picture = picture.convert("RGB")
    picture.save(TARGET / f"{name}.webp", quality=QUALITY)


def save_model(ident, name, resolution, grade):
    """Saves a model's shape as glTF, without its materials, and its pictures; the arena puts them together."""
    files = files_of(ident)["gltf"][resolution]["gltf"]
    scene = json.loads(fetch(files["url"]))
    parts = files["include"]
    for buffer in scene["buffers"]:
        data = fetch(parts[buffer["uri"]]["url"])
        buffer["uri"] = f"{name}.bin"
        (TARGET / buffer["uri"]).write_bytes(data)
    for source, part in parts.items():
        for ending, name_ending in PARTS.items():
            if ending in source:
                save_picture(
                    part["url"], name + name_ending, None if name_ending else grade
                )
    for unused in ("images", "textures", "materials", "samplers"):
        scene.pop(unused, None)
    for mesh in scene["meshes"]:
        for surface in mesh["primitives"]:
            surface.pop("material", None)
    (TARGET / f"{name}.gltf").write_text(json.dumps(scene, indent=1) + "\n")


def save_sky():
    """The photographed clouds in the colours of the arena's evening."""
    url = files_of(SKY)["tonemapped"]["url"]
    picture = Image.open(io.BytesIO(fetch(url))).convert("RGB")
    pixels = np.asarray(picture.resize(SKY_SIZE, Image.LANCZOS), dtype=float) / 255
    bright = pixels.mean(axis=-1)
    low, high = np.percentile(bright, [1, 99.7])
    bright = np.clip((bright - low) / (high - low), 0, 1)
    toned = np.stack(
        [np.interp(bright, SKY_STEPS, SKY_TONES[:, i]) for i in range(3)], axis=-1
    )
    toned += (pixels - pixels.mean(axis=-1, keepdims=True)) * SKY_OWN_COLOR
    # Below the horizon lies a sea of clouds: the same ones upside down, in the evening's haze.
    half = SKY_SIZE[1] // 2
    depth = np.linspace(0.75, 0.35, half)[:, None, None]
    toned[half:] = toned[:half][::-1] * (1 - depth) * 0.8 + SEA_HAZE * depth
    sky = Image.fromarray((np.clip(toned, 0, 1) * 255 + 0.5).astype(np.uint8))
    sky.save(TARGET / "sky.webp", quality=QUALITY)


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    for ident, (name, resolution, *grade) in MODELS.items():
        save_model(ident, name, resolution, grade)
        print(name)
    for ident, (name, resolution, *grade) in SURFACES.items():
        for part, ending in SURFACE_PARTS.items():
            if ending and name in FLAT_SURFACES:
                continue
            url = picture_url(ident, part, resolution)
            save_picture(url, name + ending, None if ending else grade)
        print(name)
    save_sky()


if __name__ == "__main__":
    main()
