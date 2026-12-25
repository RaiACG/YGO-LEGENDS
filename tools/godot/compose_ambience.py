"""Composes what is heard in each arena (android/godot/sound/ambience_*.ogg): an original, calm piece that loops.

usage: compose_ambience.py

Needs numpy and ffmpeg. Everything is computed here, nothing is recorded: slow chords of soft voices, a deep ground
tone, sparse bells and wind. All of it runs around the end of the loop, so that no seam is heard.
"""

import subprocess
from pathlib import Path

import numpy as np

RATE = 44100
TARGET = Path(__file__).resolve().parents[2] / "android/godot/sound"
BAR = 8.0  # seconds a chord lasts
LEVEL = 0.12
PEAK = 0.7
QUALITY = "4"  # of the Ogg Vorbis files
VOICES = 5  # that sing each note, a little apart
BELL_PARTIALS = ((1.0, 1.0), (2.76, 0.45), (5.40, 0.18))
ROOM_TIME = 3.5  # seconds until the echo is gone

# Each piece: chords in half tones from A2, the notes of its bells, how much wind there is and how bright it is.
PIECES = {
    "ambience_sanctum": {
        "chords": (
            (0, 7, 12, 15, 19),
            (-4, 8, 12, 15, 20),
            (3, 10, 15, 19, 22),
            (-2, 5, 10, 14, 17),
        ),
        "bells": (24, 27, 31, 34, 36, 39),
        "wind": 0.30,
        "bright": 1700,
    },
    "ambience_space": {
        "chords": ((0, 7, 14, 19), (-5, 7, 14, 17), (-2, 5, 12, 19), (-5, 2, 12, 16)),
        "bells": (31, 36, 38, 43),
        "wind": 0.18,
        "bright": 1000,
    },
}


def tone(half_tones):
    return 110.0 * 2 ** (half_tones / 12)


def around(sound, start, piece):
    """Adds a sound to the loop; what runs over its end begins it."""
    places = (np.arange(len(sound)) + int(start * RATE)) % len(piece)
    np.add.at(piece, places, sound)


def swell(count):
    """A slow rise and fall, so that one chord melts into the next."""
    return np.sin(np.pi * np.arange(count) / count) ** 1.2


def voices(note, seconds, chance):
    """A few soft voices that sing the same note, spread between the ears."""
    time = np.arange(int(seconds * RATE)) / RATE
    sound = np.zeros((len(time), 2))
    for _ in range(VOICES):
        pitch = tone(note) * (1 + chance.normal() * 0.0022)
        sway = 0.0016 * np.sin(
            2 * np.pi * chance.uniform(0.08, 0.25) * time + chance.uniform(0, 6.3)
        )
        phase = 2 * np.pi * pitch * (time + sway / 10) + chance.uniform(0, 6.3)
        wave = sum(np.sin(phase * k) / k**1.9 for k in range(1, 6))
        side = chance.uniform(0.25, 0.75)
        sound += wave[:, None] * np.sqrt([1 - side, side])
    return sound * swell(len(time))[:, None] / VOICES


def bell(note, chance):
    time = np.arange(int(4.0 * RATE)) / RATE
    wave = sum(
        level
        * np.sin(2 * np.pi * tone(note) * ratio * time)
        * np.exp(-time * (1.1 + ratio * 0.7))
        for ratio, level in BELL_PARTIALS
    )
    side = chance.uniform(0.15, 0.85)
    return wave[:, None] * np.sqrt([1 - side, side]) * chance.uniform(0.4, 1.0)


def shaped(sound, curve):
    """Turns each pitch up or down; it wraps around, like the loop."""
    waves = np.fft.rfft(sound, axis=0)
    return np.fft.irfft(
        waves * curve(np.fft.rfftfreq(len(sound), 1 / RATE))[:, None],
        len(sound),
        axis=0,
    )


def wind(count, chance):
    """Air that swells and falls, always at the same places of the loop."""
    noise = shaped(
        chance.normal(size=(count, 2)), lambda f: np.exp(-(((f - 420) / 260) ** 2))
    )
    turn = 2 * np.pi * np.arange(count) / count
    gusts = 0.55 + 0.25 * np.sin(3 * turn + 1) + 0.20 * np.sin(7 * turn)
    return noise / np.abs(noise).max() * gusts[:, None]


def in_a_hall(sound, chance):
    """The echo of a hall without walls, which also runs around the loop."""
    count = int(ROOM_TIME * RATE)
    echo = np.zeros_like(sound)
    echo[:count] = (
        chance.normal(size=(count, 2))
        * np.exp(-6.0 * np.arange(count) / count)[:, None]
    )
    echo /= np.sqrt((echo**2).sum(axis=0))
    wet = np.fft.irfft(
        np.fft.rfft(sound, axis=0) * np.fft.rfft(echo, axis=0), len(sound), axis=0
    )
    return sound + 0.55 * wet


def compose(piece):
    chance = np.random.default_rng(11)
    chords = piece["chords"] * 2
    count = int(BAR * len(chords) * RATE)
    song, bells = np.zeros((count, 2)), np.zeros((count, 2))
    for bar, chord in enumerate(chords):
        for note in chord:
            around(voices(note, BAR * 1.7, chance) / len(chord), bar * BAR, song)
        around(voices(chord[0] - 12, BAR * 1.5, chance) * 0.35, bar * BAR, song)
        for _ in range(chance.integers(1, 4)):
            start = bar * BAR + chance.integers(0, 8) * BAR / 8
            around(bell(chance.choice(piece["bells"]), chance) * 0.07, start, bells)
    song = shaped(song, lambda f: 1 / (1 + (f / piece["bright"]) ** 2))
    sound = in_a_hall(song + bells, chance) + wind(count, chance) * piece["wind"] * 0.35
    sound = shaped(sound, lambda f: f**2 / (f**2 + 55**2))
    sound *= LEVEL / np.sqrt((sound**2).mean())
    return sound * min(1.0, PEAK / np.abs(sound).max())


def main():
    for name, piece in PIECES.items():
        sound = compose(piece).astype(np.float32)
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
        ]
        target = TARGET / f"{name}.ogg"
        subprocess.run(
            [*command, "-i", "-", "-c:a", "libvorbis", "-q:a", QUALITY, target],
            input=sound.tobytes(),
            check=True,
        )
        seam = np.abs(sound[0] - sound[-1]).max()
        print(
            name,
            f"{len(sound) / RATE:.0f} s, peak {np.abs(sound).max():.2f}, seam {seam:.4f}",
        )


if __name__ == "__main__":
    main()
