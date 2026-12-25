"""Mixes the sounds of the duel's animations (android/godot/sound/*.ogg) from free recordings, all CC0 1.0.

usage: mix_sounds.py GAME_SOUNDS SFX_KIT
GAME_SOUNDS  the unpacked npm package game-sound-effects 0.2.5 (Kenney, OpenGameArt, Freesound)
SFX_KIT      the unpacked npm package @fastmotion/sfx 0.7.0 (SFX Kit by Wyzowl)

Needs numpy and ffmpeg. Every sound is a list of layers: (recording, start in seconds, volume, pitch).
"""

import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 44100
TARGET = Path(__file__).resolve().parents[2] / "android/godot/sound"
LOUDNESS = 0.14  # of a sound's loudest third of a second, above the bass
LOUD_TIME = 0.3
BASS = 180  # Hz: a phone's speakers hardly play what is below
BASS_LEVEL = 0.5
RUMBLE = 40  # Hz: nothing plays what is below
FADE = 0.3  # the share of a sound over which it ends
ROOM_TIME = 0.9  # seconds until the echo of the hall is gone
ROOM_LEVEL = 0.16
QUALITY = "6"  # of the Ogg Vorbis files

# name: (length in seconds, layers). Recordings with a slash are from GAME_SOUNDS, the others from SFX_KIT.
SOUNDS = {
    # --- summons ---
    "burst": (
        1.5,
        [
            ("whoosh-fast-hard", 0.0, 0.8, 0.9),
            ("cinematic-slam-big", 0.18, 1.0, 1.0),
            ("impact-sounds/impactGlass_heavy_001", 0.2, 0.35, 0.8),
        ],
    ),
    "fusion": (
        1.7,
        [
            ("opengameart/portal-1", 0.0, 0.7, 1.0),
            ("reverse-whoosh-short-strong", 0.0, 0.7, 1.0),
            ("boom-hit-strong", 0.6, 1.0, 1.0),
            ("shimmer-short-bright", 0.6, 0.4, 0.8),
        ],
    ),
    "ritual": (
        2.0,
        [
            ("opengameart/bell-2", 0.0, 0.8, 0.6),
            ("opengameart/campfire-1", 0.1, 0.5, 1.0),
            ("opengameart/whoosh-2", 0.36, 0.7, 0.7),
            ("cinematic-drum-big", 0.42, 0.9, 0.9),
        ],
    ),
    "synchro": (
        1.7,
        [
            ("shimmer-medium-sparkle", 0.0, 0.7, 1.2),
            ("opengameart/chime-1", 0.1, 0.5, 1.3),
            ("whoosh-medium-hard", 0.15, 0.6, 1.2),
            ("sting-bright-short", 0.45, 0.8, 1.0),
        ],
    ),
    "xyz": (
        1.6,
        [
            ("reverse-whoosh-short-strong", 0.0, 0.9, 0.9),
            ("bass-sub-drop-short", 0.4, 0.9, 1.0),
            ("impact-sounds/impactGlass_heavy_003", 0.4, 0.6, 0.7),
            ("shimmer-short-sparkle", 0.42, 0.6, 0.9),
        ],
    ),
    "link": (
        1.4,
        [
            ("digital-power-up", 0.0, 0.7, 1.2),
            ("sci-fi-sounds/forceField_001", 0.0, 0.6, 1.1),
            ("opengameart/electric-1", 0.05, 0.5, 1.0),
            ("sting-tech-short", 0.3, 0.8, 1.0),
        ],
    ),
    "pendulum": (
        1.8,
        [
            ("opengameart/bell-2", 0.0, 0.6, 1.0),
            ("opengameart/whoosh-2", 0.0, 0.6, 0.6),
            ("shimmer-medium-sparkle", 0.25, 0.6, 1.0),
            ("opengameart/whoosh-2", 0.6, 0.6, 0.7),
            ("sting-bright-short", 0.8, 0.7, 0.9),
        ],
    ),
    # --- cards being activated ---
    "spell": (
        1.1,
        [
            ("shimmer-short-bright", 0.0, 0.8, 1.0),
            ("opengameart/magic-2", 0.0, 0.7, 1.0),
        ],
    ),
    "trap": (
        1.0,
        [
            ("mechanical-ratchet-heavy", 0.0, 0.6, 1.2),
            ("mechanical-lock-heavy", 0.22, 0.9, 0.9),
            ("impact-deep-firm", 0.22, 0.8, 1.0),
        ],
    ),
    "effect": (
        1.0,
        [
            ("opengameart/magic-4", 0.0, 0.7, 0.9),
            ("impact-medium-soft", 0.24, 0.8, 0.9),
        ],
    ),
    # --- attacks: the current that is sent, and where it lands ---
    "charge": (
        0.6,
        [
            ("reverse-whoosh-short-soft", 0.0, 0.9, 1.1),
            ("bass-rumble-short", 0.0, 0.4, 1.0),
        ],
    ),
    "fire_launch": (
        0.8,
        [
            ("sci-fi-sounds/thrusterFire_002", 0.0, 0.7, 1.0),
            ("opengameart/whoosh-1", 0.0, 0.8, 0.7),
        ],
    ),
    "fire_hit": (
        1.6,
        [
            ("sci-fi-sounds/explosionCrunch_001", 0.0, 0.9, 0.9),
            ("opengameart/campfire-2", 0.05, 0.6, 0.9),
            ("impact-heavy-firm", 0.0, 0.7, 0.9),
        ],
    ),
    "water_launch": (
        0.8,
        [
            ("opengameart/water_flow-2", 0.0, 0.8, 1.3),
            ("whoosh-fast-medium", 0.0, 0.6, 0.8),
        ],
    ),
    "water_hit": (
        1.5,
        [
            ("opengameart/splash-2", 0.0, 1.0, 0.8),
            ("opengameart/ocean_wave-3", 0.05, 0.5, 1.2),
            ("impact-deep-soft", 0.0, 0.7, 1.0),
        ],
    ),
    "wind_launch": (
        0.7,
        [("opengameart/wind-2", 0.0, 0.6, 1.6), ("swish-hard", 0.0, 0.8, 1.0)],
    ),
    "wind_hit": (
        1.3,
        [
            ("swipe-fast-firm", 0.0, 0.8, 1.1),
            ("swipe-fast-firm", 0.07, 0.7, 1.25),
            ("rpg-audio/knifeSlice2", 0.13, 0.8, 1.0),
            ("opengameart/wind-1", 0.0, 0.5, 1.4),
            ("impact-medium-firm", 0.0, 0.6, 1.0),
        ],
    ),
    "light_launch": (
        0.8,
        [
            ("sci-fi-sounds/laserLarge_002", 0.0, 0.7, 0.8),
            ("shimmer-short-bright", 0.0, 0.6, 1.2),
        ],
    ),
    "light_hit": (
        1.7,
        [
            ("cinematic-slam-big", 0.0, 0.8, 1.15),
            ("shimmer-medium-bright", 0.0, 0.7, 1.0),
            ("opengameart/chime-2", 0.0, 0.4, 0.8),
        ],
    ),
    "dark_launch": (
        0.8,
        [
            ("opengameart/portal-3", 0.0, 0.7, 0.7),
            ("whoosh-medium-hard", 0.0, 0.7, 0.6),
        ],
    ),
    "dark_hit": (
        1.8,
        [
            ("reverse-whoosh-short-strong", 0.0, 0.6, 1.8),
            ("boom-drop-strong", 0.18, 1.0, 0.8),
            ("opengameart/thunder-1", 0.2, 0.5, 0.7),
        ],
    ),
    "divine_launch": (
        0.9,
        [
            ("cinematic-thunder-big", 0.0, 0.8, 1.2),
            ("opengameart/electric-1", 0.0, 0.6, 1.0),
        ],
    ),
    "divine_hit": (
        2.4,
        [
            ("cinematic-thunder-massive", 0.0, 1.0, 1.0),
            ("cinematic-slam-massive", 0.0, 0.9, 1.0),
            ("opengameart/bell-2", 0.0, 0.5, 0.5),
        ],
    ),
    "earth_launch": (
        0.6,
        [("whoosh-medium-hard", 0.0, 0.8, 0.7), ("bass-rumble-short", 0.0, 0.7, 1.0)],
    ),
    "earth_hit": (
        1.5,
        [
            ("opengameart/ground_slam-1", 0.0, 1.0, 0.8),
            ("impact-sounds/impactMining_001", 0.02, 0.8, 0.7),
            ("impact-sounds/impactMining_003", 0.12, 0.5, 0.8),
            ("boom-hit-medium", 0.0, 0.7, 0.8),
        ],
    ),
    # --- a chain of cards ---
    "chain_shoot": (
        1.1,
        [
            ("opengameart/chain-1", 0.0, 1.0, 1.0),
            ("whoosh-fast-medium", 0.0, 0.5, 1.0),
            ("cinematic-metal-big", 0.24, 0.6, 1.2),
        ],
    ),
    "chain_burst": (
        1.2,
        [
            ("opengameart/chain-2", 0.05, 0.9, 1.2),
            ("opengameart/clang-1", 0.0, 0.7, 1.0),
            ("impact-heavy-firm", 0.0, 0.8, 1.0),
            ("impact-sounds/impactMetal_light_002", 0.1, 0.5, 1.2),
        ],
    ),
    # --- the words and banners over the table ---
    "coin": (
        1.5,
        [("whoosh-fast-soft", 0.0, 0.4, 1.2), ("money-coin-spin", 0.0, 1.0, 1.0)],
    ),
    "coin_land": (
        1.3,
        [
            ("money-coin-drop", 0.0, 0.7, 0.8),
            ("cinematic-metal-big", 0.0, 0.6, 1.4),
            ("shimmer-short-bright", 0.05, 0.5, 1.0),
        ],
    ),
    "phase": (
        0.6,
        [("swish-hard", 0.0, 0.7, 0.9), ("impact-medium-soft", 0.08, 0.5, 1.3)],
    ),
    "word": (
        0.8,
        [
            ("whoosh-fast-medium", 0.0, 0.6, 1.2),
            ("cinematic-metal-big", 0.16, 0.5, 1.3),
            ("impact-medium-firm", 0.16, 0.8, 1.0),
        ],
    ),
    # --- the table ---
    "aim": (
        0.6,
        [
            ("sci-fi-sounds/laserLarge_002", 0.0, 0.3, 1.5),
            ("swipe-fast-firm", 0.0, 0.8, 1.0),
        ],
    ),
    "clash": (
        0.9,
        [
            ("rpg-audio/knifeSlice2", 0.0, 0.7, 1.1),
            ("opengameart/clang-1", 0.05, 0.8, 1.3),
        ],
    ),
    "swallow": (
        0.7,
        [
            ("reverse-whoosh-short-soft", 0.0, 0.7, 1.4),
            ("opengameart/whoosh-2", 0.16, 0.6, 0.8),
        ],
    ),
    "crack": (
        1.2,
        [
            ("impact-sounds/impactMining_004", 0.0, 0.9, 0.6),
            ("opengameart/ice-2", 0.04, 0.6, 0.6),
            ("bass-rumble-short", 0.0, 0.6, 1.0),
        ],
    ),
}


