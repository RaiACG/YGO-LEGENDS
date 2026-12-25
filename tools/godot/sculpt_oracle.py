"""Sculpts the winged oracle, the statue of the Veiled Court (android/godot/art/court/oracle.glb).

usage: sculpt_oracle.py [draft]    (a draft is coarse and quick)

Needs numpy, scikit-image, trimesh and fast-simplification. An original figure: a tall crowned woman with great wings and
a sweeping gown, who lifts a star to the sky. She is a field of distances, built from round forms that melt into each
other, whose surface becomes the mesh; feathers and jewels are built directly. She is 1.93 units tall and faces +z.
"""

import sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path

import fast_simplification
import numpy as np
import trimesh
from skimage.measure import marching_cubes

TARGET = Path(__file__).resolve().parents[2] / "android/godot/art/court/oracle.glb"
FAR = 10.0
BLOCK = 12  # cells along the edge of a block
WORKERS = 4
LOCKS = 60  # strands of hair that stream behind her
NEAR = 2.2  # how many times its own reach a block may lie from the surface
LONGER = 0.17
HIPS = 0.95
CUT_BELOW = 0.004  # the statue stands flat

LEFT_ARM = [(0.165, 1.425, -0.01), (0.31, 1.56, 0.03), (0.275, 1.80, 0.09)]
RIGHT_ARM = [(-0.165, 1.425, -0.01), (-0.30, 1.24, -0.02), (-0.40, 1.07, 0.13)]
STAR = np.array([0.268, 1.975, 0.115])
HEAD = np.array([0.0, 1.632, 0.024])


# --- round forms: how far points lie from them ---


def ball(p, at, size):
    """An ellipsoid."""
    size = np.asarray(size)
    q = (p - np.asarray(at)) / size
    far = np.linalg.norm(q, axis=-1)
    return (far - 1.0) * size.min() * np.clip(far, 0.6, 1.0)


def limb(p, a, b, ra, rb):
    """A limb from a to b whose thickness changes from ra to rb."""
    a, b = np.asarray(a), np.asarray(b)
    way = b - a
    share = np.clip(((p - a) @ way) / (way @ way), 0, 1)
    return np.linalg.norm(p - (a + share[..., None] * way), axis=-1) - (
        ra + (rb - ra) * share
    )


def melt(a, b, k):
    """Joins two forms with a soft seam as wide as k."""
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def carve(a, b, k):
    """Takes form b out of form a."""
    return -melt(-a, b, k)


def step(low, high, value):
    share = np.clip((value - low) / (high - low), 0, 1)
    return share * share * (3 - 2 * share)


# --- the figure ---


def torso(p):
    d = ball(p, (0, 1.325, -0.005), (0.120, 0.135, 0.088))
    for side in (-1, 1):
        d = melt(d, ball(p, (side * 0.056, 1.315, 0.060), (0.060, 0.062, 0.052)), 0.04)
    # A slim waist between ribs and hips; her weight rests on one leg.
    d = melt(d, ball(p, (0.004, 1.135, -0.002), (0.068, 0.13, 0.060)), 0.065)
    d = melt(d, ball(p, (0.014, 0.945, -0.008), (0.148, 0.125, 0.115)), 0.085)
    d = melt(
        d, limb(p, (-0.145, 1.43, -0.012), (0.145, 1.43, -0.012), 0.033, 0.033), 0.06
    )
    return melt(d, limb(p, (0, 1.42, -0.01), (0, 1.57, 0.008), 0.038, 0.034), 0.045)


