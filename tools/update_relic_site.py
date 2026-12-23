"""Keeps relics.ygo-rogue.pages.dev (Relics and Cards pages) in step with the live game (user, Dec 23: "automate this site
to always automatically fetch the latest update data and changes with every new update. It should be directly connected
to the main game").

Reads the live webapp's version (https://ygo-rogue.pages.dev/live-version.json) and the version the relic site was last
built from (its site-version.json; a site built before that file existed is read from relics.js). When they differ, it
rebuilds the site from the live game (tools/build_relic_site.py: content.json, the game's Python files, changes banner),
deploys it to the Cloudflare Pages branch `relics` of the ygo-rogue project and checks the site serves the new version.
When they match it does nothing, so it is safe to run as often as wanted.

Run by tools/publish_android_release.py after a release, and every hour by the Windows scheduled task
"YGO Relic Site Update" (register it with --install-task), so the site follows the game even when the webapp goes live
after the GitHub release. Log: exports/relic-site-update.log.

  python tools/update_relic_site.py               (update when the live game changed)
  python tools/update_relic_site.py --dry-run     (only say what it would do)
  python tools/update_relic_site.py --force       (rebuild and deploy even when the versions match)
  python tools/update_relic_site.py --install-task  (register the hourly Windows scheduled task)
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIVE = "https://ygo-rogue.pages.dev/"
SITE = "https://relics.ygo-rogue.pages.dev/"
OUT = ROOT / "exports/relic-site"
LOG = ROOT / "exports/relic-site-update.log"
CLOUDFLARE = ROOT / "multiplayer/cloudflare"
NODE = ROOT / "runtime/ai/node.exe"
TASK = "YGO Relic Site Update"


def log(text: str) -> None:
    line = f"{datetime.now(timezone.utc):%Y-%m-%d %H:%M:%SZ} {text}"
    print(line, flush=True)
    LOG.parent.mkdir(parents=True, exist_ok=True)
    with LOG.open("a", encoding="utf8") as f:
        f.write(line + "\n")


def fetch(url: str) -> str | None:
    req = urllib.request.Request(
        f"{url}?t={int(time.time())}",
        headers={"User-Agent": "relic-site-update", "Cache-Control": "no-cache"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read().decode("utf8")
    except Exception:
        return None


def live_version() -> str | None:
    text = fetch(LIVE + "live-version.json")
    return json.loads(text)["version"] if text else None


def site_version() -> str | None:
    text = fetch(SITE + "site-version.json")
    if text and text.lstrip().startswith("{"):
        return json.loads(text).get("version")
    # A site built before site-version.json: its changes banner names the version.
    text = fetch(SITE + "relics.js") or ""
    m = re.search(r'window\.CHANGES=\{"version":"([^"]+)"', text)
    return m.group(1) if m else None


def deploy() -> None:
    subprocess.run(
        [
            str(NODE),
            "node_modules/wrangler/bin/wrangler.js",
            "pages",
            "deploy",
            str(OUT),
            "--project-name",
            "ygo-rogue",
            "--branch",
            "relics",
            "--commit-dirty=true",
        ],
        cwd=CLOUDFLARE,
        check=True,
    )


def install_task() -> None:
    """Registers the hourly scheduled task under the current user (runs only while they are signed in, like their deploys)."""
    command = f'"{ROOT / "python/python.exe"}" -B "{Path(__file__).resolve()}"'
    subprocess.run(
        ["schtasks", "/Create", "/F", "/SC", "HOURLY", "/TN", TASK, "/TR", command],
        check=True,
    )
    print(f'Registered "{TASK}": {command}')


def main(args) -> int:
    if "--install-task" in args:
        install_task()
        return 0
    live, site = live_version(), site_version()
    if not live:
        log("live game version unreachable; nothing done")
        return 1
    if live == site and "--force" not in args:
        print(f"relic site already matches the live game ({live})")
        return 0
    log(
        f"live game {live}, relic site {site or 'unknown'}: {'would rebuild' if '--dry-run' in args else 'rebuilding'}"
    )
    if "--dry-run" in args:
        return 0
    subprocess.run(
        [sys.executable, "-B", str(ROOT / "tools/build_relic_site.py")],
        cwd=ROOT,
        check=True,
    )
    built = json.loads((OUT / "site-version.json").read_text(encoding="utf8"))[
        "version"
    ]
    if built != live:
        log(f"built {built} but the live game is {live}; not deployed")
        return 1
    deploy()
    for _ in range(24):
        if site_version() == live:
            log(f"relic site now serves {live}")
            return 0
        time.sleep(5)
    log(f"deployed {live}, but the site does not serve it yet")
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
