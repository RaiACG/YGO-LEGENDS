"""Do old saves still work? Old releases play a run and save it; then the reference version (main before the move) and this
one load the same save, play on, and must answer and save exactly the same.

    python tests/compat/saves.py --reference <checkout> [--saves <folder of real saves>...] [--tags v0.2.10 ...]

Everything happens on copies in temp/compat-saves. The report names every difference.
"""

import argparse
import concurrent.futures as pool
import io
import json
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "temp/compat-saves"
PLAY = Path(__file__).with_name("play.py")
TAGS = [
    "v0.1.83",
    "v0.2.10",
    "v0.2.30",
    "v0.2.47",
    "v0.2.55",
    "v0.2.60",
    "v0.2.64",
    "v0.2.65",
]
# Different duelists, so the saves hold different relics, decks and characters. The second is saved in the middle of a duel.
RUNS = ["0", "1", "2", "7"]


def old_game(tag):
    folder = WORK / "games" / tag
    if not (folder / "campaign.py").exists():
        names = subprocess.run(
            ["git", "ls-tree", "--name-only", tag],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=True,
        ).stdout.split("\n")
        keep = [n for n in names if n.endswith(".py")] + [
            "data",
            "android/mobile_backend.py",
            "VERSION",
        ]
        data = subprocess.run(
            ["git", "archive", tag, "--", *keep],
            cwd=ROOT,
            capture_output=True,
            check=True,
        ).stdout
        folder.mkdir(parents=True, exist_ok=True)
        with tarfile.open(fileobj=io.BytesIO(data)) as archive:
            archive.extractall(folder, filter="data")
    return folder


def play(game, saves, out, *extra):
    done = subprocess.run(
        [
            sys.executable,
            "-B",
            "-X",
            "utf8",
            str(PLAY),
            str(game),
            str(saves),
            str(out),
            *map(str, extra),
        ],
        capture_output=True,
        text=True,
        encoding="utf8",
        cwd=WORK,
        timeout=600,
    )
    if done.returncode:
        raise RuntimeError(f"{out.name}: {done.stderr[-1500:]}")
    return done.stdout.strip()


def differences(a, b, at="", out=None):
    out = [] if out is None else out
    if len(out) >= 12:
        return out
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                out.append(
                    f"{at}.{k} only in {'the reference' if k in a else 'this version'}"
                )
            else:
                differences(a[k], b[k], f"{at}.{k}", out)
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        for i, (x, y) in enumerate(zip(a, b)):
            differences(x, y, f"{at}[{i}]", out)
    elif a != b:
        out.append(f"{at}: {str(a)[:120]} -> {str(b)[:120]}")
    return out


def check(name, saves, reference):
    results = []
    for who, game in (("reference", reference), ("this", ROOT)):
        folder = WORK / "play" / f"{name}-{who}"
        shutil.rmtree(folder, ignore_errors=True)
        shutil.copytree(saves, folder / "saves")
        said = play(
            game, folder / "saves", folder / "out.json", "--duels", 3, "--seed", 11
        )
        results.append(
            (said, json.loads((folder / "out.json").read_text(encoding="utf8")))
        )
    (said, a), (_, b) = results
    first = a["log"][0][2]
    loaded = isinstance(first, dict) and bool(first.get("run"))
    return name, loaded, len(a["log"]), said, differences(a, b)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", type=Path, required=True)
    parser.add_argument("--saves", type=Path, action="append", default=[])
    parser.add_argument("--tags", nargs="*", default=TAGS)
    parser.add_argument("--jobs", type=int, default=4)
    args = parser.parse_args()
    WORK.mkdir(parents=True, exist_ok=True)
    cases = []
    with pool.ThreadPoolExecutor(args.jobs) as workers:
        made = {}
        for tag in args.tags:
            game = old_game(tag)
            for i, character in enumerate(RUNS):
                folder = WORK / "made" / f"{tag}-{character}"
                shutil.rmtree(folder, ignore_errors=True)
                (folder / "saves").mkdir(parents=True)
                made[f"{tag}-{character}"] = (
                    folder,
                    workers.submit(
                        play,
                        game,
                        folder / "saves",
                        folder / "out.json",
                        "--new",
                        character,
                        "--duels",
                        i + 2,
                        "--seed",
                        i + 1,
                        *(["--stop-in-duel"] if i == 1 else []),
                    ),
                )
        for name, (folder, job) in made.items():
            print("made", name, job.result().split(" ", 1)[1][:170], flush=True)
            cases.append((name, folder / "saves"))
        for i, folder in enumerate(args.saves):
            copy = WORK / "made" / f"real-{i}"
            shutil.rmtree(copy, ignore_errors=True)
            shutil.copytree(
                folder,
                copy,
                ignore=lambda d, names: [
                    n for n in names if not n.endswith((".json", ".bak"))
                ],
            )
            cases.append((f"real-{i}", copy))
        bad = 0
        for job in [
            workers.submit(check, n, f, args.reference.resolve()) for n, f in cases
        ]:
            name, loaded, steps, said, wrong = job.result()
            bad += bool(wrong) or not loaded
            print(
                f"{'DIFFERS' if wrong else 'same'} {name}: run {'loaded' if loaded else 'NOT loaded'}, {steps} answers {said.split(' ', 1)[1][:110]}",
                *wrong,
                sep="\n    " if wrong else "",
                flush=True,
            )
    print("all the same" if not bad else f"{bad} cases to look at")
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