def arms(p):
    d = np.full(p.shape[:-1], FAR)
    for shoulder, elbow, hand in (LEFT_ARM, RIGHT_ARM):
        arm = melt(
            limb(p, shoulder, elbow, 0.036, 0.027),
            limb(p, elbow, hand, 0.029, 0.018),
            0.02,
        )
        d = np.minimum(d, arm)
    # Hands: the left one opens under the star, the right one sinks with loose fingers.
    d = melt(d, ball(p, (0.272, 1.835, 0.097), (0.026, 0.034, 0.02)), 0.015)
    for i in range(4):
        turn = -0.9 + 0.6 * i
        tip = (0.272 + 0.05 * np.sin(turn), 1.915, 0.108 + 0.04 * np.cos(turn))
        d = melt(
            d,
            limb(p, (0.272 + 0.018 * np.sin(turn), 1.855, 0.1), tip, 0.0085, 0.0055),
            0.008,
        )
    d = melt(d, ball(p, (-0.415, 1.045, 0.155), (0.022, 0.03, 0.026)), 0.015)
    for i in range(4):
        spread = (i - 1.5) * 0.016
        tip = (-0.45 + spread * 0.5, 0.985 + 0.006 * i, 0.20 + spread)
        d = melt(
            d,
            limb(
                p,
                (-0.42 + spread * 0.4, 1.03, 0.165 + spread * 0.6),
                tip,
                0.0085,
                0.005,
            ),
            0.008,
        )
    return d


