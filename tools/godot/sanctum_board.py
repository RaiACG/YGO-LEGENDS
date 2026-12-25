"""Renders the ornaments of the Celestial Sanctum (sanctum_art.py) into android/godot/art/sanctum.

usage: sanctum_board.py

Needs numpy, Pillow and resvg-py. Each drawing gives three pictures: its colours; its parts [gold, light, sunken floor];
and its relief as normals. The board also gets the cracks that lost Life Points open.
"""

import io
from pathlib import Path

import numpy as np
import resvg_py
import sanctum_art as art
from PIL import Image

TARGET = Path(__file__).resolve().parents[2] / "android/godot/art/sanctum"
QUALITY = 93
BOARD_PIXELS = 230  # for each world unit
PETAL_PIXELS = 340
ORBIT_PIXELS = 116
CRACK_CELLS = 95
# The painted shade: how far it falls, in world units, how dark each step of it is, and how dark hollows are.
SHADOW_REACH, SHADOW, HOLLOW = (0.03, 0.07, 0.12), 0.24, 9.0
# How high the gold stands and how deep the floors lie, in world units, and how round their edges are, in pixels.
GOLD_HEIGHT, FLOOR_DEPTH, ROUNDING = 0.02, 0.05, 2.2


def rendered(shapes, corner, size, pixels, style):
    document = art.drawing(shapes, corner, size, pixels, style)
    data = bytes(resvg_py.svg_to_bytes(svg_string=document))
    return np.asarray(Image.open(io.BytesIO(data)).convert("RGBA"), dtype=float) / 255


def save(name, field):
    pixels = (np.clip(field, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(pixels).save(TARGET / f"{name}.webp", quality=QUALITY)
    print(name, pixels.shape)


def blurred(field, pixels):
    """A soft copy of a field whose edges repeat."""
    y = np.fft.fftfreq(field.shape[0])[:, None]
    x = np.fft.rfftfreq(field.shape[1])[None]
    return np.fft.irfft2(
        np.fft.rfft2(field) * np.exp(-2 * (np.pi * pixels) ** 2 * (x * x + y * y)),
        field.shape,
    )


def relief(parts, pixels):
    """The normals of the raised gold and the sunken floors."""
    height = GOLD_HEIGHT * parts[..., 0] - FLOOR_DEPTH * parts[..., 2]
    down, right = np.gradient(blurred(height, ROUNDING) * pixels)
    normal = np.stack([-right, down, np.ones_like(right)], axis=-1)
    return normal / np.linalg.norm(normal, axis=-1, keepdims=True) * 0.5 + 0.5


def shade_of(parts, pixels):
    """The shade that raised gold and the walls of sunken floors throw, with the light from behind on the right."""
    height = blurred(GOLD_HEIGHT * parts[..., 0] - FLOOR_DEPTH * parts[..., 2], 1)
    shade = np.ones_like(height)
    for reach in SHADOW_REACH:
        offset = round(reach * pixels)
        # Whatever stands higher up the light's way darkens the place.
        higher = np.roll(height, (offset, -offset // 2), axis=(0, 1)) - height
        shade -= SHADOW * step(0.0, 0.05, blurred(higher, 2 + offset * 0.4))
    hollow = blurred(height, 0.07 * pixels) - height
    return np.clip(shade - HOLLOW * np.maximum(hollow, 0), 0.25, 1)[..., None]


def save_drawing(name, shapes, corner, size, pixels, clear=False):
    """Saves the three pictures; `clear` keeps what is see-through."""
    color = rendered(shapes, corner, size, pixels, art.COLORS)
    parts = rendered(shapes, corner, size, pixels, art.PARTS)[..., :3]
    color[..., :3] *= shade_of(parts, pixels)
    save(name, color if clear else color[..., :3])
    save(f"{name}_parts", parts)
    save(f"{name}_normal", relief(parts, pixels))
    return parts.shape[:2]


# ---- cracks ------------------------------------------------------------------------------------------------------------
def step(low, high, value):
    share = np.clip((value - low) / (high - low), 0, 1)
    return share * share * (3 - 2 * share)


def noise(shape, slope, seed, coarsest=1):
    """Cloudy noise from -1 to 1 that repeats at the edges; a higher slope is smoother."""
    chance = np.random.default_rng(seed)
    x = np.fft.rfftfreq(shape[1]) * max(shape)
    y = np.fft.fftfreq(shape[0]) * max(shape)
    far = np.hypot(*np.meshgrid(x, y))
    strength = np.where(far < coarsest, 0, 1 / np.maximum(far, 1) ** slope)
    waves = strength * np.exp(2j * np.pi * chance.random(far.shape))
    field = np.fft.irfft2(waves, shape)
    return np.clip(field / (field.std() * 2.5), -1, 1)


def cells(shape, count, seed):
    """How far every pixel is from the border between the two nearest of about `count` points, in pixels."""
    chance = np.random.default_rng(seed)
    # One point somewhere in each square of a grid, so that no two lie on each other.
    square = (shape[0] * shape[1] / count) ** 0.5
    grid = np.round(np.array(shape) / square).astype(int)
    corners = np.stack(np.mgrid[0 : grid[0], 0 : grid[1]], axis=-1).reshape(-1, 2)
    points = (corners + 0.1 + 0.8 * chance.random(corners.shape)) / grid * shape
    y, x = np.mgrid[0 : shape[0], 0 : shape[1]].astype(np.float32)
    y, x = y + 26 * noise(shape, 1.5, seed + 1, 3), x + 26 * noise(
        shape, 1.5, seed + 2, 3
    )
    first = np.full(shape, np.inf, np.float32)
    second = first.copy()
    for point in points:
        far = np.hypot(y - point[0], x - point[1])
        second = np.where(far < first, first, np.minimum(second, far))
        first = np.minimum(first, far)
    return second - first


def save_cracks(shape):
    """[the cracks, how much damage it takes until one shows], half as large as the board."""
    small = (shape[0] // 2, shape[1] // 2)
    wide = 1.2 + 1.6 * (0.5 + 0.5 * noise(small, 1.2, 12, 4))
    fine = 0.6 * (1 - step(0.4, 1.6, cells(small, CRACK_CELLS * 4, 13)))
    broad = 1 - step(wide * 0.5, wide * 1.6, cells(small, CRACK_CELLS, 11))
    late = 0.5 + 0.5 * noise(small, 1.6, 14, 2)
    save(
        "board_cracks",
        np.stack([np.maximum(broad, fine), late, np.zeros(small)], axis=-1),
    )


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    x, y = art.BOARD
    shape = save_drawing("board", art.board(), (-x, -y), (2 * x, 2 * y), BOARD_PIXELS)
    save_cracks(shape)
    wide, length = art.PETAL
    for kind in art.PETAL_KINDS:
        save_drawing(
            f"petal_{kind}",
            art.petal(kind),
            (-wide, 0),
            (2 * wide, length),
            PETAL_PIXELS,
        )
    far = art.ORBIT[1]
    save_drawing(
        "orbit", art.orbit(), (-far, -far), (2 * far, 2 * far), ORBIT_PIXELS, True
    )


if __name__ == "__main__":
    main()
