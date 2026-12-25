"""Paints the sky of the Celestial Sanctum (android/godot/art/sanctum): the panorama and the sea of clouds below.

usage: sanctum_sky.py

Needs numpy and Pillow. Clouds are heaps of round billows, large ones covered with ever smaller ones, lit from one side in
a few clear tones, as an anime background painter would lay them on.
"""

import numpy as np
from PIL import Image
from sanctum_board import TARGET, blurred, noise, save, step

SKY_SIZE = (4096, 2048)
SEA_SIDE = 1536
SEED = 5
# From shade to light.
CLOUD_TONES = np.array(
    [
        [0.13, 0.1, 0.4],
        [0.3, 0.2, 0.66],
        [0.62, 0.4, 0.86],
        [1.0, 0.72, 0.86],
        [1.0, 0.94, 0.9],
    ]
)
CLOUD_STEPS = [0.0, 0.3, 0.55, 0.8, 1.0]
# The clear sky from the zenith to the horizon.
SKY_TONES = np.array(
    [
        [0.03, 0.03, 0.16],
        [0.1, 0.08, 0.38],
        [0.32, 0.18, 0.66],
        [0.86, 0.44, 0.78],
        [1.0, 0.76, 0.76],
    ]
)
SKY_STEPS = [0.0, 0.4, 0.68, 0.9, 1.0]
LIGHT = np.array([-0.45, -0.65, 0.61])  # right, down, towards the eye
STARS = 2600
MOON = (0.5, 0.2, 105)  # its place as a share of the panorama, and its radius in pixels


def toned(value, tones, steps):
    return np.stack([np.interp(value, steps, tones[:, i]) for i in range(3)], axis=-1)


def billows(shape, heaps, seed):
    """The height of heaped clouds over a picture that repeats sideways and downwards. `heaps`: [x, y, radius]."""
    chance = np.random.default_rng(seed)
    height = np.zeros(shape, np.float32)

    def add(x, y, radius, base):
        reach = int(radius) + 1
        rows = np.arange(int(y) - reach, int(y) + reach + 1)
        columns = np.arange(int(x) - reach, int(x) + reach + 1)
        far = (columns[None] - x) ** 2 + (rows[:, None] - y) ** 2
        dome = base + np.sqrt(np.maximum(radius**2 - far, 0))
        part = np.ix_(rows % shape[0], columns % shape[1])
        height[part] = np.where(
            far < radius**2, np.maximum(height[part], dome), height[part]
        )

    def heap(x, y, radius, base, depth):
        add(x, y, radius, base)
        if depth == 0 or radius < 14:
            return
        for _ in range(9):
            turn, far = chance.random() * 2 * np.pi, radius * chance.uniform(0.4, 0.85)
            rise = base + np.sqrt(radius**2 - far**2) * 0.75
            heap(
                x + np.cos(turn) * far,
                y + np.sin(turn) * far,
                radius * chance.uniform(0.4, 0.62),
                rise,
                depth - 1,
            )

    for x, y, radius in heaps:
        heap(x, y, radius, 0.0, 2)
    return height


def lit(height, softness):
    """How much light falls on a cloud, from 0 to 1, with a little light in its hollows."""
    # Mostly the large forms, so that the billows melt into one another.
    smooth = 0.3 * blurred(height, softness) + 0.7 * blurred(height, softness * 5)
    down, right = np.gradient(smooth)
    normal = np.stack([-right, -down, np.ones_like(right)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    hollow = np.clip((smooth - blurred(height, 26)) / 40, -0.5, 0.5)
    return np.clip(0.42 + 0.42 * (normal @ LIGHT) + 0.5 * hollow, 0, 1)


def paint_sea():
    """A tile of the cloud sea, seen from above."""
    chance = np.random.default_rng(SEED)
    side = SEA_SIDE
    heaps = [(*(chance.random(2) * side), chance.uniform(70, 190)) for _ in range(46)]
    height = billows((side, side), heaps, SEED)
    color = toned(lit(height, 1.6), CLOUD_TONES, CLOUD_STEPS)
    # Low clouds sink into the violet depth.
    deep = step(130, 10, blurred(height, 5))[..., None] * 0.85
    save("cloud_sea", color * (1 - deep) + CLOUD_TONES[0] * 0.8 * deep)


def paint_sky():
    width, tall = SKY_SIZE
    level = np.linspace(0, 1, tall)[:, None] * np.ones(width)
    shape = level.shape
    # Above the horizon the sky, below it its mirror image, darker.
    rise = np.where(level < 0.5, level * 2, 2 - level * 2)
    wisps = noise(shape, 1.5, SEED, 2)
    sky = toned(np.clip(rise + 0.07 * wisps, 0, 1), SKY_TONES, SKY_STEPS)
    glow = step(0.1, 0.9, noise(shape, 1.7, SEED + 1, 2)) * step(0.95, 0.4, rise)
    sky += glow[..., None] * np.array([0.34, 0.12, 0.5])
    chance = np.random.default_rng(SEED)
    stars = np.zeros(shape)
    rows = (chance.random(STARS) ** 1.4 * tall * 0.42).astype(int)
    stars[rows, chance.integers(0, width, STARS)] = chance.random(STARS) ** 3 * 14
    sky += blurred(stars, 1.0)[..., None]
    y, x = np.mgrid[0:tall, 0:width]
    far = np.hypot(x - MOON[0] * width, y - MOON[1] * tall)
    sky += (np.exp(-far / 260) * 0.4)[..., None] * np.array([0.8, 0.7, 1.0])
    disc = step(MOON[2] + 1.5, MOON[2] - 1.5, far)[..., None]
    sky = sky * (1 - disc) + disc * np.array([1.0, 0.95, 0.9])
    # Banks of clouds stand along the horizon, the nearer ones lower and larger.
    for bank, (line, size, count, haze) in enumerate(
        ((0.475, 60, 60, 0.45), (0.505, 105, 46, 0.15))
    ):
        places = np.random.default_rng(SEED + 7 + bank)
        heaps = [
            (
                places.random() * width,
                tall * line + places.normal(0, size * 0.35),
                size * places.uniform(0.6, 1.5),
            )
            for _ in range(count)
        ]
        height = billows(shape, heaps, SEED + bank)
        color = toned(lit(height, 1.2), CLOUD_TONES, CLOUD_STEPS)
        color = color * (1 - haze) + SKY_TONES[3] * haze
        cover = step(0, 6, blurred(height, 0.8))[..., None]
        sky = sky * (1 - cover) + color * cover
    # The depth below is a calm violet: the sea of clouds lies over it.
    below = step(0.5, 0.58, level)[..., None]
    save("sky", sky * (1 - below) + CLOUD_TONES[1] * 0.8 * below)


if __name__ == "__main__":
    paint_sea()
    paint_sky()
