"""The original music of the Godot app as notes; compose_music.py plays and mixes it.

A melody is written as "D5:3 F5:1 -:4": pitch and length in eighths, "-" is a rest and "|" only separates bars. A chord
is written as its bass and its notes. Every piece is a loop. Its parts belong to a layer: "base" is always heard, "full"
joins in when the duel gets tense.
"""

from dataclasses import dataclass, field

EIGHTH = 0.5  # beats
BAR = 4.0  # beats
STEPS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
SHIFTS = {"#": 1, "b": -1}
# Drums of the General MIDI kits.
KICK, SNARE, HAT, CRASH, RIDE = 36, 38, 42, 49, 51
TAIKO, TAIKO_HIGH = 40, 52


@dataclass
class Part:
    """What one instrument plays: notes as (start, length, pitch, strength), times in beats, strength 0 to 1."""

    name: str
    program: tuple  # bank and number in the sound font
    level: float  # dB, loudness of the part among the others
    side: float = 0.0  # -1 left to 1 right
    room: float = 0.3  # share of the hall's echo
    layer: str = "base"
    notes: list = field(default_factory=list)


@dataclass
class Song:
    tempo: float
    bars: int
    parts: list


def pitch(name):
    """The MIDI number of a note such as "Bb3"."""
    shift = SHIFTS.get(name[1], 0)
    return 12 * (int(name[-1]) + 1) + STEPS[name[0]] + shift


def tune(text, bar=0, strength=0.8, shift=0):
    """The notes of a melody that begins with a bar; the first note of each bar is a little stronger."""
    notes, beat = [], bar * BAR
    for word in text.replace("|", " ").split():
        name, length = word.split(":")
        beats = int(length) * EIGHTH
        if name != "-":
            accent = 0.08 if beat % BAR == 0 else 0.0
            notes.append((beat, beats, pitch(name) + shift, strength + accent))
        beat += beats
    return notes


def chords(text):
    """ "D2 A3 D4 F4 | ..." as one list of pitches for each bar, the bass first."""
    return [[pitch(name) for name in bar.split()] for bar in text.split("|")]


def held(harmony, bar=0, strength=0.6, shift=0, bass=False):
    """Every chord for a whole bar; `bass`: only its lowest note."""
    return [
        ((bar + i) * BAR, BAR * 0.98, note + shift, strength)
        for i, chord in enumerate(harmony)
        for note in (chord[:1] if bass else chord[1:])
    ]


