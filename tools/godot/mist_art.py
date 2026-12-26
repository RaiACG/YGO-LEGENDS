"""The mist inside the Celestial Sanctum's enamel and the wear of its gold (sanctum_board.gdshader), as one picture that
repeats in both directions. Baked, as working noise out for every point of the display would heat a phone.

    python tools/godot/mist_art.py

Writes android/godot/art/sanctum/mist.webp: red are wide clouds, green are thin veils, blue is brushed metal.
"""

from pathlib import Path

import numpy as np
from PIL import Image

TARGET = Path(__file__).resolve().parents[2] / "android/godot/art/sanctum/mist.webp"
SIZE = 1024
SEED = 7
CLOUD_SLOPE = 1.75  # the higher, the fewer small shapes
VEIL_SLOPE = 1.45
METAL_SLOPE = 0.9
METAL_STRETCH = 7
WARP = 90  # points the clouds push the veils aside


def noise(rng, slope: float, stretch: float = 1.0):
    """Clouds of all sizes from 0 to 1 that repeat; `stretch` draws them out sideways."""
    waves = np.fft.fft2(rng.standard_normal((SIZE, SIZE)))
    down, along = np.meshgrid(*[np.fft.fftfreq(SIZE) * SIZE] * 2, indexing="ij")
    far = np.hypot(down, along * stretch)
    far[0, 0] = 1
    waves *= far**-slope
    waves[0, 0] = 0
    field = np.fft.ifft2(waves).real
    # By rank, so that every shade covers the same share of the picture.
    ranks = field.ravel().argsort().argsort().reshape(field.shape)
    return ranks / ranks.size


def veils(clouds, rng):
    """Bright folds where two layers of cloud meet, bent by `clouds`."""
    folds = 1 - np.abs(noise(rng, VEIL_SLOPE) * 2 - 1)
    down, along = np.indices(folds.shape)
    push = (clouds * WARP).astype(int)
    return folds[(down + push) % SIZE, (along - push) % SIZE] ** 3


def main() -> None:
    rng = np.random.default_rng(SEED)
    clouds = noise(rng, CLOUD_SLOPE)
    layers = [clouds, veils(clouds, rng), noise(rng, METAL_SLOPE, METAL_STRETCH)]
    pixels = np.rint(np.dstack(layers) * 255).astype(np.uint8)
    Image.fromarray(pixels).save(TARGET, quality=92, method=6)


if __name__ == "__main__":
    main()
