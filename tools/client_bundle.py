"""Bundles the client's modules for a release (tools/bundle_client.mjs), for the web build and the APK."""

import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def bundle(folder: Path) -> None:
    """Replace the modules in a release folder (mobile.js, src/...) with their bundle."""
    node = ROOT / "runtime/ai/node.exe"
    subprocess.run(
        [
            str(node) if node.exists() else "node",
            str(ROOT / "tools/bundle_client.mjs"),
            str(folder),
        ],
        check=True,
        cwd=ROOT,
    )


def bundled_files(
    files: list[tuple[Path, Path | bytes]], work: Path
) -> list[tuple[Path, Path | bytes]]:
    """packaged_files()'s [(path in the app, source)] with the modules replaced by their bundle, made in work."""
    shutil.rmtree(work, ignore_errors=True)
    is_module = lambda p: p.as_posix() == "mobile.js" or p.parts[0] == "src"
    for relative, source in files:
        if is_module(relative):
            target = work / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            if isinstance(source, bytes):
                target.write_bytes(source)
            else:
                shutil.copy2(source, target)
    bundle(work)
    made = [(p.relative_to(work), p) for p in work.rglob("*") if p.is_file()]
    kept = [(relative, source) for relative, source in files if not is_module(relative)]
    return sorted(kept + made, key=lambda row: row[0])
