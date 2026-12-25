"""Carves the table of the Veiled Court (android/godot/art/court/table*.webp): veined marble with inlaid gold.

usage: court_table.py

Needs numpy, Pillow and the network. The veins are those of a scanned marble from Poly Haven, CC0 1.0; everything else
is drawn here: heights in world units become normals, hollows become shade. The places of the zones are those of
android/godot/scripts/places.gd.
"""

import io

import numpy as np
from court_assets import TARGET, fetch, picture_url
from PIL import Image

QUALITY = 92
BLOCK = 4  # pixels: graphics chips store pictures in squares of this size
# The marble of the near and of the far half, as [its darkest parts, its body, its veins].
SAPPHIRE = np.array([[0.012, 0.03, 0.09], [0.05, 0.11, 0.27], [0.42, 0.58, 0.82]])
GARNET = np.array([[0.05, 0.01, 0.02], [0.21, 0.045, 0.07], [0.8, 0.5, 0.42]])
GOLD = np.array([0.98, 0.72, 0.38])
SCAN = "marble_rock_01"
SCAN_SPAN = 5.5  # world units that the scan covers
ZONE_DARKNESS = (
    0.3  # of the polished stone in the zones, next to the marble around them
)

# --- the table, as in places.gd ---
HALF = np.array([6.45, 4.72])
TABLE_PIXELS = 238  # for each world unit
COLUMN, MONSTER_ROW, SPELL_ROW, EXTRA_COLUMN = 1.72, 2.0, 3.67, 1.0
PILE_COLUMN, BANISHED_ROW = 3.05, 0.36
ZONE = np.array([0.76, 0.78])
CUT = 0.2  # of a zone's corners
CRACK_CELLS = 95
RAIL = (0.05, 0.25)  # from the table's edge to the rail's two sides
BEADS = 0.19  # from one bead of the rail to the next
MEDALLION = 0.74
MOULDING = 0.023  # half the width of the golden frame around a zone
MEDALLION_RAYS = 8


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


def band(low, high, value, soft):
    """1 between two values, 0 outside them, with soft borders."""
    return step(low - soft, low + soft, value) * step(high + soft, high - soft, value)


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


