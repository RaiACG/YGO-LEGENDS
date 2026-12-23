"""The shapes passed around in the campaign code, for type hints (python -m mypy, set up in pyproject.toml).

Saves and card data are plain JSON, so these name what a dict is rather than list every key: run saves carry keys from every
version since 0.1, and mods add their own.
"""

import random
from types import ModuleType
from typing import Any

# A run as saved in run.json: character, round, pool (card ids), selected (indices into pool), artifacts (relic keys)...
Run = dict[str, Any]
# profile.json: unlocks, achievements, records.
Profile = dict[str, Any]
# One card: id, name, type, level, atk, defense, race, attribute, and the duel engine's numbers under "data".
Card = dict[str, Any]
# Where chance comes from: the random module itself, or a seeded random.Random.
Rng = random.Random | ModuleType
