"""Check that every named static import in the client resolves to a file that exports the name."""
import os, re, subprocess, sys
from pathlib import PurePosixPath as P
files = sorted(set(f for f in subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], capture_output=True, text=True, encoding="utf-8").stdout.split("\n") if f))
code = [f for f in files if f.endswith((".js", ".mjs")) and f.startswith(("android/web/src/", "android/web/mobile.js", "multiplayer/cloudflare/")) and "/vendor/" not in f]
imp = re.compile(r"""\bimport\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']""", re.S)
exp_cache = {}
def exports(path):
    if path in exp_cache: return exp_cache[path]
    s = open(path, encoding="utf-8").read()
    names = set(re.findall(r"\bexport\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)", s))
    for block in re.findall(r"\bexport\s*\{([^}]*)\}", s, re.S):
        for part in block.split(","):
            part = part.strip()
            if part: names.add(part.split(" as ")[-1].strip())
    for m in re.finditer(r"\bexport\s+(?:const|let|var)\s*\{([^}]*)\}", s):
        names.update(x.strip().split(":")[-1].strip() for x in m.group(1).split(",") if x.strip())
    star = re.findall(r"""\bexport\s*\*\s*from\s*["']([^"']+)["']""", s)
    exp_cache[path] = (names, star, P(path).parent)
    return exp_cache[path]
def all_exports(path, seen=None):
    seen = seen or set()
    if path in seen or not os.path.exists(path): return set()
    seen.add(path)
    names, star, d = exports(path)
    out = set(names)
    for s_ in star:
        out |= all_exports(os.path.normpath(str(d / s_.split("?")[0])).replace("\\", "/"), seen)
    return out
bad = 0
for f in code:
    s = open(f, encoding="utf-8").read()
    d = P(f).parent
    for m in imp.finditer(s):
        spec = m.group(2).split("?")[0]
        if not spec.startswith("."): continue
        target = os.path.normpath(str(d / spec)).replace("\\", "/")
        if not os.path.exists(target):
            if "generated/system-strings" in target or "vendor" in target: continue
            print("MISSING", f, spec); bad += 1; continue
        have = all_exports(target)
        for n in m.group(1).split(","):
            n = re.sub(r"/\*.*?\*/|//.*", "", n).strip()
            if not n: continue
            n = n.split(" as ")[0].strip()
            if n not in have:
                print("NOEXPORT", f, n, "from", spec); bad += 1
print("problems", bad)
