"""Plays a campaign through the app's own backend (mobile_backend.dispatch) in any version of the game, old or new.

    python tests/compat/play.py <game folder> <saves folder> <out.json> [--new CHARACTER[:VARIANT]] [--duels N] [--seed S]

It loads what is in the saves folder like the app does ('init'), optionally starts a run, wins N duels buying, picking
rewards and changing the deck in between, and writes every state the client would have received. Time, ids and chance are
fixed, so two versions of the game with the same rules write the same file. tests/compat/saves.py compares them.
"""

import argparse
import json
import random
import sys
import time
import traceback
import uuid
from pathlib import Path


def load_backend(folder):
    """The backend of a checkout with either layout: game/ (sorted folders) or modules at the root."""
    if (folder / "game/game_path.py").exists():
        sys.path[:0] = [str(folder / "game")]
        import game_path

        game_path.install()
    else:
        sys.path[:0] = [str(folder), str(folder / "android")]
    import campaign
    import mobile_backend
    import storage

    return mobile_backend, storage, campaign


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("game", type=Path)
    parser.add_argument("saves", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--new")
    parser.add_argument("--slot", type=int, default=1)
    parser.add_argument("--duels", type=int, default=4)
    parser.add_argument("--stop-in-duel", action="store_true")
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()
    ids = random.Random(args.seed)
    clock = [1_790_000_000.0]
    uuid.uuid4 = lambda: uuid.UUID(int=ids.getrandbits(128), version=4)

    def now():
        clock[0] += 1
        return clock[0]

    time.time = now
    random.seed(args.seed)
    backend, storage, campaign = load_backend(args.game.resolve())
    storage.ROOT = args.saves.resolve()
    campaign.SAVE = storage.ROOT / "run.json"
    campaign.RUNTIME = args.out.resolve().with_suffix("")
    (campaign.RUNTIME / "puzzles").mkdir(parents=True, exist_ok=True)
    log = []

    def call(action, value=None):
        random.seed(f"{args.seed}:{len(log)}:{action}")
        try:
            reply = json.loads(
                backend.dispatch(json.dumps(dict(action=action, value=value)))
            )
        except ValueError as refused:
            log.append([action, value, f"refused: {refused}"])
            return None
        except Exception as error:
            where = traceback.extract_tb(error.__traceback__)[-1]
            log.append(
                [
                    action,
                    value,
                    f"error: {type(error).__name__}: {error} in {where.name}",
                ]
            )
            return None
        log.append([action, value, reply])
        return reply

    call("init")
    if backend.run and backend.run.get("mobile_duel"):
        # Saved in the middle of a duel: finish it first.
        call("finish", dict(winner=0, lp=4000, reason=0, events=[], active_seconds=300))
    if args.new:
        # Every duelist can be picked.
        call("cheat", "heartofthecards")
        character, _, variant = args.new.partition(":")
        call(
            "new",
            dict(
                character=int(character),
                variant=int(variant or 0),
                slot=args.slot,
                replace=True,
            ),
        )
    for turn in range(args.duels):
        run = backend.run
        if not run:
            break
        shop = run.get("shop") or []
        for i in range(min(3, len(shop))):
            call("buy", i)
        call("shop-reroll")
        call(
            "relic-pick",
            next(iter((run.get("relic_choice") or {}).get("options") or []), ""),
        )
        call("cursed-skip")
        call("mark", [run["pool"][0], 1])
        call("auto")
        call("toggle", run["selected"][0] if run.get("selected") else 0)
        call("auto")
        call("choose", (run.get("routes") or [0])[0])
        call("active-curses")
        if not call("begin"):
            break
        call("response", {"response": {"type": 1, "index": 0}, "checkpoint": True})
        if args.stop_in_duel and turn == args.duels - 1:
            break
        call("finish", dict(winner=0, lp=4000, reason=0, events=[], active_seconds=300))
        call("reward-reroll", 0)
        call("reward-accept", 0)
    call("notices")
    files = {
        p.name: json.loads(p.read_text(encoding="utf8"))
        for p in sorted(storage.ROOT.iterdir())
        if p.suffix in (".json", ".bak")
    }
    args.out.write_text(
        json.dumps(dict(log=log, files=files), ensure_ascii=False), encoding="utf8"
    )
    counts = {}
    for action, _, reply in log:
        kind = "ok" if not isinstance(reply, str) else reply.split(":")[0]
        counts[kind] = counts.get(kind, 0) + 1
    print(
        args.out.name,
        counts,
        sorted(
            {
                f"{a}: {r}"[:150]
                for a, _, r in log
                if isinstance(r, str) and r.startswith("error")
            }
        ),
    )


if __name__ == "__main__":
    main()
