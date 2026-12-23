"""Randomized cards the 500-card engine audit (seed 20261220, Dec 20) found doing something their text does not say,
each reproduced in the engine before it was fixed (tools/test_randomizer_audit.mjs passes all three now):

  1. "Regenerating Mummy" was dealt "You can Special Summon this card from your hand by banishing 1 EARTH monster from
     your GY or field" without "Cannot be Normal Summoned/Set.": the Summon rule's script (EnableReviveLimit) never lets
     it be Normal Summoned, like the real cards it comes from (Spirit of Flames, Vandalgyon, Mazera DeVille). The text
     now says it (randomizer.REVIVE_LIMIT, _say_no_normal); about 1 Effect Monster in 250 lacked it.
  2. "D. Human": "During your Standby Phase: Place 1 counter on this card" never placed one (place_counter_self gave
     the counter permit as EFFECT_COUNTER_PERMIT alone; the code must carry the counter type).
  3. A Normal Spell "Place this card on top of your Deck" went to the GY instead (self_to_deck_top did not call
     CancelToGrave, as the real cards' scripts do).

  python/python.exe -B tools/test_randomizer_audit_fixes_dec21.py"""
import re
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'tools'))
import randomizer as R
import randomizer_audit_cards as A

fails = []
def check(ok, what):
    print(('ok   ' if ok else 'FAIL ') + what)
    if not ok:
        fails.append(what)

LUA = (ROOT / 'data' / 'randomizer' / 'randomizer.lua').read_text(encoding='utf-8')
MOD_LUA = (ROOT / 'mod-maker' / 'game' / 'lua' / 'randomizer.lua').read_text(encoding='utf-8')
check(LUA == MOD_LUA, 'the Mod Maker copy of randomizer.lua matches data/randomizer/randomizer.lua')

# 1. every Summon rule whose script calls EnableReviveLimit is in REVIVE_LIMIT (and nothing else is)
START = re.compile(r'(?m)^(?:\t|R\.Rule\.)(\w+)=\{reg=function')
NEXT = re.compile(r'(?m)^(?:\t\w+=\{reg=function|R\.\w+\.\w+=)')
revive = set()
for m in START.finditer(LUA):
    end = NEXT.search(LUA, m.end())
    if 'EnableReviveLimit' in LUA[m.end():end.start() if end else len(LUA)]:
        revive.add(m.group(1))
for m in re.finditer(r'(?m)^R\.Rule\.(\w+)=R\.Rule\.(\w+)\s*$', LUA):
    if m.group(2) in revive:
        revive.add(m.group(1))
ALL = {**R.ACTS, **R.AURAS, **R.LIMITS}
lua_set = {k for k in revive if 'm_main' in ALL.get(k, {}).get('fits', ())}
check(lua_set == R.REVIVE_LIMIT, f'REVIVE_LIMIT is every Effect Monster Summon rule with EnableReviveLimit '
      f'(missing {sorted(lua_set - R.REVIVE_LIMIT)}, extra {sorted(R.REVIVE_LIMIT - lua_set)})')

# Regenerating Mummy's effect, as dealt (audit card 191000492)
log = []
mummy = [{'kind': 'rule', 'conds': [], 'costs': [], 'acts': [{'k': 'ss_banish_attr_gy_or_field', 'n': 1, 'attr': 'EARTH', 'field': True}], 'limits': [], 'others': []}]
R._say_no_normal(mummy, 'm_main', log)
text = R._deal_text({'slot': 'm_main', 'name': 'X', 'effects': mummy})
check(text.startswith('Cannot be Normal Summoned/Set. You can Special Summon this card from your hand by banishing 1 EARTH'), f'Regenerating Mummy says it: {text!r}')
before = [{'kind': 'rule', 'conds': [], 'costs': [], 'acts': [{'k': 'ss_banish_attr_gy', 'attr': 'WATER'}], 'limits': [{'k': 'cannot_normal'}], 'others': []}]
R._say_no_normal(before, 'm_main', log)
check(sum(p['k'] == 'cannot_normal' for e in before for p in e['limits']) == 1, 'a card that already says it is left alone')
ritual = [{'kind': 'rule', 'conds': [], 'costs': [], 'acts': [{'k': 'ss_banish_attr_gy', 'attr': 'WATER'}], 'limits': [], 'others': []}]
R._say_no_normal(ritual, 'm_ritual', log)
check(not ritual[0]['limits'], 'a Ritual Monster (never Normal Summoned anyway) is left alone')

SAYS = re.compile(r'Cannot be (?:Normal )?Summoned|cannot be Normal Summoned|Must be Special Summoned|Cannot be Summoned unless|cannot be Normal Set|Requires \d+ Tributes', re.I)
bad, count, normal_timing = [], 0, []
for seed in (20261221, 20261222):
    for c in A.batch(2000, seed):
        if c.get('slot') != 'm_main':
            continue
        keys = {p['k'] for e in (c.get('effects') or [c.get('parts') or {}]) for cat in R.CATEGORIES for p in e.get(cat, [])}
        if keys & R.REVIVE_LIMIT:
            count += 1
            if not SAYS.search(c.get('desc') or ''):
                bad.append((c['name'], c['desc'][:120]))
            if R.NORMAL_SELF.search(c.get('desc') or ''):
                normal_timing.append((c['name'], c['desc'][:120]))
check(count > 0 and not bad, f'4,000 cards: each of the {count} Effect Monsters with such a Summon rule says "Cannot be Normal Summoned/Set" {bad[:3]}')
check(not normal_timing, f'and none of them has a Normal Summon timing {normal_timing[:3]}')

# 2. and 3. the scripts
body = LUA[LUA.index('R.Act.place_counter_self='):LUA.index('R.Act.damage_destroyer_per_counter=')]
check('permit:SetCode(EFFECT_COUNTER_PERMIT+ct)' in body, 'place_counter_self permits its own counter type (D. Human)')
body = LUA[LUA.index('R.Act.self_to_deck_top='):LUA.index('R.State.hand_at_most=')]
check(body.index('CancelToGrave') < body.index('SendtoDeck'), 'self_to_deck_top keeps a resolving Spell/Trap from the GY before it goes to the Deck')

print(f'\n{len(fails)} failed' if fails else '\nall ok')
sys.exit(1 if fails else 0)
