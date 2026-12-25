"""Converts the statues of the temple arena (android/godot/art/temple) from the art of 0 A.D. (CC BY-SA 3.0).

usage: temple_models.py PUBLIC_ZIP
PUBLIC_ZIP  mods/public/public.zip of 0 A.D. alpha 26, for example from the Ubuntu package 0ad-data 0.0.26

Needs numpy and Pillow. Every model becomes a .glb with one surface for each of its parts; its pictures stay beside it.
"""

import io
import json
import struct
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image

TARGET = Path(__file__).resolve().parents[2] / "android/godot/art/temple"
MESH = "art/meshes/{}.dae.cached.pmd"
PICTURE = "art/textures/skins/{}.png.cached.dds"
WALLS = "ptol_struct"
# name: its parts as (mesh, picture)
MODELS = {
    "jackal": [
        ("structural/ptol_statue_dog", "ptol_statues_dog"),
        ("structural/ptol_statue_dog_base", WALLS),
    ],
    "sphinx": [
        ("structural/ptol_statue_sphynx", "ptol_statues_sphynx"),
        ("structural/ptol_statue_sphynx_base", WALLS),
    ],
    "pharaoh": [
        ("structural/ptol_statue_sit_male", "ptol_statues_male"),
        ("structural/ptol_statue_sit_male_base", WALLS),
    ],
    "queen": [
        ("structural/ptol_statue_sit_female", "ptol_statues_female"),
        ("structural/ptol_statue_sit_female_base", WALLS),
    ],
    "obelisk": [("props/obelisk_03", WALLS)],
}
# The shade in each model's hollows; it lies on the second set of texture coordinates.
SHADES = {
    "jackal": "structural/ao/ptol_statue_dog",
    "sphinx": "structural/ao/ptol_statue_sphynx",
    "pharaoh": "structural/ao/ptol_statue_sit_male",
    "queen": "structural/ao/ptol_statue_sit_female",
    "obelisk": "props/ao/obelisk_03",
}
LARGEST = 1024
QUALITY = 90
VERSION_WITH_UV_COUNT = 4
FLOAT = 5126
UNSIGNED_INT = 5125
VERTICES = 34962
INDICES = 34963


def read_mesh(data):
    """The vertices, normals, texture coordinates and triangles of a .pmd file."""
    version, _, count = struct.unpack_from("<III", data, 4)
    place = 16
    uv_sets = 1
    if version >= VERSION_WITH_UV_COUNT:
        uv_sets = struct.unpack_from("<I", data, place)[0]
        place += 4
    kind = np.dtype(
        [
            ("at", "<3f4"),
            ("normal", "<3f4"),
            ("uv", "<f4", (uv_sets, 2)),
            ("bones", "u1", 4),
            ("weights", "<4f4"),
        ]
    )
    vertices = np.frombuffer(data, kind, count, place)
    place += kind.itemsize * count
    faces = struct.unpack_from("<I", data, place)[0]
    triangles = np.frombuffer(data, "<u2", faces * 3, place + 4).reshape(-1, 3)
    # Its space is left-handed, glTF's is not; its triangles already turn glTF's way in the mirror.
    mirror = np.array([1, 1, -1], np.float32)
    return (
        vertices["at"] * mirror,
        vertices["normal"] * mirror,
        vertices["uv"],
        triangles,
    )


def write_model(path, parts):
    """Writes the parts as one binary glTF file."""
    buffer = bytearray()
    views, accessors, surfaces = [], [], []

    def add(array, kind, component, target):
        views.append(
            {
                "buffer": 0,
                "byteOffset": len(buffer),
                "byteLength": array.nbytes,
                "target": target,
            }
        )
        accessor = {
            "bufferView": len(views) - 1,
            "componentType": component,
            "count": len(array),
            "type": kind,
        }
        if kind == "VEC3":
            accessor |= {
                "min": array.min(axis=0).tolist(),
                "max": array.max(axis=0).tolist(),
            }
        accessors.append(accessor)
        buffer.extend(array.tobytes())
        return len(accessors) - 1

    for at, normal, uv, triangles in parts:
        attributes = {
            "POSITION": add(at.astype("<f4"), "VEC3", FLOAT, VERTICES),
            "NORMAL": add(normal.astype("<f4"), "VEC3", FLOAT, VERTICES),
        }
        for index in range(min(uv.shape[1], 2)):
            attributes[f"TEXCOORD_{index}"] = add(
                uv[:, index].astype("<f4"), "VEC2", FLOAT, VERTICES
            )
        indices = add(
            triangles.reshape(-1).astype("<u4"), "SCALAR", UNSIGNED_INT, INDICES
        )
        surfaces.append({"attributes": attributes, "indices": indices})
    scene = {
        "asset": {"version": "2.0", "copyright": "Wildfire Games, CC BY-SA 3.0"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": path.stem}],
        "meshes": [{"primitives": surfaces}],
        "buffers": [{"byteLength": len(buffer)}],
        "bufferViews": views,
        "accessors": accessors,
    }
    text = json.dumps(scene, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    size = 12 + 8 + len(text) + 8 + len(buffer)
    head = struct.pack("<4sII", b"glTF", 2, size) + struct.pack(
        "<I4s", len(text), b"JSON"
    )
    path.write_bytes(head + text + struct.pack("<I4s", len(buffer), b"BIN\0") + buffer)


def save_picture(art, source, name):
    picture = Image.open(io.BytesIO(art.read(PICTURE.format(source)))).convert("RGB")
    picture.thumbnail((LARGEST, LARGEST), Image.LANCZOS)
    picture.save(TARGET / f"{name}.webp", quality=QUALITY)
    print(name, picture.size)


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    pictures = set()
    with zipfile.ZipFile(sys.argv[1]) as art:
        for name, parts in MODELS.items():
            meshes = [read_mesh(art.read(MESH.format(mesh))) for mesh, _ in parts]
            write_model(TARGET / f"{name}.glb", meshes)
            pictures |= {picture for _, picture in parts}
            save_picture(art, SHADES[name], f"{name}_shade")
            corners = np.concatenate([part[0] for part in meshes])
            print(name, corners.min(axis=0).round(1), corners.max(axis=0).round(1))
        for picture in sorted(pictures):
            save_picture(art, f"structural/{picture}", picture)
            save_picture(art, f"structural/{picture}_norm", f"{picture}_normal")


if __name__ == "__main__":
    main()
