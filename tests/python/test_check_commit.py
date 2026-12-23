"""The commit check (tools/style/check_commit.py): where new files may go and how they start."""

import importlib.util
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "tools/style/check_commit.py"
spec = importlib.util.spec_from_file_location("check_commit", SCRIPT)
check_commit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check_commit)


@pytest.mark.parametrize(
    "path",
    [
        "notes.txt",
        "game/new_rules.py",
        "android/web/helper.js",
        "android/web/src/helper.js",
        "_legacy/tests/game/test_new.py",
        "tools/test_new.py",
    ],
)
def test_misplaced_files_are_refused(path):
    assert check_commit.placement_problem(path)


@pytest.mark.parametrize(
    "path",
    [
        "game/relics/new_relics.py",
        "android/web/src/shop/helper.js",
        "tests/python/test_new.py",
        "tests/js/new.test.mjs",
        "assets/img/relics/new.png",
        "tools/new_tool.py",
    ],
)
def test_well_placed_files_pass(path):
    assert check_commit.placement_problem(path) is None


def test_new_code_needs_an_opening_comment_and_a_sane_length():
    path = "game/relics/new_relics.py"
    assert check_commit.new_file_problems(path, "import json\n")
    assert check_commit.new_file_problems(path, '"""New relics."""\n' * 1600)
    assert not check_commit.new_file_problems(path, '"""New relics."""\n')