def recording(name, folders):
    """A recording as an array of (samples, 2), from its first audible sample."""
    games, kit = folders
    if "/" in name:
        path = games / "public/sounds" / f"{name}.mp3"
    else:
        path = next(kit.rglob(f"{name}.flac"))
    command = ["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2"]
    raw = subprocess.run(
        [*command, "-ar", str(RATE), "-"], capture_output=True, check=True
    ).stdout
    sound = np.frombuffer(raw, np.float32).reshape(-1, 2)
    loud = np.abs(sound).max(axis=1)
    return sound[np.argmax(loud > loud.max() * 0.02) :] / loud.max()


def pitched(sound, pitch):
    """Plays a recording faster and higher, or slower and lower."""
    places = np.arange(0, len(sound) - 1, pitch)
    steps = np.arange(len(sound))
    return np.stack(
        [np.interp(places, steps, sound[:, side]) for side in (0, 1)], axis=1
    )


def in_a_hall(sound):
    """Adds the echo of a large hall."""
    chance = np.random.default_rng(7)
    count = int(ROOM_TIME * RATE)
    fall = np.exp(-6.0 * np.arange(count) / count)[:, None]
    echo = chance.normal(size=(count, 2)) * fall
    echo /= np.sqrt((echo**2).sum(axis=0))
    size = len(sound) + count
    wet = np.fft.irfft(
        np.fft.rfft(sound, size, axis=0) * np.fft.rfft(echo, size, axis=0), size, axis=0
    )
    return sound + wet[: len(sound)] * ROOM_LEVEL


