"""Build P' = PR tree minus changes that are only formatting, relative to A3.

usage: python filter_p.py <repo> <A3> <P>   (prints new commit id)
"""
import json, os, subprocess, sys, shutil, tempfile
from pathlib import Path

repo, A3, P = sys.argv[1:4]
# Set FORMAT_TOOLS to a folder holding fmtvenv/ (black) and fmt-js/node_modules/prettier (Prettier 3.10.3).
S = Path(os.environ.get("FORMAT_TOOLS", Path(__file__).resolve().parent))
os.chdir(repo)

def git(*a, inp=None, env=None):
    r = subprocess.run(["git", *a], capture_output=True, input=inp, env=env)
    if r.returncode:
        sys.exit(r.stderr.decode())
    return r.stdout

ns = git("-c", "diff.renameLimit=10000", "diff", "--no-renames", "--name-status", "-z", A3, P).split(b"\0")[:-1]
changes = list(zip(ns[0::2], ns[1::2]))
mod = [p.decode() for s, p in changes if s == b"M"]

def blob(rev, path):
    return git("show", f"{rev}:{path}")

def norm_ws(b):
    return b"".join(b.split())

keep_a3 = []
need_fmt = []
for path in mod:
    a, p = blob(A3, path), blob(P, path)
    if path.endswith(".json"):
        try:
            if json.loads(a) == json.loads(p):
                keep_a3.append(path); continue
        except Exception:
            pass
    if norm_ws(a) == norm_ws(p):
        keep_a3.append(path); continue
    if path.endswith((".js", ".mjs", ".cjs", ".css", ".html", ".md", ".py")):
        need_fmt.append((path, a, p))

# Format A3 versions with the PR's tools and compare.
tmp = Path(tempfile.mkdtemp(dir=S))
for path, a, p in need_fmt:
    f = tmp / path
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_bytes(a)
py = [str(tmp / x[0]) for x in need_fmt if x[0].endswith(".py")]
for i in range(0, len(py), 200):
    subprocess.run([str(S / "fmtvenv/Scripts/python"), "-m", "black", "-q", "-l", "88", *py[i:i + 200]])
subprocess.run(["node", str(S / "fmt-js/node_modules/prettier/bin/prettier.cjs"), "--write", "--log-level", "silent", "."], cwd=tmp)
for path, a, p in need_fmt:
    if norm_ws((tmp / path).read_bytes()) == norm_ws(p):
        keep_a3.append(path)
shutil.rmtree(tmp, ignore_errors=True)

env = dict(os.environ, GIT_INDEX_FILE=str(S / "pfilter.index"))
git("read-tree", P, env=env)
lines = []
for path in keep_a3:
    mode, typ, sha = git("ls-tree", A3, "--", path).decode().split("\t")[0].split()
    lines.append(f"{mode} {sha}\t{path}")
git("update-index", "--index-info", inp=("\n".join(lines) + "\n").encode(), env=env)
tree = git("write-tree", env=env).decode().strip()
c = git("commit-tree", tree, "-p", A3, "-m", "PR #13 real edits (NinjaPhase), formatting-only changes dropped").decode().strip()
print(f"modified {len(mod)}, formatting-only {len(keep_a3)}, real edits {len(mod) - len(keep_a3)}")
print(c)
