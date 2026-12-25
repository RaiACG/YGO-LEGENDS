"""Carves the stone of the temple arena: the table and the floor (android/godot/art/temple/table*.webp, floor*.webp)
and the glyphs that drift through the air (glyphs.png).

usage: temple_stone.py [table | floor | glyphs]...

Needs numpy and Pillow. Everything is drawn here: heights in world units become normals, hollows become shade. The
places of the zones are those of android/godot/scripts/places.gd.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

TARGET = Path(__file__).resolve().parents[2] / "android/godot/art/temple"
QUALITY = 92
BLOCK = 4  # pixels: graphics chips store pictures in squares of this size
GOLD = np.array([0.93, 0.66, 0.27])

# --- the table, as in places.gd ---
HALF = np.array([6.45, 4.72])
TABLE_PIXELS = 238  # for each world unit
COLUMN, MONSTER_ROW, SPELL_ROW, EXTRA_COLUMN = 1.72, 2.0, 3.67, 1.0
PILE_COLUMN, BANISHED_ROW = 3.05, 0.36
ZONE = np.array([0.76, 0.78])
CUT = 0.2  # of a zone's corners
CRACK_CELLS = 95

# --- the floor: one square that repeats ---
FLOOR_PIXELS = 1536
FLOOR_TILES = 4
FLOOR_SIZE = 8.0  # world units

GLYPH_PIXELS = 128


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


def step(low, high, value):
    share = np.clip((value - low) / (high - low), 0, 1)
    return share * share * (3 - 2 * share)


def groove(distance, width):
    """1 in the middle of a line, 0 beside it."""
    return 1 - step(width * 0.35, width, np.abs(distance))


def cells(shape, count, seed, wrap):
    """How far every pixel is from the border between the two nearest of about `count` points, in pixels."""
    chance = np.random.default_rng(seed)
    # One point somewhere in each square of a grid, so that no two lie on each other.
    square = (shape[0] * shape[1] / count) ** 0.5
    grid = np.round(np.array(shape) / square).astype(int)
    corners = np.stack(np.mgrid[0 : grid[0], 0 : grid[1]], axis=-1).reshape(-1, 2)
    points = (corners + 0.1 + 0.8 * chance.random(corners.shape)) / grid * shape
    bend = 26 * np.stack(
        [noise(shape, 1.5, seed + 1, 3), noise(shape, 1.5, seed + 2, 3)]
    )
    y, x = np.mgrid[0 : shape[0], 0 : shape[1]].astype(np.float32)
    y, x = y + bend[0], x + bend[1]
    first = np.full(shape, np.inf, np.float32)
    second = first.copy()
    for point in points:
        dy, dx = np.abs(y - point[0]), np.abs(x - point[1])
        if wrap:
            dy, dx = np.minimum(dy, shape[0] - dy), np.minimum(dx, shape[1] - dx)
        far = np.hypot(dy, dx)
        second = np.where(far < first, first, np.minimum(second, far))
        first = np.minimum(first, far)
    return second - first


def blurred(field, pixels):
    """A soft copy of a field whose edges repeat."""
    y = np.fft.fftfreq(field.shape[0])[:, None]
    x = np.fft.rfftfreq(field.shape[1])[None]
    return np.fft.irfft2(
        np.fft.rfft2(field) * np.exp(-2 * (np.pi * pixels) ** 2 * (x * x + y * y)),
        field.shape,
    )


def save(name, field):
    pixels = (np.clip(field, 0, 1) * 255 + 0.5).astype(np.uint8)
    height, width = (-(-side // BLOCK) * BLOCK for side in pixels.shape[:2])
    picture = Image.fromarray(pixels).resize((width, height), Image.LANCZOS)
    picture.save(TARGET / f"{name}.webp", quality=QUALITY)
    print(name, pixels.shape)


def save_stone(name, height, color, gold, per_unit):
    """Saves the colour, the normals, and [shade in hollows, roughness, metal]."""
    down, right = np.gradient(height * per_unit)
    normal = np.stack([-right, down, np.ones_like(height)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    hollow = blurred(height, per_unit * 0.06) - height
    wide = blurred(height, per_unit * 0.2) - height
    shade = np.clip(1 - np.maximum(hollow, 0) * 9 - np.maximum(wide, 0) * 4, 0.25, 1)
    worn = np.clip(-hollow * 7, 0, 0.35)
    color = color * (0.45 + 0.55 * shade[..., None]) * (1 + worn[..., None])
    rough = 0.82 - 0.5 * gold + 0.1 * noise(height.shape, 1.0, 40, 8)
    save(name, color)
    save(f"{name}_normal", normal * 0.5 + 0.5)
    save(f"{name}_surface", np.stack([shade, rough, gold], axis=-1))


def zone_places():
    """The middle of every zone of the near half, and whether it is one where cards lie one by one."""
    places = []
    for column in range(-2, 3):
        places += [
            (column * COLUMN, MONSTER_ROW, True),
            (column * COLUMN, SPELL_ROW, True),
        ]
    for side in (-1, 1):
        places += [
            (side * PILE_COLUMN * COLUMN, row, False)
            for row in (MONSTER_ROW, SPELL_ROW)
        ]
    return [*places, (PILE_COLUMN * COLUMN, BANISHED_ROW, False)]


def carve_zone(at_x, at_y, single):
    """The height and the gold of one zone around its middle."""
    x, y = np.abs(at_x), np.abs(at_y)
    edge = np.maximum(
        np.maximum(x - ZONE[0], y - ZONE[1]), (x + y - ZONE.sum() + CUT) * 0.7071
    )
    # A sunken field with a raised frame around it and a fine gold line in it.
    height = -0.05 * step(0.0, -0.035, edge) + 0.022 * groove(edge - 0.035, 0.05)
    gold = groove(edge + 0.085, 0.02)
    height -= 0.012 * gold
    far, turn = np.hypot(at_x, at_y), np.arctan2(at_y, at_x)
    if single:
        # The sun: a disc, a ring and twelve rays.
        rays = (
            groove(np.abs(np.sin(turn * 6)) * far, 0.022)
            * step(0.25, 0.28, far)
            * step(0.55, 0.5, far)
        )
        lines = np.maximum.reduce(
            [
                groove(far - 0.17, 0.018),
                groove(far - 0.22, 0.012),
                rays,
                groove(far - 0.58, 0.014),
            ]
        )
    else:
        diamond = x + y
        lines = np.maximum(groove(diamond - 0.55, 0.02), groove(diamond - 0.42, 0.012))
    return height - 0.02 * lines, gold


def table():
    size = np.round(HALF * 2 * TABLE_PIXELS).astype(int)
    shape = (size[1], size[0])
    y, x = np.mgrid[0 : shape[0], 0 : shape[1]] / TABLE_PIXELS
    x, y = x - HALF[0], y - HALF[1]
    height, gold = np.zeros(shape), np.zeros(shape)
    zones = [
        (px * side, py * side, single)
        for px, py, single in zone_places()
        for side in (1, -1)
    ]
    zones += [(-EXTRA_COLUMN * COLUMN, 0, True), (EXTRA_COLUMN * COLUMN, 0, True)]
    inside = np.zeros(shape, bool)
    for px, py, single in zones:
        near = (np.abs(x - px) < 1.0) & (np.abs(y - py) < 1.0)
        rows, columns = np.where(near.any(axis=1))[0], np.where(near.any(axis=0))[0]
        part = np.s_[rows[0] : rows[-1] + 1, columns[0] : columns[-1] + 1]
        carved, inlaid = carve_zone(x[part] - px, y[part] - py, single)
        height[part] += carved
        gold[part] = np.maximum(gold[part], inlaid)
        inside[part] |= (np.abs(x[part] - px) < ZONE[0] + 0.08) & (
            np.abs(y[part] - py) < ZONE[1] + 0.08
        )
    free = 1 - blurred(inside.astype(float), 3)
    # The border between the halves: a gold band that the two zones in its middle interrupt.
    band = groove(np.abs(y) - 0.07, 0.02) * free
    # A great ring around the middle, cut by the zones, and a rail along the edge.
    far = np.hypot(x, y)
    ring = np.maximum(groove(far - 2.62, 0.03), groove(far - 2.75, 0.014)) * free
    edge = np.maximum(np.abs(x) - HALF[0], np.abs(y) - HALF[1])
    corner = (np.abs(x) + np.abs(y) - HALF.sum() + 0.75) * 0.7071
    edge = np.maximum(edge, corner)
    rail = groove(edge + 0.13, 0.035)
    height += 0.05 * step(-0.24, -0.2, edge) - 0.06 * step(-0.05, 0.0, edge)
    gold = np.maximum.reduce([gold, band, ring * 0.9, rail])
    height -= 0.015 * np.maximum(band, ring)
    # Blocks: the joints lie between the rows of zones.
    joints = np.zeros(shape)
    for row in (1.16, 2.835):
        joints = np.maximum(joints, groove(np.abs(y) - row, 0.014) * free)
    for column in (0.86, 2.58, 4.38):
        joints = np.maximum(
            joints, groove(np.abs(x) - column, 0.014) * free * (np.abs(y) > 1.16)
        )
    height -= 0.03 * joints
    clouds, grain, pits = (
        noise(shape, 1.7, 1),
        noise(shape, 0.7, 2, 30),
        noise(shape, 1.1, 3, 40),
    )
    height += 0.012 * clouds + 0.0022 * grain - 0.007 * step(0.5, 1.0, blurred(pits, 2))
    warm, cool = np.array([0.60, 0.53, 0.42]), np.array([0.36, 0.36, 0.38])
    color = cool + (warm - cool) * (0.5 + 0.5 * clouds)[..., None]
    color *= (1 + 0.1 * grain + 0.12 * noise(shape, 1.3, 4, 6))[..., None]
    gold = np.clip(gold * (1 - 0.75 * step(0.35, 0.8, noise(shape, 1.2, 5, 10))), 0, 1)
    color += (GOLD - color) * gold[..., None]
    save_stone("table", height, color, gold, TABLE_PIXELS)
    save_cracks(shape)


def save_cracks(shape):
    """Where the table cracks: [the cracks, how much damage it takes until one shows]. Half as large as the table."""
    small = (shape[0] // 2, shape[1] // 2)
    border = cells(small, CRACK_CELLS, 11, False)
    wide = 1.2 + 1.6 * (0.5 + 0.5 * noise(small, 1.2, 12, 4))
    fine = cells(small, CRACK_CELLS * 4, 13, False)
    cracks = np.maximum(
        1 - step(wide * 0.5, wide * 1.6, border), 0.6 * (1 - step(0.4, 1.6, fine))
    )
    late = 0.5 + 0.5 * noise(small, 1.6, 14, 2)
    save("table_cracks", np.stack([cracks, late, np.zeros(small)], axis=-1))


def floor():
    shape = (FLOOR_PIXELS, FLOOR_PIXELS)
    per_unit = FLOOR_PIXELS / FLOOR_SIZE
    y, x = np.mgrid[0:FLOOR_PIXELS, 0:FLOOR_PIXELS] / FLOOR_PIXELS * FLOOR_TILES
    row = np.floor(y)
    # Every other row of slabs is shifted by half a slab.
    x = x + 0.5 * (row % 2)
    column = np.floor(x) % FLOOR_TILES
    slab = (row * FLOOR_TILES + column).astype(int)
    chance = np.random.default_rng(21)
    lift, tone = chance.random(FLOOR_TILES**2), chance.random(FLOOR_TILES**2)
    fx, fy = np.abs(x % 1 - 0.5), np.abs(y % 1 - 0.5)
    wobble = 0.006 * noise(shape, 1.2, 22, 6)
    joint = step(0.482, 0.497, np.maximum(fx, fy) + wobble)
    clouds, grain, pits = (
        noise(shape, 1.7, 23),
        noise(shape, 0.7, 24, 30),
        noise(shape, 1.1, 25, 30),
    )
    crack = 1 - step(0.6, 2.6, cells(shape, 26, 26, True))
    crack *= step(0.1, 0.5, noise(shape, 1.5, 27, 2))
    height = 0.05 * lift[slab] - 0.1 * joint + 0.025 * clouds + 0.004 * grain
    height -= 0.015 * step(0.5, 1.0, blurred(pits, 2)) + 0.05 * crack
    color = np.array([0.52, 0.43, 0.32]) * (0.72 + 0.4 * tone[slab])[..., None]
    color = (
        color
        * (1 + 0.2 * clouds + 0.1 * grain)[..., None]
        * (1 - 0.45 * np.maximum(joint, crack))[..., None]
    )
    save_stone("floor", height, color, np.zeros(shape), per_unit)


def glyphs():
    """Four signs of light side by side: a sun, an eye, a wave and a feather."""
    size = GLYPH_PIXELS * 4
    sheet = Image.new("L", (size * 4, size), 0)
    pen = ImageDraw.Draw(sheet)
    wide = size // 16

    def at(sign, x, y):
        return (size * (sign + 0.5 + x), size * (0.5 + y))

    pen.ellipse([at(0, -0.16, -0.16), at(0, 0.16, 0.16)], outline=255, width=wide)
    for ray in range(8):
        turn = np.pi * ray / 4
        ends = [at(0, np.cos(turn) * far, np.sin(turn) * far) for far in (0.23, 0.36)]
        pen.line(ends, fill=255, width=wide)
    pen.arc([at(1, -0.36, -0.22), at(1, 0.36, 0.3)], 200, 340, fill=255, width=wide)
    pen.arc([at(1, -0.36, -0.36), at(1, 0.36, 0.16)], 25, 155, fill=255, width=wide)
    pen.ellipse([at(1, -0.09, -0.13), at(1, 0.09, 0.05)], fill=255)
    pen.line(
        [at(1, 0.05, 0.14), at(1, 0.14, 0.34), at(1, 0.24, 0.3)],
        fill=255,
        width=wide,
        joint="curve",
    )
    for row in (-0.16, 0.0, 0.16):
        points = [
            at(2, x, row + 0.05 * (-1) ** i)
            for i, x in enumerate(np.linspace(-0.34, 0.34, 9))
        ]
        pen.line(points, fill=255, width=wide, joint="curve")
    pen.arc([at(3, -0.18, -0.38), at(3, 0.18, 0.3)], 150, 390, fill=255, width=wide)
    pen.line([at(3, 0.0, -0.3), at(3, 0.0, 0.38)], fill=255, width=wide)
    for row in (-0.14, 0.0, 0.14):
        pen.line([at(3, 0.0, row + 0.08), at(3, 0.14, row)], fill=255, width=wide // 2)
    glow = sheet.filter(ImageFilter.GaussianBlur(size / 22))
    light = np.maximum(np.asarray(sheet, float), np.asarray(glow, float) * 0.9)
    light = Image.fromarray(light.astype(np.uint8)).resize(
        (GLYPH_PIXELS * 4, GLYPH_PIXELS), Image.LANCZOS
    )
    white = Image.new("L", light.size, 255)
    Image.merge("LA", [white, light]).save(TARGET / "glyphs.png")


if __name__ == "__main__":
    parts = {"table": table, "floor": floor, "glyphs": glyphs}
    for part in sys.argv[1:] or parts:
        parts[part]()
