"""Plays the notes of music_scores.py with sampled instruments and mixes them into the loops of the Godot app
(android/godot/sound/music_*.ogg; the layer "full" of a piece ends in _full.ogg and runs in step with it).

usage: compose_music.py [NAME ...]

Needs numpy, mido, ffmpeg and FluidSynth with the sound font MuseScore_General (Debian: fluidsynth,
musescore-general-soundfont-lossless; MIT licence, parts CC0). Each part is played twice in a row and the second pass is
kept, so that what rings over the end of the loop is heard at its beginning.
"""

import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import mido
import numpy as np

from compose_ambience import RATE, TARGET, shaped
from music_scores import BAR, SONGS

FONT = "/usr/share/sounds/sf2/MuseScore_General_Full.sf2"
TICKS = 480  # of a beat
DRUM_BANK, DRUM_CHANNEL = 128, 9
BANK_SELECT = 0
# No player is a machine: how far notes stray in time (beats) and strength (of 127).
STRAY_TIME, STRAY_STRENGTH = 0.008, 5
PLAYERS = 3  # at once
HALL_TIME = 2.6  # seconds
HALL_DELAY = 0.022
HALL_BRIGHT = 3200  # Hz, above which the echo fades
RUMBLE = 32  # Hz, below which nothing is worth its room
LEVEL = 0.17
PEAK = 0.89
QUALITY = "6"  # of the Ogg Vorbis files


def write_midi(part, song, path, chance):
    """The part twice in a row."""
    drums = part.program[0] == DRUM_BANK
    channel = DRUM_CHANNEL if drums else 0
    events = []
    for start, length, note, strength in part.notes:
        for turn in range(2):
            at = max(0.0, start + turn * song.bars * BAR + chance.normal() * STRAY_TIME)
            force = int(
                np.clip(strength * 127 + chance.normal() * STRAY_STRENGTH, 1, 127)
            )
            events.append((at, 1, "note_on", note, force))
            events.append((at + length, 0, "note_off", note, 0))
    track = mido.MidiTrack(
        [
            mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(song.tempo)),
            mido.Message(
                "control_change",
                channel=channel,
                control=BANK_SELECT,
                value=0 if drums else part.program[0],
            ),
            mido.Message("program_change", channel=channel, program=part.program[1]),
        ]
    )
    now = 0
    for at, _, kind, note, force in sorted(events):
        tick = round(at * TICKS)
        track.append(
            mido.Message(
                kind, channel=channel, note=note, velocity=force, time=tick - now
            )
        )
        now = tick
    mido.MidiFile(tracks=[track], ticks_per_beat=TICKS).save(path)


def play(part, song, seed):
    """The sound of a part over one loop."""
    count = round(song.bars * BAR * 60 / song.tempo * RATE)
    with tempfile.TemporaryDirectory() as folder:
        notes = Path(folder) / "part.mid"
        write_midi(part, song, notes, np.random.default_rng(seed))
        # fmt: off
        command = [
            "fluidsynth", "-ni", "-q", "-R", "0", "-C", "0", "-g", "0.5", "-r", str(RATE),
            "-o", "synth.midi-bank-select=gs", "-O", "float", "-T", "raw", "-F", f"{folder}/part.raw", FONT, notes,
        ]
        # fmt: on
        subprocess.run(command, check=True, capture_output=True)
        sound = np.fromfile(f"{folder}/part.raw", np.float32).reshape(-1, 2)
    sound = np.pad(sound, ((0, max(0, 2 * count - len(sound))), (0, 0)))
    return sound[count : 2 * count].astype(float)


def loudness(sound):
    """How loud a part is while it plays: its silences do not count."""
    blocks = sound[: len(sound) // RATE * RATE].reshape(-1, RATE, 2)
    power = (blocks**2).mean(axis=(1, 2))
    return np.sqrt(power[power > power.max() * 0.02].mean())


def placed(sound, part):
    """A part at its loudness and its place between left and right."""
    sound = sound * 10 ** (part.level / 20) / loudness(sound)
    angle = (part.side + 1) * np.pi / 4
    return sound * np.sqrt(2) * np.array([np.cos(angle), np.sin(angle)])


def hall(sound):
    """The echo of a large hall around the loop."""
    chance = np.random.default_rng(5)
    count = int(HALL_TIME * RATE)
    fade = np.exp(-6.9 * np.arange(count) / count)[:, None]
    echo = np.zeros_like(sound)
    echo[int(HALL_DELAY * RATE) :][:count] = chance.normal(size=(count, 2)) * fade
    echo = shaped(echo, lambda f: f / (f + 180) / (1 + (f / HALL_BRIGHT) ** 2))
    echo /= np.sqrt((echo**2).sum(axis=0))
    return np.fft.irfft(
        np.fft.rfft(sound, axis=0) * np.fft.rfft(echo, axis=0), len(sound), axis=0
    )


def compose(song):
    """The song's layers, each as one loop of sound."""
    with ThreadPoolExecutor(PLAYERS) as players:
        sounds = list(
            players.map(
                lambda entry: placed(play(entry[1], song, entry[0]), entry[1]),
                enumerate(song.parts),
            )
        )
    layers = {}
    for layer in dict.fromkeys(part.layer for part in song.parts):
        own = [(p, s) for p, s in zip(song.parts, sounds) if p.layer == layer]
        dry = sum(sound for _, sound in own)
        wet = hall(sum(sound * part.room for part, sound in own))
        layers[layer] = shaped(dry + wet, lambda f: f**2 / (f**2 + RUMBLE**2))
    # Both layers together have the loudness; a soft bend instead of a hard edge keeps the drums' peaks.
    gain = LEVEL / np.sqrt((sum(layers.values()) ** 2).mean())
    return {name: PEAK * np.tanh(sound * gain / PEAK) for name, sound in layers.items()}


def write(name, sound):
    # fmt: off
    command = [
        "ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
        "-c:a", "libvorbis", "-q:a", QUALITY, TARGET / f"{name}.ogg",
    ]
    # fmt: on
    subprocess.run(command, input=sound.astype(np.float32).tobytes(), check=True)
    level = 20 * np.log10(np.sqrt((sound**2).mean()))
    print(name, f"{len(sound) / RATE:.1f} s, level {level:.1f} dB")


def main():
    for name in sys.argv[1:] or SONGS:
        for layer, sound in compose(SONGS[name]()).items():
            write(name if layer == "base" else f"{name}_{layer}", sound)


if __name__ == "__main__":
    main()