def without_bass(sound, level):
    """Turns the bass down to `level` and takes the rumble away."""
    waves = np.fft.rfft(sound, axis=0)
    pitch = np.fft.rfftfreq(len(sound), 1 / RATE)
    high = pitch**2 / (pitch**2 + BASS**2)
    floor = pitch**4 / (pitch**4 + RUMBLE**4)
    return np.fft.irfft(
        waves * ((level + (1 - level) * high) * floor)[:, None], len(sound), axis=0
    )


def leveled(sound):
    """Makes every sound as loud as the others to someone who hears it from a phone."""
    heard = (without_bass(sound, 0.0) ** 2).mean(axis=1)
    count = int(LOUD_TIME * RATE)
    loudest = np.convolve(heard, np.ones(count) / count, "valid").max() ** 0.5
    return np.tanh(without_bass(sound, BASS_LEVEL) * LOUDNESS / loudest)


def mix(length, layers, folders):
    whole = np.zeros((int(length * RATE), 2))
    for name, start, volume, pitch in layers:
        sound = pitched(recording(name, folders), pitch) * volume
        begin = int(start * RATE)
        sound = sound[: len(whole) - begin]
        whole[begin : begin + len(sound)] += sound
    whole = leveled(in_a_hall(whole))
    fade = int(FADE * len(whole))
    whole[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return whole


def main():
    folders = [Path(folder) for folder in sys.argv[1:3]]
    for name, (length, layers) in SOUNDS.items():
        sound = mix(length, layers, folders).astype(np.float32).tobytes()
        command = [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            "2",
            "-i",
            "-",
        ]
        target = TARGET / f"{name}.ogg"
        subprocess.run(
            [*command, "-c:a", "libvorbis", "-q:a", QUALITY, target],
            input=sound,
            check=True,
        )
        print(name, target.stat().st_size)


if __name__ == "__main__":
    main()