def broken(harmony, order, step, bar=0, strength=0.6, shift=0, length=0.9):
    """The chords as a running figure: `order` picks their notes in turn (a number past the last starts an octave up,
    None rests), one for each `step` beats."""
    notes = []
    for i, chord in enumerate(harmony):
        upper = chord[1:]
        for k in range(round(BAR / step)):
            pick = order[k % len(order)]
            if pick is None:
                continue
            note = upper[pick % len(upper)] + 12 * (pick // len(upper)) + shift
            accent = 0.15 if k % 4 == 0 else 0.0
            start = (bar + i) * BAR + k * step
            notes.append((start, step * length, note, strength + accent))
    return notes


def pulse(harmony, rhythm, bar=0, strength=0.8, shift=0):
    """The chords' basses in a rhythm: "x" strong, "o" soft, "." rest, sixteen to a bar."""
    levels = {"x": strength, "o": strength * 0.72}
    step = BAR / len(rhythm)
    return [
        ((bar + i) * BAR + k * step, step * 0.85, chord[0] + shift, levels[mark])
        for i, chord in enumerate(harmony)
        for k, mark in enumerate(rhythm)
        if mark in levels
    ]


def beat(drum, rhythm, bars, strength=0.85):
    """A drum in a rhythm (see pulse) in each of these bars."""
    return [
        (
            bar * BAR + k * BAR / len(rhythm),
            0.2,
            drum,
            strength * (1 if mark == "x" else 0.6),
        )
        for bar in bars
        for k, mark in enumerate(rhythm)
        if mark != "."
    ]


def menu():
    """Calm and proud: a piano figure under a wide melody, with a slow modern beat."""
    calm = chords(
        "D2 A3 D4 F4 E4 | Bb1 F3 Bb3 D4 A4 | F2 A3 C4 F4 G4 | C2 G3 C4 E4 D4 |"
        "D2 A3 D4 F4 E4 | Bb1 F3 Bb3 D4 A4 | G2 G3 Bb3 D4 A4 | A1 E3 A3 C#4 E4"
    )
    bright = chords(
        "Bb1 F3 Bb3 D4 | C2 G3 C4 E4 | A1 E3 A3 C4 | D2 F3 A3 D4 |"
        "Bb1 F3 Bb3 D4 | C2 G3 C4 E4 | D2 A3 D4 F#4 | D2 A3 D4 F#4"
    )
    first = (
        "D5:3 E5:1 F5:4 | D5:3 C5:1 A4:4 | C5:3 D5:1 F5:2 G5:2 | E5:6 C5:2 |"
        "D5:3 E5:1 F5:2 A5:2 | Bb5:3 A5:1 F5:4 | G5:3 F5:1 D5:2 G5:2 | E5:8"
    )
    second = (
        "F5:2 D5:2 Bb5:4 | G5:3 A5:1 E5:4 | E5:2 A5:2 C6:4 | A5:3 G5:1 F5:4 |"
        "Bb5:3 A5:1 F5:2 D5:2 | C6:3 Bb5:1 G5:4 | A5:8 | F#5:4 A5:4"
    )
    song = [*calm, *calm, *bright, *calm]
    figure = [0, 1, 2, 3, 2, 1, 3, 2]
    return Song(
        96,
        32,
        [
            Part(
                "piano",
                (8, 0),
                -19,
                -0.1,
                0.35,
                notes=broken(song, figure, 0.5, 0, 0.42, 12, 1.4),
            ),
            Part(
                "low piano", (0, 0), -23, 0.0, 0.3, notes=held(song, 0, 0.5, 12, True)
            ),
            Part("strings", (0, 49), -21, 0.1, 0.5, notes=held(song, 0, 0.5)),
            Part(
                "violins",
                (20, 49),
                -19,
                -0.25,
                0.5,
                notes=tune(first, 8, 0.62)
                + tune(second, 16, 0.75)
                + tune(first, 24, 0.68),
            ),
            Part(
                "horns",
                (0, 60),
                -22,
                0.3,
                0.5,
                notes=tune(second, 16, 0.55, -12) + held(calm, 24, 0.4),
            ),
            Part(
                "choir",
                (0, 52),
                -24,
                0.0,
                0.6,
                notes=held(bright, 16, 0.6) + held(calm, 24, 0.5),
            ),
            Part(
                "harp",
                (0, 46),
                -25,
                0.4,
                0.45,
                notes=broken(song, [0, 2, 4, 6, 8, 6, 4, 2], 0.5, 0, 0.45, 12, 2.0),
            ),
            Part("bells", (0, 8), -29, 0.45, 0.6, notes=tune(first, 0, 0.5, 12)),
            Part(
                "bass",
                (0, 38),
                -22,
                0.0,
                0.05,
                notes=pulse(song[8:], "x..o..x...x.o...", 8, 0.7, 12),
            ),
            Part(
                "beat",
                (128, 24),
                -22,
                0.0,
                0.15,
                notes=beat(KICK, "x.....x...x.....", range(8, 32), 0.8)
                + beat(SNARE, "....x.......x...", range(8, 32), 0.6)
                + beat(HAT, "o.x.o.x.o.x.o.xo", range(8, 32), 0.4),
            ),
            Part(
                "cymbals",
                (128, 48),
                -30,
                0.0,
                0.6,
                notes=beat(CRASH, "x...............", (8, 16, 24), 0.6),
            ),
        ],
    )


def duel():
    """Driving strings in sixteenths; the melody comes with the horns and returns with everyone."""
    verse = chords(
        "D2 D4 F4 A4 | Bb1 D4 F4 Bb4 | F2 C4 F4 A4 | C2 C4 E4 G4 |"
        "D2 D4 F4 A4 | Bb1 D4 F4 Bb4 | G2 D4 G4 Bb4 | A1 C#4 E4 A4"
    )
    chorus = chords(
        "Bb1 D4 F4 Bb4 | C2 E4 G4 C5 | A1 C4 E4 A4 | D2 D4 F4 A4 |"
        "Bb1 D4 F4 Bb4 | C2 E4 G4 C5 | D2 D4 F4 A4 | A1 C#4 E4 A4"
    )
    calm = chords(
        "G1 Bb3 D4 G4 | D2 A3 D4 F4 | Eb2 Bb3 Eb4 G4 | Bb1 Bb3 D4 F4 |"
        "G1 Bb3 D4 G4 | Eb2 Bb3 Eb4 G4 | A1 A3 D4 E4 | A1 A3 C#4 E4"
    )
    theme = (
        "D5:3 F5:3 A5:2 | Bb5:3 A5:3 F5:2 | A5:4 G5:2 F5:2 | G5:6 E5:2 |"
        "F5:3 D5:3 A4:2 | D5:3 F5:3 Bb5:2 | A5:3 G5:3 D5:2 | E5:4 C#5:4"
    )
    refrain = (
        "D5:2 F5:2 Bb5:4 | C6:3 Bb5:1 G5:4 | E5:2 A5:2 C6:4 | D6:6 C6:2 |"
        "Bb5:3 A5:1 F5:4 | G5:3 A5:1 E5:4 | F5:3 E5:1 D5:4 | E5:4 A5:4"
    )
    lament = "D5:6 Bb4:2 | A4:8 | G5:6 F5:2 | D5:8 | Bb5:4 A5:2 G5:2 | Eb5:6 D5:2 | E5:8 | C#5:4 E5:4"
    song = [*verse, *verse, *verse, *chorus, *calm, *chorus]
    loud = [*range(8, 32), *range(40, 48)]
    runs = [0, 0, 1, 0, 2, 0, 1, 0]
    return Song(
        148,
        48,
        [
            Part(
                "ostinato",
                (20, 48),
                -19,
                -0.35,
                0.25,
                notes=broken(song[:32], runs, 0.25, 0, 0.62, 0, 0.7)
                + broken(chorus, runs, 0.25, 40, 0.66, 0, 0.7)
                + broken(
                    calm, [0, None, 1, None, 2, None, 1, None], 0.25, 32, 0.45, 12, 0.7
                ),
            ),
            Part(
                "low strings",
                (0, 48),
                -18,
                0.35,
                0.25,
                notes=pulse(song[:32], "x.ox.ox.x.ox.oxo", 0, 0.8, 12)
                + pulse(chorus, "x.ox.ox.x.ox.oxo", 40, 0.85, 12)
                + held(calm, 32, 0.5, 12, True),
            ),
            Part(
                "piano",
                (0, 1),
                -22,
                0.1,
                0.4,
                notes=broken(calm, [0, 1, 2, 3, 4, 3, 2, 1], 0.5, 32, 0.55, 12, 1.5)
                + pulse(song[:32], "x...............", 0, 0.7),
            ),
            Part(
                "horns",
                (0, 60),
                -17,
                0.25,
                0.45,
                notes=tune(theme, 8, 0.75, -12)
                + tune(theme, 16, 0.8, -12)
                + tune(refrain, 24, 0.85, -12)
                + tune(refrain, 40, 0.9, -12),
            ),
            Part(
                "violins",
                (20, 49),
                -18,
                -0.2,
                0.45,
                notes=tune(theme, 16, 0.75)
                + tune(refrain, 24, 0.8)
                + tune(lament, 32, 0.65)
                + tune(refrain, 40, 0.88),
            ),
            Part("strings", (0, 49), -23, 0.0, 0.5, notes=held(song[8:], 8, 0.55)),
            Part(
                "bass",
                (0, 38),
                -20,
                0.0,
                0.03,
                notes=pulse(song[:32], "x.xxx.xxx.xxx.xx", 0, 0.75, 12)
                + pulse(chorus, "x.xxx.xxx.xxx.xx", 40, 0.8, 12),
            ),
            Part(
                "beat",
                (128, 24),
                -19,
                0.0,
                0.1,
                notes=beat(KICK, "x..x..x.x..x..x.", loud, 0.9)
                + beat(SNARE, "....x.......x...", loud, 0.8)
                + beat(HAT, "x.o.x.o.x.o.x.oo", loud, 0.4)
                + beat(KICK, "x.......x.......", range(0, 8), 0.7),
            ),
            Part(
                "cymbals",
                (128, 48),
                -26,
                0.0,
                0.5,
                notes=beat(CRASH, "x...............", (0, 8, 16, 24, 32, 40), 0.8),
            ),
            Part(
                "taiko",
                (0, 116),
                -17,
                0.0,
                0.4,
                "full",
                notes=beat(TAIKO, "x..x..x.x.x.x.xx", range(48), 0.95)
                + beat(TAIKO_HIGH, "..o..o.o.o.o.o..", range(48), 0.7),
            ),
            Part(
                "timpani",
                (0, 47),
                -22,
                -0.1,
                0.4,
                "full",
                notes=pulse(song, "x.......x...x.x.", 0, 0.85, 12),
            ),
            Part("choir", (0, 52), -19, 0.0, 0.6, "full", notes=held(song, 0, 0.75)),
            Part(
                "brass",
                (0, 61),
                -21,
                -0.15,
                0.4,
                "full",
                notes=[
                    n
                    for bar, chord in enumerate(song)
                    for note in chord[1:]
                    for n in beat(note, "x.....x.....x...", (bar,), 0.8)
                ],
            ),
        ],
    )


def boss():
    """Heavy and dark: low guitars and a choir that calls, over war drums."""
    riff = chords(
        "C2 C4 Eb4 G4 | C2 C4 Eb4 G4 | Ab1 C4 Eb4 Ab4 | Db2 Db4 F4 Ab4 |"
        "C2 C4 Eb4 G4 | F1 C4 F4 Ab4 | Ab1 C4 Eb4 Ab4 | G1 B3 D4 G4"
    )
    rise = chords(
        "F1 C4 F4 Ab4 | G1 D4 G4 Bb4 | Ab1 Eb4 Ab4 C5 | Bb1 D4 F4 Bb4 |"
        "C2 Eb4 G4 C5 | Ab1 C4 Eb4 Ab4 | Db2 Db4 F4 Ab4 | G1 B3 D4 G4"
    )
    call = (
        "C5:4 G4:2 C5:2 | Eb5:3 D5:1 C5:4 | C5:2 Eb5:2 Ab5:4 | F5:3 Eb5:1 Db5:4 |"
        "G5:4 Eb5:2 C5:2 | F5:3 G5:1 Ab5:4 | G5:3 F5:1 Eb5:4 | D5:4 B4:4"
    )
    climb = (
        "Ab5:3 G5:1 F5:4 | Bb5:3 Ab5:1 G5:4 | C6:3 Bb5:1 Ab5:4 | D6:4 Bb5:4 |"
        "Eb6:6 D6:2 | C6:3 Bb5:1 Ab5:4 | F5:3 Ab5:1 Db6:4 | B5:4 G5:4"
    )
    song = [*riff, *riff, *riff, *rise, *riff]
    heavy = [*range(8, 40)]
    chug = "x.xxx.xxx.xxx.xx"
    fifth = 7
    return Song(
        160,
        40,
        [
            Part(
                "guitar left",
                (0, 30),
                -21,
                -0.75,
                0.08,
                notes=pulse(song[8:], chug, 8, 0.85, 12)
                + pulse(song[8:], chug, 8, 0.8, 12 + fifth),
            ),
            Part(
                "guitar right",
                (0, 29),
                -21,
                0.75,
                0.08,
                notes=pulse(song[8:], chug, 8, 0.8, 12)
                + pulse(song[8:], chug, 8, 0.85, 12 + fifth),
            ),
            Part("bass", (0, 34), -18, 0.0, 0.02, notes=pulse(song, chug, 0, 0.85, 12)),
            Part(
                "ostinato",
                (20, 48),
                -20,
                -0.3,
                0.25,
                notes=broken(song, [2, 1, 0, 1, 2, 1, 3, 1], 0.25, 0, 0.65, 0, 0.7),
            ),
            Part(
                "low strings",
                (0, 48),
                -19,
                0.3,
                0.25,
                notes=pulse(song, "x..x..x.x..x..xo", 0, 0.85, 12),
            ),
            Part(
                "trombones",
                (0, 57),
                -18,
                0.2,
                0.4,
                notes=tune(call, 8, 0.8, -12)
                + tune(call, 16, 0.85, -12)
                + tune(climb, 24, 0.85, -12)
                + tune(call, 32, 0.9, -12),
            ),
            Part(
                "violins",
                (20, 49),
                -19,
                -0.2,
                0.45,
                notes=tune(call, 16, 0.8)
                + tune(climb, 24, 0.88)
                + tune(call, 32, 0.88),
            ),
            Part(
                "beat",
                (128, 16),
                -17,
                0.0,
                0.12,
                notes=beat(KICK, "x.xx..x.x.xx..x.", heavy, 0.95)
                + beat(SNARE, "....x.......x...", heavy, 0.9)
                + beat(RIDE, "x...x...x...x...", heavy, 0.5)
                + beat(KICK, "x.......x.......", range(0, 8), 0.8),
            ),
            Part(
                "cymbals",
                (128, 48),
                -25,
                0.0,
                0.5,
                notes=beat(CRASH, "x...............", (0, 8, 16, 24, 28, 32), 0.85),
            ),
            Part(
                "bell",
                (0, 14),
                -27,
                0.3,
                0.6,
                notes=pulse(riff, "x...............", 0, 0.7, 24),
            ),
            Part(
                "choir",
                (0, 52),
                -18,
                0.0,
                0.6,
                "full",
                notes=held(song, 0, 0.8) + tune(climb, 24, 0.85, -12),
            ),
            Part(
                "taiko",
                (0, 116),
                -16,
                0.0,
                0.4,
                "full",
                notes=beat(TAIKO, "x.x.x..xx.x.x.xx", range(40), 0.95)
                + beat(TAIKO_HIGH, "...o..o....o.o..", range(40), 0.7),
            ),
            Part(
                "timpani",
                (0, 47),
                -21,
                -0.1,
                0.4,
                "full",
                notes=pulse(song, "x.....x.x...x.xx", 0, 0.9, 12),
            ),
            Part(
                "organ",
                (0, 19),
                -25,
                0.0,
                0.5,
                "full",
                notes=held(song, 0, 0.7) + held(song, 0, 0.7, 12, True),
            ),
        ],
    )


def sands():
    """A second piece for duels: an old temple in the desert, with harpsichord and organ over a walking beat, in the
    scale of the East (D Eb F# G A Bb C)."""
    gate = chords(
        "D2 D4 F#4 A4 | D2 D4 F#4 A4 | Eb2 Eb4 G4 Bb4 | D2 D4 F#4 A4 |"
        "G1 D4 G4 Bb4 | C2 C4 Eb4 G4 | Eb2 Eb4 G4 Bb4 | D2 D4 F#4 A4"
    )
    halls = chords(
        "G1 D4 G4 Bb4 | F2 C4 F4 A4 | Eb2 Eb4 G4 Bb4 | D2 D4 F#4 A4 |"
        "C2 C4 Eb4 G4 | G1 D4 G4 Bb4 | Eb2 C4 Eb4 A4 | D2 D4 F#4 A4"
    )
    call = (
        "D5:3 Eb5:1 F#5:2 G5:2 | A5:6 G5:1 F#5:1 | G5:3 F#5:1 Eb5:2 G5:2 | F#5:2 Eb5:2 D5:4 |"
        "Bb5:3 A5:1 G5:2 D5:2 | Eb5:3 D5:1 C5:4 | Eb5:2 G5:2 Bb5:3 G5:1 | A5:6 -:2"
    )
    answer = (
        "D6:4 C6:1 Bb5:1 A5:2 | C6:4 Bb5:1 A5:1 F5:2 | Bb5:3 G5:1 Eb5:2 G5:2 | A5:2 F#5:2 D5:4 |"
        "Eb5:2 G5:2 C6:3 D6:1 | Bb5:4 G5:2 D5:2 | C6:2 A5:2 Eb5:3 F#5:1 | D5:6 -:2"
    )
    song = [*gate, *gate, *gate, *halls, *gate, *halls]
    march = [*range(8, 48)]
    return Song(
        132,
        48,
        [
            Part(
                "harpsichord",
                (0, 6),
                -20,
                -0.3,
                0.3,
                notes=broken(song, [0, 1, 2, 1, 3, 2, 1, 2], 0.5, 0, 0.65, 0, 0.8)
                + tune(call, 32, 0.8),
            ),
            Part(
                "low strings",
                (0, 48),
                -18,
                0.35,
                0.3,
                notes=pulse(song, "x...x.o.x...x.ox", 0, 0.8, 12),
            ),
            Part("strings", (0, 48), -21, 0.0, 0.5, notes=held(song[8:], 8, 0.6)),
            Part(
                "oboe",
                (0, 68),
                -18,
                0.2,
                0.5,
                notes=tune(call, 8, 0.75) + tune(call, 16, 0.7),
            ),
            Part(
                "violins",
                (20, 49),
                -18,
                -0.2,
                0.45,
                notes=tune(call, 16, 0.75)
                + tune(answer, 24, 0.85)
                + tune(answer, 40, 0.9),
            ),
            Part(
                "horns",
                (0, 60),
                -18,
                0.25,
                0.45,
                notes=tune(answer, 24, 0.8, -12) + tune(answer, 40, 0.88, -12),
            ),
            Part(
                "bells",
                (0, 14),
                -27,
                0.4,
                0.6,
                notes=pulse(song[:8], "x...............", 0, 0.7, 24)
                + pulse(song[24:32], "x...............", 24, 0.6, 24),
            ),
            Part(
                "bass",
                (0, 33),
                -19,
                0,
                0.03,
                notes=pulse(song[8:], "x..xx...x..xx.x.", 8, 0.8, 12),
            ),
            Part(
                "beat",
                (128, 24),
                -20,
                0.0,
                0.12,
                notes=beat(KICK, "x..x....x.x.....", march, 0.85)
                + beat(SNARE, "....x.......x..o", march, 0.7)
                + beat(HAT, "x.oox.oox.oox.oo", march, 0.4),
            ),
            Part(
                "cymbals",
                (128, 48),
                -27,
                0.0,
                0.5,
                notes=beat(CRASH, "x...............", (8, 16, 24, 32, 40), 0.75),
            ),
            Part(
                "organ",
                (0, 19),
                -20,
                0.0,
                0.5,
                "full",
                notes=held(song, 0, 0.75) + held(song, 0, 0.7, 12, True),
            ),
            Part("choir", (0, 52), -19, 0.0, 0.6, "full", notes=held(song, 0, 0.75)),
            Part(
                "taiko",
                (0, 116),
                -17,
                0.0,
                0.4,
                "full",
                notes=beat(TAIKO, "x..xx.x.x..xx.xx", range(48), 0.95)
                + beat(TAIKO_HIGH, "..o....o..o....o", range(48), 0.7),
            ),
            Part(
                "timpani",
                (0, 47),
                -21,
                -0.1,
                0.4,
                "full",
                notes=pulse(song, "x.....x.x.....xx", 0, 0.88, 12),
            ),
        ],
    )


def deep():
    """A quiet piece for duels: a temple under the sea, harp and bells drifting over a slow electronic beat."""
    water = chords(
        "A1 A3 C4 E4 B4 | F1 A3 C4 E4 G4 | D2 A3 D4 F4 E4 | E1 G#3 B3 E4 D4 |"
        "A1 A3 C4 E4 B4 | F1 A3 C4 E4 G4 | G1 G3 B3 D4 A4 | E1 G#3 B3 E4 D4"
    )
    light = chords(
        "F1 A3 C4 F4 E4 | G1 B3 D4 G4 A4 | C2 G3 C4 E4 B4 | A1 A3 C4 E4 G4 |"
        "D2 A3 D4 F4 C4 | A1 A3 C4 E4 B4 | Bb1 Bb3 D4 F4 A4 | E1 G#3 B3 E4 D4"
    )
    drift = (
        "E5:6 B4:2 | C5:3 D5:1 A4:4 | F5:4 E5:2 A4:2 | B4:6 -:2 |"
        "E5:4 A5:4 | G5:3 E5:1 C5:4 | D5:4 B4:2 G5:2 | G#5:6 -:2"
    )
    rise = (
        "A5:4 C6:2 A5:2 | B5:3 A5:1 G5:4 | E5:2 G5:2 B5:4 | C6:3 B5:1 A5:4 |"
        "F5:2 A5:2 D6:4 | C6:3 B5:1 E5:4 | F5:2 D5:2 Bb5:3 A5:1 | G#5:4 B5:4"
    )
    song = [*water, *water, *light, *water, *light]
    flowing = range(8, 40)
    return Song(
        84,
        40,
        [
            Part(
                "harp",
                (0, 46),
                -18,
                -0.35,
                0.6,
                notes=broken(song, [0, 1, 2, 3, 4, 3, 2, 1], 0.25, 0, 0.6, 0, 2.0),
            ),
            Part(
                "music box",
                (0, 10),
                -23,
                0.4,
                0.8,
                notes=tune(drift, 0, 0.6, 12)
                + tune(drift, 24, 0.6, 12)
                + tune(rise, 32, 0.6),
            ),
            Part("pad", (0, 89), -20, 0.0, 0.6, notes=held(song, 0, 0.65)),
            Part(
                "voices",
                (0, 53),
                -20,
                0.15,
                0.8,
                notes=tune(drift, 8, 0.7) + tune(rise, 16, 0.75),
            ),
            Part(
                "deep bass",
                (0, 38),
                -17,
                0.0,
                0.03,
                notes=pulse(song[8:], "x.....o...x.....", 8, 0.8, 12),
            ),
            Part(
                "slow beat",
                (128, 25),
                -18,
                0.0,
                0.25,
                notes=beat(KICK, "x.....x...o.....", flowing, 0.85)
                + beat(SNARE, "........x.......", flowing, 0.7)
                + beat(HAT, "x.o.x.o.x.o.x.oo", flowing, 0.4),
            ),
            Part(
                "drops",
                (0, 102),
                -26,
                -0.6,
                0.9,
                notes=broken(
                    song, [4, None, None, 2, None, None, 3, None], 0.5, 0, 0.5, 12
                ),
            ),
            Part(
                "strings",
                (0, 48),
                -18,
                -0.1,
                0.6,
                "full",
                notes=held(song, 0, 0.75) + tune(rise, 16, 0.85) + tune(rise, 32, 0.85),
            ),
            Part("choir", (0, 52), -20, 0.1, 0.7, "full", notes=held(song, 0, 0.75)),
            Part(
                "taiko",
                (0, 116),
                -17,
                0.0,
                0.5,
                "full",
                notes=beat(TAIKO, "x.....x.x...x.o.", range(40), 0.9),
            ),
            Part(
                "cellos",
                (20, 48),
                -21,
                0.35,
                0.3,
                "full",
                notes=pulse(song, "x.oox.oox.oox.oo", 0, 0.75, 12),
            ),
        ],
    )


def summit():
    """A solemn piece for duels: a temple on a mountain, a wooden flute and koto in the wind, then horns and drums."""
    ridge = chords(
        "Eb2 Bb3 Eb4 Gb4 | B1 B3 Eb4 Gb4 | Ab1 Ab3 B3 Eb4 | Bb1 Bb3 Db4 F4 |"
        "Eb2 Bb3 Eb4 Gb4 | Db2 Ab3 Db4 F4 | B1 B3 Eb4 Gb4 | Bb1 Bb3 D4 F4"
    )
    peak = chords(
        "B1 B3 Eb4 Gb4 | Db2 Ab3 Db4 F4 | Eb2 Bb3 Eb4 Gb4 | Gb1 Bb3 Db4 Gb4 |"
        "Ab1 Ab3 B3 Eb4 | Eb2 Bb3 Eb4 Gb4 | E2 B3 E4 G#4 | Bb1 Bb3 D4 F4"
    )
    wind = (
        "Bb4:3 Db5:1 Eb5:4 | Gb5:3 F5:1 Eb5:4 | Ab5:4 Gb5:2 Eb5:2 | F5:6 -:2 |"
        "Bb5:4 Ab5:1 Gb5:3 | F5:3 Eb5:1 Db5:4 | Eb5:2 Gb5:2 B5:4 | Bb5:6 -:2"
    )
    vow = (
        "Eb5:4 Gb5:4 | F5:3 Gb5:1 Ab5:4 | Bb5:6 Gb5:2 | Db6:4 Bb5:4 |"
        "B5:3 Bb5:1 Ab5:4 | Gb5:4 Eb5:4 | G#5:4 B5:4 | Bb5:4 D5:4"
    )
    song = [*ridge, *ridge, *peak, *ridge, *peak]
    marching = range(8, 40)
    return Song(
        76,
        40,
        [
            Part(
                "koto",
                (0, 107),
                -20,
                -0.4,
                0.5,
                notes=broken(song, [0, 2, 1, 2, 3, 2, 1, None], 0.5, 0, 0.65, 0, 1.5),
            ),
            Part(
                "flute",
                (0, 77),
                -20,
                0.25,
                0.8,
                notes=tune(wind, 0, 0.7) + tune(wind, 8, 0.75) + tune(wind, 24, 0.75),
            ),
            Part("pad", (0, 95), -22, 0.0, 0.6, notes=held(song, 0, 0.6)),
            Part("strings", (0, 48), -20, -0.1, 0.5, notes=held(song[8:], 8, 0.6)),
            Part(
                "horns",
                (0, 60),
                -18,
                0.2,
                0.6,
                notes=tune(vow, 16, 0.75, -12) + tune(vow, 32, 0.8, -12),
            ),
            Part(
                "bass",
                (0, 39),
                -18,
                0.0,
                0.03,
                notes=pulse(song[8:], "x.......x..o....", 8, 0.8, 12),
            ),
            Part(
                "temple drum",
                (0, 116),
                -18,
                0.0,
                0.6,
                notes=beat(TAIKO, "x.......x.o.....", range(40), 0.8),
            ),
            Part(
                "beat",
                (128, 24),
                -20,
                0.0,
                0.25,
                notes=beat(KICK, "x..o....x.o.....", marching, 0.85)
                + beat(SNARE, "....x.......x...", marching, 0.6)
                + beat(HAT, "o.x.o.x.o.x.o.xo", marching, 0.35),
            ),
            Part(
                "great drums",
                (0, 116),
                -16,
                0.0,
                0.5,
                "full",
                notes=beat(TAIKO, "x..x..x.x..x.xx.", range(40), 0.95)
                + beat(TAIKO_HIGH, "..o..o....o..o.o", range(40), 0.7),
            ),
            Part("choir", (0, 52), -18, 0.0, 0.7, "full", notes=held(song, 0, 0.8)),
            Part(
                "violins",
                (20, 49),
                -19,
                -0.25,
                0.5,
                "full",
                notes=broken(song, [0, 1, 2, 1, 3, 2, 1, 2], 0.25, 0, 0.65, 12, 0.8)
                + tune(vow, 16, 0.85)
                + tune(vow, 32, 0.85),
            ),
            Part(
                "trombones",
                (0, 57),
                -20,
                0.3,
                0.4,
                "full",
                notes=pulse(song, "x.......x.......", 0, 0.8, 12),
            ),
        ],
    )


def win():
    """After a won duel: brass calls out, then a bright march goes on for as long as the page is open."""
    harmony = chords(
        "D2 F#4 A4 D5 | G1 G4 B4 D5 | Bb1 F4 Bb4 D5 | C2 G4 C5 E5 |"
        "D2 F#4 A4 D5 | B1 F#4 B4 D5 | G1 G4 B4 D5 | A1 E4 A4 C#5"
    )
    fanfare = (
        "D5:1 D5:1 D5:1 F#5:1 A5:4 | B5:3 A5:1 G5:2 B5:2 | Bb5:3 A5:1 F5:4 | G5:2 A5:2 C6:4 |"
        "D6:3 A5:1 F#5:4 | D5:2 F#5:2 B5:4 | B5:2 A5:2 G5:2 E5:2 | A5:8"
    )
    song = [*harmony, *harmony]
    return Song(
        138,
        16,
        [
            Part("trumpets", (0, 56), -16, 0.15, 0.4, notes=tune(fanfare, 0, 0.9)),
            Part(
                "horns",
                (0, 60),
                -17,
                -0.2,
                0.45,
                notes=tune(fanfare, 0, 0.85, -12) + tune(fanfare, 8, 0.75, -12),
            ),
            Part("violins", (20, 49), -18, -0.2, 0.45, notes=tune(fanfare, 8, 0.8)),
            Part("strings", (0, 48), -20, 0.0, 0.5, notes=held(song, 0, 0.65)),
            Part(
                "harp",
                (0, 46),
                -22,
                0.35,
                0.5,
                notes=broken(song, [0, 1, 2, 3, 4, 3, 2, 1], 0.5, 0, 0.65, 0, 1.5),
            ),
            Part(
                "low strings",
                (0, 48),
                -19,
                0.3,
                0.25,
                notes=pulse(song, "x...x.x.x...x.x.", 0, 0.8, 12),
            ),
            Part(
                "timpani",
                (0, 47),
                -21,
                -0.1,
                0.4,
                notes=pulse(song, "x.......x...x.x.", 0, 0.8, 12),
            ),
            Part(
                "beat",
                (128, 48),
                -20,
                0.0,
                0.3,
                notes=beat(SNARE, "x.oox.o.x.oox.xx", range(16), 0.6)
                + beat(CRASH, "x...............", (0, 8), 0.8),
            ),
        ],
    )


def lose():
    """After a lost duel: a slow piano and a cello, with a temple bell far away."""
    harmony = chords(
        "D2 A3 D4 F4 | Bb1 Bb3 D4 F4 | G1 Bb3 D4 G4 | A1 A3 C#4 E4 |"
        "D2 A3 D4 F4 | Eb2 Bb3 Eb4 G4 | G1 Bb3 D4 G4 | A1 A3 C#4 E4"
    )
    lament = "A4:4 F4:2 E4:2 | D4:8 | Bb4:4 A4:2 G4:2 | E4:8 | F4:4 A4:2 D5:2 | Eb5:6 D5:2 | Bb4:4 G4:4 | A4:8"
    return Song(
        72,
        8,
        [
            Part(
                "piano",
                (0, 0),
                -18,
                -0.1,
                0.5,
                notes=broken(harmony, [0, 1, 2, 3, 2, 1, 2, 1], 0.5, 0, 0.5, 0, 2.0),
            ),
            Part("cello", (0, 42), -17, 0.2, 0.55, notes=tune(lament, 0, 0.7)),
            Part("strings", (0, 49), -23, 0.0, 0.6, notes=held(harmony, 0, 0.45)),
            Part("bass", (0, 43), -23, 0.0, 0.3, notes=held(harmony, 0, 0.5, 12, True)),
            Part(
                "bell",
                (0, 14),
                -29,
                0.4,
                0.8,
                notes=pulse(harmony[:1], "x...............", 0, 0.6, 24)
                + pulse(harmony[4:5], "x...............", 4, 0.5, 24),
            ),
        ],
    )


SONGS = {
    "music_menu": menu,
    "music_duel": duel,
    "music_sands": sands,
    "music_deep": deep,
    "music_summit": summit,
    "music_boss": boss,
    "music_win": win,
    "music_lose": lose,
}