def gown(p):
    """A skirt that falls over a forward knee, spreads in folds and trails behind her."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    down = np.clip(1.0 - y, 0, 1)
    z = z + 0.16 * down**2.2
    turn, far = np.arctan2(x, z), np.hypot(x, z)
    wide = 0.126 + 0.030 * step(0.0, 0.2, down) + 0.31 * down**2.7
    behind = 0.5 - 0.5 * np.cos(turn)
    wide = wide * (1 + 0.35 * behind * down**1.5)
    # Folds: deep, uneven, turning a little as they fall.
    folds = np.sin(turn * 9 + 1.6 * down + 0.8 * np.sin(turn * 2)) + 0.45 * np.sin(
        turn * 17 - 2.2 * down
    )
    wide = wide + 0.05 * step(0.08, 0.7, down) * folds
    d = np.maximum((far - wide) * 0.62, y - 0.975)
    d = melt(d, limb(p, (0.055, 0.93, 0.03), (0.085, 0.52, 0.17), 0.085, 0.062), 0.07)
    return melt(d, limb(p, (0.085, 0.52, 0.17), (0.09, 0.06, 0.13), 0.062, 0.05), 0.09)


def face(p):
    q = p - HEAD
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    mirrored = np.stack([x, y, z], axis=-1)
    d = ball(q, (0, 0.022, -0.008), (0.082, 0.092, 0.092))
    # The cheeks run down to a small pointed chin.
    d = melt(d, ball(q, (0, -0.038, 0.018), (0.060, 0.062, 0.064)), 0.05)
    d = melt(d, ball(q, (0, -0.090, 0.047), (0.020, 0.018, 0.020)), 0.05)
    # Calm eyes: closed lids that barely rise from their hollows, under a line of lashes.
    d = carve(d, ball(mirrored, (0.035, -0.006, 0.092), (0.026, 0.017, 0.014)), 0.02)
    d = melt(d, ball(mirrored, (0.035, -0.010, 0.060), (0.025, 0.020, 0.0165)), 0.012)
    d = melt(
        d, limb(mirrored, (0, 0.004, 0.084), (0, -0.034, 0.0965), 0.0035, 0.005), 0.016
    )
    d = melt(d, ball(mirrored, (0.082, -0.004, -0.005), (0.009, 0.021, 0.013)), 0.006)
    return melt(d, limb(p, (0, 1.42, -0.01), (0, 1.60, 0.008), 0.042, 0.035), 0.02)


def lines(p):
    """What is drawn on her face: the lashes of her closed eyes and slim, calm brows."""
    q = p - HEAD
    x, y = np.abs(q[..., 0]), q[..., 1]
    lash = np.abs(y + 0.0235 - 15.0 * (x - 0.034) ** 2 - 0.14 * (x - 0.034))
    thick = 0.0016 + 0.030 * np.clip(x - 0.012, 0, 0.05)
    lash = np.maximum(lash - thick, np.abs(x - 0.0375) - 0.0265)
    brow = np.abs(y - 0.026 + 5.0 * (x - 0.040) ** 2)
    brow = np.maximum(
        brow - 0.0021 + 0.022 * np.clip(x - 0.045, 0, 1), np.abs(x - 0.038) - 0.024
    )
    drawn = np.maximum(np.minimum(lash, brow), 0.03 - q[..., 2])
    return np.maximum(face(p) - 0.0018, drawn)


def lips(p):
    q = p - HEAD
    mirrored = np.concatenate([np.abs(q[..., :1]), q[..., 1:]], axis=-1)
    upper = limb(
        mirrored, (0.003, -0.0585, 0.0845), (0.0165, -0.0610, 0.0795), 0.0042, 0.0010
    )
    under = limb(
        mirrored, (0, -0.0665, 0.0830), (0.0110, -0.0645, 0.0805), 0.0048, 0.0016
    )
    return np.minimum(upper, under)


@lru_cache
def strands():
    """The locks of her hair as chains of points with their thickness: they part in the middle and stream to one side."""
    chance = np.random.default_rng(5)
    locks = []
    for i in range(LOCKS):
        turn = np.pi * (0.33 + 1.34 * i / (LOCKS - 1)) + chance.uniform(-0.05, 0.05)
        out = np.array([np.sin(turn), 0, np.cos(turn)])
        length = chance.uniform(0.95, 1.45)
        lift, sway = chance.uniform(0.25, 1.0), chance.uniform(0, 2 * np.pi)
        thick = chance.uniform(0.014, 0.024)
        points = []
        for share in np.linspace(0, 1, 34):
            around = 0.088 * np.sin(min(share * 7, np.pi / 2)) + 0.05 * share
            at = HEAD + np.array([0, 0.098 - 0.03 * share, -0.012]) + out * around
            # The wind carries the ends to her right, in long waves.
            fall = max(share - 0.1, 0) * length
            wave = 0.045 * np.sin(share * 8 + sway) * share
            aside = -0.42 * lift * fall**1.8 + wave
            down = -0.88 * fall + 0.24 * lift * fall**2.4 + 0.4 * wave
            points.append(
                (
                    at + np.array([aside, down, -0.13 * fall]),
                    thick * (1 - share**2.2) + 0.0022,
                )
            )
        locks.append(points)
    # Slim locks frame the face and fall over the front of her shoulders.
    for side in (-1, 1):
        for strand in range(4):
            points = []
            length = 0.60 - 0.09 * strand
            for share in np.linspace(0, 1, 30):
                twist = share * 8 + strand * 1.7
                x = side * (
                    0.02 + 0.072 * np.sin(min(share * 5, 1.57)) + 0.013 * np.sin(twist)
                )
                x += side * (0.007 * strand + 0.03 * np.sin(share * 5) * share)
                y = 0.104 - length * share**1.15
                z = 0.036 + 0.036 * np.sin(share * 3.2) + 0.05 * step(0.35, 0.8, share)
                z += 0.012 * np.cos(twist) - 0.010 * strand
                points.append(
                    (HEAD + np.array([x, y, z]), 0.0095 * (1 - share**2.2) + 0.0014)
                )
            locks.append(points)
    # A fringe swept to both sides over her brow.
    for i in range(9):
        lean = (i - 4) / 4
        points = []
        for share in np.linspace(0, 1, 12):
            x = 0.012 * lean + (0.062 * lean + 0.012) * share**0.8
            y = 0.118 - 0.112 * share**1.3 * (0.62 + 0.38 * abs(lean))
            z = 0.045 + 0.050 * np.sin(share * 1.9) - 0.045 * lean**2 * share
            points.append(
                (HEAD + np.array([x, y, z]), 0.0135 * (1 - share**2.2) + 0.0012)
            )
        locks.append(points)
    return locks


def hair(p):
    d = ball(p, HEAD + np.array([0, 0.036, -0.018]), (0.093, 0.094, 0.098))
    q = p - HEAD
    # The hairline leaves the face free.
    opening = ball(q, (0, -0.040, 0.095), (0.068, 0.098, 0.085))
    d = carve(d, opening, 0.012)
    low, high = p.reshape(-1, 3).min(axis=0) - 0.05, p.reshape(-1, 3).max(axis=0) + 0.05
    for lock in strands():
        for (a, ra), (b, rb) in zip(lock, lock[1:]):
            if np.all(np.maximum(a, b) > low) and np.all(np.minimum(a, b) < high):
                d = melt(d, limb(p, a, b, ra, rb), 0.010)
    return d


def bodice_edges(p):
    """How far points lie above the upper edge of her bodice, and below its lower one."""
    side = np.abs(p[..., 0])
    dip = 0.030 * np.exp(-((side / 0.028) ** 2))
    top = 1.372 - dip - 0.10 * step(0.09, 0.15, side)
    bottom = 0.99 - 0.07 * np.exp(-((side / 0.05) ** 2))
    return p[..., 1] - top, bottom - p[..., 1]


def opening(p):
    """The way around her from the edge of the overskirt, which parts in front and falls open downwards."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    down = np.clip(1.0 - y, 0, 1)
    z = z + 0.16 * down**2.2
    return (0.12 + 0.95 * down**0.8 - np.abs(np.arctan2(x, z))) * np.hypot(x, z)


