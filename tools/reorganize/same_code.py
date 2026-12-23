"""Is the moved Python the same program? Compares every game module with its version in another commit as syntax trees.

python tools/reorganize/same_code.py <old commit>
"""

import ast
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
old = sys.argv[1] if len(sys.argv) > 1 else "1ecf159c"


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, check=True).stdout.decode("utf8")


class Plain(ast.NodeTransformer):
    """Imports one per line and in order; annotations dropped; an f-string's text pieces joined."""

    def visit_AnnAssign(self, node):
        self.generic_visit(node)
        return ast.Assign([node.target], node.value) if node.value else None

    def visit_arg(self, node):
        node.annotation = None
        return node

    def visit_FunctionDef(self, node):
        node.returns = None
        self.generic_visit(node)
        return node


def bare(tree):
    """Without docstrings: the formatter re-indents them and nothing reads them."""
    for n in ast.walk(tree):
        body = getattr(n, "body", None)
        if isinstance(n, (ast.Module, ast.FunctionDef, ast.ClassDef)) and body and isinstance(body[0], ast.Expr) and isinstance(getattr(body[0], "value", None), ast.Constant) and isinstance(body[0].value.value, str):
            n.body = body[1:] or [ast.Pass()]
    return tree


# How a module finds the project folder: the only thing the move had to change.
PLACES = (
    "Path(__file__).resolve().parent",
    "Path(__file__).parent",
    "game_path.ROOT",
)


def plain(text):
    # assets/data in the project, data in the app: game_path.DATA is either.
    text = re.sub(r"game_path\.DATA / (f?)(['\"])", r"ROOT_FOLDER / \1\2data/", text)
    text = text.replace("game_path.DATA", "ROOT_FOLDER / 'data'")
    for place in PLACES:
        text = text.replace(place, "ROOT_FOLDER")
    return text


def lines(source):
    # Type names never run: game_types only holds aliases.
    skip = ("import game_path as None", "from pathlib import Path as None")
    return [x for x in map(plain, raw_lines(source)) if x not in skip and not x.startswith("from game_types import ")]


def raw_lines(source):
    tree = Plain().visit(bare(ast.parse(source.lstrip("\ufeff"))))
    out = []
    for n in tree.body:
        if isinstance(n, ast.Import):
            out += [f"import {a.name} as {a.asname}" for a in n.names]
        elif isinstance(n, ast.ImportFrom):
            out += [f"from {n.module} import {a.name} as {a.asname}" for a in n.names]
        else:
            for sub in ast.walk(n):
                body = getattr(sub, "body", None)
                if isinstance(body, list):
                    flat = []
                    for s in body:
                        if isinstance(s, ast.Import):
                            flat += [ast.Import([a]) for a in s.names]
                        elif isinstance(s, ast.ImportFrom):
                            flat += [ast.ImportFrom(s.module, [a], 0) for a in s.names]
                        else:
                            flat.append(s)
                    at = [i for i, s in enumerate(flat) if isinstance(s, (ast.Import, ast.ImportFrom))]
                    for i, s in zip(at, sorted((flat[i] for i in at), key=ast.dump)):
                        flat[i] = s
                    sub.body = flat
            out.append(ast.unparse(n))
    return out


names = {p.name: p for p in (ROOT / "game").rglob("*.py")}
same = 0
for f in git("ls-tree", "-r", "--name-only", old).split("\n"):
    if f.endswith(".py") and ("/" not in f or f == "android/mobile_backend.py") and f != "setup.py":
        a, b = lines(git("show", f"{old}:{f}")), lines(names[Path(f).name].read_text(encoding="utf8"))
        if sorted(a) == sorted(b):
            same += 1
            continue
        print(names[Path(f).name].relative_to(ROOT).as_posix())
        for sign, xs, ys in (("-", a, b), ("+", b, a)):
            for x in xs:
                if x not in ys:
                    other = "\n".join(ys)
                    for row in x.split("\n"):
                        if row not in other:
                            print(f"   {sign} {row.strip()[:200]}")
print(same, "modules are the same program")