def marble(shape):
    """The scanned marble spread over a picture: 0 in its darkest parts, 1 in its veins."""
    scan = Image.open(io.BytesIO(fetch(picture_url(SCAN, "Diffuse", "2k")))).convert(
        "L"
    )
    side = round(SCAN_SPAN * TABLE_PIXELS)
    stone = np.asarray(scan.resize((side, side), Image.LANCZOS), dtype=float) / 255
    # Its dark cracks become the light veins.
    stone = 1 - stone
    low, high = np.percentile(stone, [3, 99.6])
    repeats = [-(-length // side) for length in shape]
    return np.tile(np.clip((stone - low) / (high - low), 0, 1), repeats)[
        : shape[0], : shape[1]
    ]


def tinted(veins, tones):
    """Marble in one colour, from its darkest parts over its body to its veins."""
    body = step(0.0, 0.5, veins)[..., None]
    lines = step(0.5, 0.95, veins)[..., None] ** 1.6
    color = tones[0] + (tones[1] - tones[0]) * body
    return color + (tones[2] - color) * lines * 0.8


def save_stone(name, height, color, gold, rough, per_unit):
    """Saves the colour, the normals, and [shade in hollows, roughness, metal]."""
    down, right = np.gradient(height * per_unit)
    normal = np.stack([-right, down, np.ones_like(height)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    hollow = blurred(height, per_unit * 0.05) - height
    wide = blurred(height, per_unit * 0.16) - height
    shade = np.clip(1 - np.maximum(hollow, 0) * 14 - np.maximum(wide, 0) * 6, 0.12, 1)
    save(name, color * (0.35 + 0.65 * shade[..., None]))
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


def zone_edge(at_x, at_y):
    """How far places around the middle of a zone lie outside it; inside it is negative."""
    x, y = np.abs(at_x), np.abs(at_y)
    return np.maximum(
        np.maximum(x - ZONE[0], y - ZONE[1]), (x + y - ZONE.sum() + CUT) * 0.7071
    )


def carve_zone(at_x, at_y, single):
    """The height, the gold and the polished floor of one zone around its middle."""
    x, y = np.abs(at_x), np.abs(at_y)
    edge = zone_edge(at_x, at_y)
    # A round golden moulding, a step of marble inside it, and the sunken floor.
    moulding = np.sqrt(np.clip(1 - ((edge - 0.022) / MOULDING) ** 2, 0, 1))
    lip = band(-0.075, -0.004, edge, 0.004)
    floor = step(-0.07, -0.085, edge)
    height = 0.035 * moulding - 0.03 * lip - 0.075 * floor
    gold = step(0.0, 0.2, moulding)
    far, turn = np.hypot(at_x, at_y), np.arctan2(at_y, at_x)
    if single:
        petals = 0.3 + 0.12 * np.abs(np.cos(turn * 4)) ** 0.6
        emblem = np.maximum.reduce(
            [
                groove(far - petals, 0.02),
                groove(far - 0.5, 0.014),
                groove(far - 0.1, 0.018),
            ]
        )
    else:
        emblem = np.maximum(
            groove(x + y - 0.52, 0.02), groove(np.maximum(x, y) - 0.36, 0.016)
        )
    # Clasps over the four corners of the moulding.
    corner_x, corner_y = x - ZONE[0] + 0.1, y - ZONE[1] + 0.1
    clasp = step(
        0.075, 0.06, np.abs(corner_x - corner_y) * 0.55 + np.abs(corner_x + corner_y)
    )
    height += 0.03 * clasp * (1 - moulding * 0.5)
    hairline = groove(edge + 0.13, 0.009)
    return (
        height,
        np.maximum.reduce([gold, clasp, 0.8 * hairline]),
        floor,
        emblem * floor,
    )


def carve_medallion(x, y):
    """The height and the gold of the sun in the middle of the table, between the two zones there."""
    far, turn = np.hypot(x, y), np.arctan2(y, x)
    rim = np.sqrt(np.clip(1 - ((far - MEDALLION) / 0.05) ** 2, 0, 1))
    boss = np.sqrt(np.clip(1 - (far / 0.17) ** 2, 0, 1))
    # Rays with a ridge along their middle; every other one is shorter.
    share = np.abs(((turn / np.pi * MEDALLION_RAYS + 1) % 2) - 1)
    second = np.abs(((turn / np.pi * MEDALLION_RAYS) % 2) - 1)
    rays = np.zeros_like(far)
    for part, length in ((share, 0.64), (second, 0.46)):
        width = np.clip((length - far) / length, 0, 1) * 0.85
        ray = np.clip(1 - part / np.maximum(width, 1e-3), 0, 1)
        rays = np.maximum(rays, ray * (far < length))
    rays *= step(0.2, 0.22, far)
    height = 0.06 * rim + 0.08 * boss + 0.05 * rays
    dish = step(MEDALLION, MEDALLION - 0.04, far)
    return height - 0.05 * dish * (1 - np.maximum(rays, boss)), np.maximum.reduce(
        [step(0.0, 0.2, rim), step(0.0, 0.2, boss), step(0.02, 0.1, rays)]
    )


def carve_rail(edge, along):
    """The height and the gold of the moulding along the table's edge: a row of beads between two bars."""
    outer, inner = -RAIL[0], -RAIL[1]
    bars = np.maximum(
        np.sqrt(np.clip(1 - ((edge - outer) / 0.03) ** 2, 0, 1)),
        np.sqrt(np.clip(1 - ((edge - inner) / 0.03) ** 2, 0, 1)),
    )
    bead_x = (along / BEADS + 0.5) % 1 - 0.5
    bead = np.hypot(bead_x * BEADS, edge - (outer + inner) / 2)
    beads = np.sqrt(np.clip(1 - (bead / 0.058) ** 2, 0, 1))
    channel = band(inner, outer, edge, 0.01)
    height = 0.05 * bars + 0.05 * beads - 0.03 * channel
    return height, np.maximum(step(0.0, 0.2, bars), step(0.0, 0.2, beads))


def table():
    size = np.round(HALF * 2 * TABLE_PIXELS).astype(int)
    shape = (size[1], size[0])
    y, x = np.mgrid[0 : shape[0], 0 : shape[1]] / TABLE_PIXELS
    x, y = x - HALF[0], y - HALF[1]
    height, gold, floors, emblems = (np.zeros(shape) for _ in range(4))
    share = step(-0.02, 0.02, y)  # how much a place belongs to the near half
    taken = np.zeros(shape)
    zones = [
        (px * side, py * side, single)
        for px, py, single in zone_places()
        for side in (1, -1)
    ]
    zones += [(-EXTRA_COLUMN * COLUMN, 0, True), (EXTRA_COLUMN * COLUMN, 0, True)]
    for px, py, single in zones:
        near = (np.abs(x - px) < 0.86) & (np.abs(y - py) < 0.86)
        rows, columns = np.where(near.any(axis=1))[0], np.where(near.any(axis=0))[0]
        part = np.s_[rows[0] : rows[-1] + 1, columns[0] : columns[-1] + 1]
        carved, inlaid, floor, emblem = carve_zone(x[part] - px, y[part] - py, single)
        height[part] += carved
        gold[part] = np.maximum(gold[part], inlaid)
        floors[part] = np.maximum(floors[part], floor)
        emblems[part] = np.maximum(emblems[part], emblem)
        inside = zone_edge(x[part] - px, y[part] - py)
        taken[part] = np.maximum(taken[part], step(0.05, 0.04, inside))
        if py:
            # The piles beside the border reach over it, but stay their owner's.
            share[part] = np.where(inside < 0, float(py > 0), share[part])
    # The border between the halves: a golden bar from each side to the zones in the middle.
    bar = np.sqrt(np.clip(1 - (y / 0.045) ** 2, 0, 1)) * (1 - taken)
    middle, sun = carve_medallion(x, y)
    outside = step(MEDALLION + 0.05, MEDALLION + 0.07, np.hypot(x, y))
    height += 0.045 * bar * outside + middle
    gold = np.maximum.reduce([gold, step(0.0, 0.2, bar) * outside, sun])
    edge = np.maximum(np.abs(x) - HALF[0], np.abs(y) - HALF[1])
    corner = (np.abs(x) + np.abs(y) - HALF.sum() + 0.75) * 0.7071
    along = np.where(np.abs(x) - HALF[0] > np.abs(y) - HALF[1], y, x)
    along = np.where(corner > edge, (np.abs(x) - np.abs(y)) * 0.7071, along)
    rail, rail_gold = carve_rail(np.maximum(edge, corner), along)
    height += rail
    gold = np.maximum(gold, rail_gold)
    height -= 0.012 * emblems
    veins = marble(shape)
    share = share[..., None]
    color = tinted(veins, GARNET) * (1 - share) + tinted(veins, SAPPHIRE) * share
    color *= 1 - (1 - ZONE_DARKNESS) * floors[..., None]
    # The emblems are only polished into the floor: a little lighter, and less smooth.
    color += (SAPPHIRE[2] * share + GARNET[2] * (1 - share)) * 0.2 * emblems[..., None]
    worn = 0.5 + 0.5 * noise(shape, 1.1, 21, 6)
    color += (GOLD * (0.82 + 0.18 * worn[..., None]) - color) * gold[..., None]
    rough = 0.3 + 0.16 * veins - 0.14 * floors + 0.25 * emblems
    rough += (0.24 + 0.2 * worn - rough) * gold
    save_stone("table", height, color, gold, rough, TABLE_PIXELS)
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


if __name__ == "__main__":
    table()