def cloth(p):
    """Her bodice and the long overskirt."""
    above, below = bodice_edges(p)
    bodice = np.maximum(np.maximum(torso(p) - 0.007, above), below)
    overskirt = np.maximum(np.maximum(gown(p) - 0.013, opening(p)), 0.02 - p[..., 1])
    return np.minimum(bodice, overskirt)


def armor(p):
    """What is gold on her: the trim of bodice and skirts, a belt with a pendant, bracers, shoulder plates, a collar."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    side = np.abs(x)
    above, below = bodice_edges(p)
    skin, skirt = torso(p), gown(p)
    # The bodice: its two edges and slim lines that follow her shape down to the point.
    ribs = np.minimum(side, np.abs(side - 0.050 - 0.35 * np.abs(y - 1.14))) - 0.0035
    trim = np.minimum(
        np.minimum(np.abs(above + 0.006), np.abs(below + 0.006)) - 0.008, ribs
    )
    d = np.maximum(np.maximum(skin - 0.012, trim), np.maximum(above, below))
    hips = np.minimum(skirt, skin)
    lean = 0.985 - 0.45 * np.clip(0.13 - side, 0, 1) * (z > 0)
    d = np.minimum(d, np.maximum(hips - 0.019, np.abs(y - lean) - 0.012))
    # A slim pendant with a drop at its end, the edge of the overskirt and a scalloped hem.
    pendant = np.maximum(side - 0.011 - 0.010 * np.cos(y * 90), np.abs(y - 0.76) - 0.17)
    d = np.minimum(d, np.maximum(hips - 0.014, pendant))
    d = np.minimum(d, ball(p, (0, 0.925, 0.142), (0.022, 0.032, 0.016)))
    d = np.minimum(d, np.maximum(skirt - 0.021, np.abs(opening(p) + 0.008) - 0.010))
    turn = np.arctan2(x, z + 0.16)
    scallops = 0.055 + 0.030 * np.abs(np.sin(turn * 9))
    d = np.minimum(d, np.maximum(skirt - 0.018, y - scallops))
    for shoulder, elbow, hand in (LEFT_ARM, RIGHT_ARM):
        elbow, hand, shoulder = np.array(elbow), np.array(hand), np.array(shoulder)
        a, b = elbow + (hand - elbow) * 0.28, elbow + (hand - elbow) * 0.86
        d = np.minimum(d, limb(p, a, b, 0.032, 0.023))
        for end, radius in ((a, 0.038), (b, 0.029)):
            d = melt(d, ball(p, end, (radius, 0.012, radius)), 0.008)
        # Three plates over each other.
        out = (elbow - shoulder) / np.linalg.norm(elbow - shoulder)
        for i in range(3):
            at = shoulder + out * (0.004 + 0.036 * i) + np.array([0, 0.012, 0])
            shell = ball(p, at, np.array([0.048, 0.043, 0.048]) * (1 - 0.13 * i))
            d = np.minimum(d, shell)
    ring = (
        np.hypot(np.hypot(x, z + 0.004) - 0.052, (y - 1.478) * 0.7 - 0.25 * (z - 0.0))
        - 0.010
    )
    return np.minimum(d, ring)


# --- from the field to a mesh ---


def surface(field, low, high, cell, triangles):
    counts = [int(np.ceil((b - a) / cell / BLOCK)) for a, b in zip(low, high)]
    values = np.full([count * BLOCK for count in counts], FAR, np.float32)
    steps = np.arange(BLOCK) * cell
    offsets = np.stack(np.meshgrid(steps, steps, steps, indexing="ij"), axis=-1)
    reach = BLOCK * cell * np.sqrt(3) / 2
    for block in np.ndindex(*counts):
        corner = np.array(low) + np.array(block) * BLOCK * cell
        middle = float(field(np.full((1, 3), corner + BLOCK * cell / 2))[0])
        place = tuple(slice(i * BLOCK, (i + 1) * BLOCK) for i in block)
        # Only blocks the surface can pass through are worked out in full.
        near = abs(middle) < NEAR * reach
        values[place] = field(corner + offsets) if near else middle
    corners, faces, _, _ = marching_cubes(values, 0.0, spacing=(cell,) * 3)
    corners = corners + np.array(low)
    if len(faces) > triangles:
        corners, faces = fast_simplification.simplify(
            corners, faces, 1 - triangles / len(faces)
        )
    mesh = trimesh.Trimesh(corners, faces, process=True)
    if mesh.volume < 0:
        mesh.invert()
    return mesh


def feather(root, way, facing, length, width):
    """One feather: a bent blade with a ridge along its middle."""
    way = way / np.linalg.norm(way)
    across = np.cross(facing, way)
    across /= np.linalg.norm(across)
    up = np.cross(way, across)
    corners, faces = [], []
    steps = 12
    for i in range(steps + 1):
        share = i / steps
        middle = root + way * length * share - up * 0.10 * length * share**2
        half = (
            width * np.sin(np.pi * min(share * 0.9 + 0.12, 1.0)) ** 0.7 * (1 - share**6)
        )
        for offset, rise in ((-1, 0.0), (0, 0.16), (1, 0.0), (0, -0.05)):
            corners.append(
                middle + across * half * offset + up * width * rise * (1 - share)
            )
    for i in range(steps):
        for j in range(4):
            a, b = i * 4 + j, i * 4 + (j + 1) % 4
            faces += [(a, b, a + 4), (b, b + 4, a + 4)]
    mesh = trimesh.Trimesh(corners, faces, process=False)
    mesh.fix_normals()
    return mesh


def wings():
    """Two raised wings of three rows of feathers each, and the golden arm that carries them."""
    pale, golden = [], []
    for side in (-1, 1):
        arm = np.array(
            [
                (0.05, 1.36, -0.11),
                (0.30, 1.62, -0.24),
                (0.56, 1.98, -0.30),
                (0.74, 2.22, -0.28),
                (0.86, 2.30, -0.24),
            ]
        )
        arm = arm * (side, 1, 1)
        along = np.linspace(0, len(arm) - 1, 60)
        path = np.stack(
            [np.interp(along, range(len(arm)), arm[:, axis]) for axis in range(3)],
            axis=1,
        )
        for row, (count, long, wide, back) in enumerate(
            (
                (17, 1.02, 0.062, -0.012),
                (15, 0.58, 0.052, 0.010),
                (13, 0.31, 0.044, 0.030),
            )
        ):
            for i in range(count):
                share = i / (count - 1)
                root = path[int((0.10 + 0.90 * share) * 59)] + np.array([0, 0, back])
                # The outermost point up and out, the innermost hang down.
                angle = np.radians(-82 + 128 * share**1.35)
                way = np.array(
                    [side * np.cos(angle), np.sin(angle), -0.10 + 0.12 * share]
                )
                length = long * (0.55 + 0.60 * np.sin(np.pi * (0.18 + 0.62 * share)))
                blade = feather(
                    root,
                    way,
                    np.array([0, 0, 1.0]),
                    length,
                    wide * (0.85 + 0.3 * share),
                )
                (golden if row == 2 else pale).append(blade)
        for a, b, ra, rb in zip(
            path[:-1],
            path[1:],
            np.linspace(0.034, 0.016, 59),
            np.linspace(0.034, 0.016, 59),
        ):
            golden.append(
                trimesh.creation.capsule(
                    height=np.linalg.norm(b - a), radius=(ra + rb) / 2, count=[8, 8]
                )
            )
            golden[-1].apply_transform(trimesh.geometry.align_vectors([0, 0, 1], b - a))
            golden[-1].apply_translation(a)
    return pale, golden


def crown():
    parts = []
    middle = HEAD + np.array([0, 0.066, -0.006])
    for i in range(11):
        turn = np.pi * (i - 5) / 5.6
        tall = 0.105 - 0.06 * abs(i - 5) / 5
        spike = trimesh.creation.cone(radius=0.0125, height=tall, sections=4)
        spike.apply_transform(
            trimesh.transformations.rotation_matrix(-np.pi / 2, (1, 0, 0))
        )
        spike.apply_transform(trimesh.transformations.rotation_matrix(0.20, (1, 0, 0)))
        spike.apply_translation((0, 0, 0.111))
        spike.apply_transform(trimesh.transformations.rotation_matrix(turn, (0, 1, 0)))
        spike.apply_translation(middle)
        parts.append(spike)
    band = trimesh.creation.torus(
        major_radius=0.111, minor_radius=0.0085, major_sections=64, minor_sections=10
    )
    band.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, (1, 0, 0)))
    band.apply_translation(middle)
    return [*parts, band]


def star():
    """The light she holds: a long crystal crossed by a small one."""
    parts = []
    for size in ((0.030, 0.105, 0.030), (0.075, 0.022, 0.022), (0.022, 0.022, 0.075)):
        crystal = trimesh.creation.icosahedron()
        crystal = trimesh.creation.uv_sphere(count=[3, 4])
        crystal.apply_scale(size)
        crystal.apply_translation(STAR + np.array([0, 0.075, 0]))
        parts.append(crystal)
    return parts


def figure(p):
    """Her body, arms and gown."""
    body = torso(p)
    whole = np.minimum(melt(body, gown(p), 0.03), melt(body, arms(p), 0.03))
    return np.maximum(whole, CUT_BELOW - p[..., 1])


def gold(p):
    return np.maximum(armor(p), CUT_BELOW - p[..., 1])


def taller(mesh):
    """Lengthens her legs: what lies above her hips rises, what lies below is stretched."""
    corners = mesh.vertices.copy()
    corners[:, 1] += LONGER * np.clip(corners[:, 1], 0, HIPS)
    return trimesh.Trimesh(corners, mesh.faces)


# Each part as (its field, the box around it, the size of a cell, the most triangles).
PARTS = {
    "body": (figure, (-0.56, -0.02, -0.80), (0.56, 1.97, 0.45), 0.0065, 50000),
    "head": (face, (-0.12, 1.45, -0.11), (0.12, 1.76, 0.15), 0.0016, 24000),
    "line": (lines, (-0.08, 1.58, 0.05), (0.08, 1.68, 0.14), 0.0009, 3000),
    "lips": (lips, (-0.03, 1.55, 0.09), (0.03, 1.59, 0.13), 0.0007, 1200),
    "hair": (hair, (-1.05, 0.30, -0.45), (0.40, 1.80, 0.20), 0.0042, 45000),
    "cloth": (cloth, (-0.56, -0.02, -0.80), (0.56, 1.45, 0.45), 0.0062, 40000),
    "gold": (gold, (-0.56, -0.02, -0.80), (0.56, 1.80, 0.45), 0.0068, 45000),
}
DRAFT = 1.7  # how much larger the cells of a draft are


def build(name, coarser):
    field, low, high, cell, triangles = PARTS[name]
    return surface(field, low, high, cell * coarser, triangles)


def main():
    coarser = DRAFT if "draft" in sys.argv else 1.0
    with ProcessPoolExecutor(WORKERS) as workers:
        jobs = {name: workers.submit(build, name, coarser) for name in PARTS}
        built = {name: job.result() for name, job in jobs.items()}
    pale, golden = wings()
    surfaces = {
        "stone": trimesh.util.concatenate([built["body"], built["head"], *pale]),
        "hair": built["hair"],
        "line": built["line"],
        "lips": built["lips"],
        "cloth": built["cloth"],
        "gold": trimesh.util.concatenate([built["gold"], *golden, *crown()]),
        "light": trimesh.util.concatenate(star()),
    }
    scene = trimesh.Scene()
    for name, mesh in surfaces.items():
        mesh = taller(mesh)
        part = trimesh.Trimesh(
            mesh.vertices, mesh.faces, vertex_normals=mesh.vertex_normals
        )
        scene.add_geometry(part, name, name)
        print(name, len(mesh.faces))
    TARGET.write_bytes(scene.export(file_type="glb", include_normals=True))


if __name__ == "__main__":
    main()
