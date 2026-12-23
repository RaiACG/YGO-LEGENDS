"""Runs the archived tests, several at a time, and writes one line per test.

    python _legacy/run/run.py [--root <checkout>] [--out results.json] [--jobs 6] [--shard 1/3] [--only text] [--baseline r.json]

In this layout each test goes through old-layout.mjs / old_layout.py. With --root naming a checkout that still has the old
layout (main before the move) the tests run directly, which gives the baseline to compare with (--baseline).
Browser tests (Playwright) need a running web server and are listed as "browser", not run.
"""

import argparse
import concurrent.futures as pool
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
BROWSER = re.compile(r"playwright|chromium|puppeteer", re.I)


def tests(root):
    """{old path: file} of every archived test in a checkout of either layout."""
    out = {}
    for old, new, pattern in (
        ("android", "_legacy/tests/android", r"test_.*\.[mc]js$"),
        ("tools", "_legacy/tests/game", r"test_.*\.py$"),
        ("tools", "_legacy/tests/frontend", r"test_.*\.[mc]js$"),
        ("tools/tests", "_legacy/tests/tools", r"test_.*\.([mc]js|py)$"),
    ):
        folder = root / new if (root / new).is_dir() else root / old
        for f in sorted(folder.iterdir()):
            if re.match(pattern, f.name):
                out[f"{old}/{f.name}"] = f
    return out


def run(root, old, file, timeout, python, node, text_from=None):
    text = file.read_text(encoding="utf8", errors="replace")
    if BROWSER.search(text):
        return dict(test=old, result="browser")
    moved = (root / "_legacy/run/old-layout.mjs").exists()
    if old.endswith(".py"):
        command = [python, "-B", *(["_legacy/run/old_layout.py"] if moved else []), old]
    elif moved:
        layer = (root / "_legacy/run/old-layout.mjs").as_uri()
        command = [node, "--import", layer, "_legacy/run/launch.mjs", old]
    else:
        command = [node, old]
    start = time.time()
    env = dict(os.environ, PYTHONIOENCODING="utf8", PYTHONUTF8="1", LEGACY_PYTHON=python, NODE_NO_WARNINGS="1")
    if text_from:
        env["LEGACY_TEXT"] = str(text_from)
    test = subprocess.Popen(command, cwd=root, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env, stdin=subprocess.DEVNULL)
    try:
        out, errors = test.communicate(timeout=timeout)
        result = "pass" if test.returncode == 0 else "fail"
    except subprocess.TimeoutExpired:
        # With the processes it started: they hold its output open, and waiting for that would never end.
        if os.name == "nt":
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(test.pid)], capture_output=True)
        else:
            test.kill()
        out, errors = test.communicate()
        result = "timeout"
    output = (out + b"\n" + errors).decode("utf8", "replace")
    return dict(test=old, result=result, seconds=round(time.time() - start, 1), output="" if result == "pass" else output[-3000:])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=HERE.parents[1])
    parser.add_argument("--out", type=Path)
    parser.add_argument("--jobs", type=int, default=6)
    parser.add_argument("--timeout", type=int, default=180)
    parser.add_argument("--shard", default="1/1")
    parser.add_argument("--only", action="append", default=[])
    parser.add_argument("--list", type=Path, help="file with one old test path per line")
    parser.add_argument("--baseline", type=Path)
    parser.add_argument("--text", type=Path, help="checkout of the old layout: source read as text comes from it")
    parser.add_argument("--python", default=sys.executable)
    parser.add_argument("--node", default=str(HERE.parents[1] / "runtime/ai/node.exe"))
    args = parser.parse_args()
    root = args.root.resolve()
    (root / "temp").mkdir(exist_ok=True)
    every = tests(root)
    names = [n for n in every if not args.only or any(o in n for o in args.only)]
    if args.list:
        wanted = set(args.list.read_text(encoding="utf8").split())
        names = [n for n in names if n in wanted]
    part, parts = map(int, args.shard.split("/"))
    names = names[part - 1 :: parts]
    results = []
    with pool.ThreadPoolExecutor(args.jobs) as workers:
        jobs = [workers.submit(run, root, n, every[n], args.timeout, args.python, args.node, args.text and args.text.resolve()) for n in names]
        for job in pool.as_completed(jobs):
            results.append(job.result())
            if args.out:
                args.out.write_text(json.dumps(sorted(results, key=lambda r: r["test"]), ensure_ascii=False, indent=1), encoding="utf8")
    counts = {}
    for r in results:
        counts[r["result"]] = counts.get(r["result"], 0) + 1
    print(counts)
    bad = [r for r in results if r["result"] in ("fail", "timeout")]
    if args.baseline:
        before = {r["test"]: r["result"] for r in json.loads(args.baseline.read_text(encoding="utf8"))}
        bad = [r for r in bad if before.get(r["test"]) == "pass"]
        print(f"{len(bad)} passed in the baseline and not here")
    for r in sorted(bad, key=lambda r: r["test"]):
        lines = [x for x in r["output"].splitlines() if x.strip()]
        print(f"  {r['result']} {r['test']}: {next((x for x in lines if 'Error' in x), lines[-1] if lines else '')[:200]}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
