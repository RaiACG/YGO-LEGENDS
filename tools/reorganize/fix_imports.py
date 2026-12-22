"""Rewrite relative JS imports whose target moved. usage: fix_imports.py [--write]"""
import os, re, subprocess, sys
from collections import defaultdict
from pathlib import PurePosixPath as P
write = "--write" in sys.argv
files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], capture_output=True, text=True, encoding="utf-8").stdout.split("\n")
files = sorted(set(f for f in files if f))
exist = set(files)
by_name = defaultdict(list)
for f in files:
    by_name[P(f).name].append(f)
code = [f for f in files if f.endswith((".js", ".mjs", ".cjs")) and not f.startswith(("_legacy/", "third_party/", "runtime/", "android/web/pyodide/", "android/web/vendor/", "node_modules/")) and "/node_modules/" not in f and f.startswith(("android/web/", "multiplayer/", "mod-maker/"))]
spec = re.compile(r"""((?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)["'])(\.{1,2}/[^"']+)(["'])""")
fixed = unresolved = 0
for f in code:
    try:
        s = open(f, encoding="utf-8", newline="").read()
    except FileNotFoundError:
        continue
    d = P(f).parent
    def repl(m):
        global fixed, unresolved
        spec_, q, query = m.group(2).partition("?")
        target = os.path.normpath(str(d / spec_)).replace("\\", "/")
        if target in exist:
            return m.group(0)
        name = P(spec_).name
        cands = by_name.get(name, [])
        # prefer candidates under the same top folder (android/web, multiplayer, mod-maker ...)
        if len(cands) > 1:
            top = "/".join(f.split("/")[:2])
            near = [c for c in cands if c.startswith(top)]
            cands = near or cands
        if len(cands) != 1:
            unresolved += 1
            print(f"UNRESOLVED {f}: {m.group(2)} -> {cands}")
            return m.group(0)
        rel = os.path.relpath(cands[0], str(d)).replace("\\", "/")
        if not rel.startswith("."):
            rel = "./" + rel
        fixed += 1
        return m.group(1) + rel + q + query + m.group(3)
    t = spec.sub(repl, s)
    if t != s and write:
        open(f, "w", encoding="utf-8", newline="").write(t)
    if t != s:
        print("fix", f)
print("fixed", fixed, "unresolved", unresolved)
