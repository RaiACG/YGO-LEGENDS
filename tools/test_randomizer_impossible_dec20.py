"""Randomizer bugs from Discord, Dec 20 (#bugs-and-glitches and #randomized-card-gallery):

  1. impossible effects: UsagiNezumi's Ritual Monster "Kotodama" read "When this card is Normal Summoned, Trap Cards
     cannot be activated in response"; real birb's "Goddess with the Third Eye" read "When this card is Special Summoned
     by its own effect: Draw 1 card" with nothing that Special Summons it. Every class found in 8,000-card batches is
     checked (randomizer.impossible_effect), and only what can never work (user, Dec 20): Normal/Tribute Summon timings
     and rules on Fusion and Ritual Monsters, a Fusion Monster in the hand or Deck, a Ritual Monster Special Summoned
     from the hand by an effect that keeps its Summoning conditions, Normal Summon timings on a card that "Cannot be
     Normal Summoned/Set", and "by its own effect" with no effect that could Special Summon it.
  2. amounts of 1: Charlie's and GNiko's "This card gains 1 ATK for each Machine monster on the field" (Perfect Machine
     King's real piece had no amount; the text said 1, the script used 500). Every amount a piece prints is the one its
     script uses, no amount is below 50, and "gains 1" is a rare joke (ONE_ATK). Saved cards say what they do.

  python/python.exe -B tools/test_randomizer_impossible_dec20.py"""
import random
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

def eff(kind='activated', **o):
    return {'kind': kind, 'conds': [], 'costs': [], 'acts': [], 'limits': [], 'others': [], **o}

# 1. the reported cards and each class, built by hand
kotodama = [eff('continuous', acts=[{'k': 'no_traps_on_normal_summon'}])]
check(R.impossible_effect(kotodama, 'm_ritual') is not None, 'Ritual Monster: "When this card is Normal Summoned, ..." is refused')
check(R.impossible_effect(kotodama, 'm_main') is None, 'the same rule on an Effect Monster is kept')
goddess = [eff(conds=[{'k': 'ss_by_own_effect'}], acts=[{'k': 'draw', 'n': 1}])]
check(R.impossible_effect(goddess, 'm_main') is not None, '"Special Summoned by its own effect" with nothing that Summons it is refused')
with_ss = goddess + [eff(acts=[{'k': 'ss_self_from_hand'}], costs=[{'k': 'discard', 'n': 1}])]
check(R.impossible_effect(with_ss, 'm_main') is None, '... and kept beside "Special Summon this card from your hand"')
must = [eff('continuous', acts=[{'k': 'must_be_ss_by_own_effect'}], limits=[{'k': 'cannot_normal'}])]
check(R.impossible_effect(must, 'm_main') is not None, '"Must first be Special Summoned by its own effect" alone is refused')
ben_kei = [eff('rule', limits=[{'k': 'cannot_normal'}], acts=[{'k': 'gilasaurus_ss_proc'}]),
           eff(conds=[{'k': 'summoned'}], acts=[{'k': 'draw', 'n': 1}])]
check(R.impossible_effect(ben_kei, 'm_main') == (1, 'a card that cannot be Normal Summoned is never Normal or Tribute Summoned'),
      '"Cannot be Normal Summoned/Set." with "If this card is Normal Summoned" refuses the timing')
check(R.impossible_effect([eff(conds=[{'k': 'flip_summoned'}], acts=[{'k': 'draw', 'n': 1}])] + ben_kei[:1], 'm_main') is None,
      '... a Flip Summon can still happen (an effect turned it face-down)')
tongyo = [eff(acts=[{'k': 'ss_self_from_hand'}], costs=[{'k': 'discard', 'n': 1}])]
check(R.impossible_effect(tongyo, 'm_fusion') is not None and R.impossible_effect(tongyo, 'm_ritual') is not None,
      'Fusion / Ritual Monster: "Special Summon this card from your hand" (keeps Summoning conditions) is refused')
proper = [eff(acts=[{'k': 'ss_self_hand_deck_proper'}])]
check(R.impossible_effect(proper, 'm_ritual') is None, '... the variant that ignores Summoning conditions works on a Ritual Monster and stays')
revive = [eff(conds=[{'k': 'destroyed'}], acts=[{'k': 'ss_filtered', 'zone': 'gy', 'filter': 'monster'}])]
check(R.impossible_effect(goddess + revive, 'm_main') is None,
      '"by its own effect" stays beside an effect that could Special Summon it from the GY')

# 2. batches made the way a run makes them: no impossible effect, no amount below 50 but the rare joke
NS = re.compile(r'this card (?:is|was) (?:Normal|Tribute) Summoned|Normal Summon(?:/Set)? this card|this card can (?:only )?be Normal Summoned')
cards = [c for seed in (20261220, 20261221, 20261222) for c in A.batch(1500, seed)]
bad = []
for c in cards:
    effects = c.get('effects') or ([c['parts']] if (c.get('parts') or {}).get('acts') else [])
    if effects and c.get('slot') in R.MONSTER_SLOTS and R.impossible_effect(effects, c['slot']):
        bad.append((c['name'], c['slot'], R.impossible_effect(effects, c['slot'])))
    d = c.get('desc') or ''
    if c.get('slot') in ('m_fusion', 'm_ritual') and NS.search(d):
        bad.append((c['name'], c['slot'], d[:120]))
check(not bad, f'{len(cards)} cards: no effect that can never be used ({bad[:3]})')
low = re.compile(r'(?<![\w/.-])([1-9]\d?) (?:ATK|DEF|LP|damage)\b')
small = [(c['name'], c.get('desc', '')[:120]) for c in cards for m in low.finditer(c.get('desc') or '')
         if m.group(1) != '1' or not re.search(r'gains? (?:[^.]*? and )?1 (?:ATK|DEF)\b', c.get('desc') or '')]
check(not small, f'no ATK, DEF, LP or damage amount below 50 ({small[:3]})')
ones = sum(1 for c in cards if re.search(r'\bgains? (?:\d+ ATK and )?1 (?:ATK|DEF)\b', c.get('desc') or ''))
check(ones <= len(cards) * .01, f'"gains 1" is rare: {ones} of {len(cards)} cards')

# 3. the real pieces: none prints an amount its script does not use
missing = []
for key, bag in R.DECK['bags'].items():
    missing += [q['k'] for q in bag if R._amount_missing(key.split('|')[1], q)]
for sh in R.DECK['shells']:
    missing += [q['k'] for e in sh['an'] for cat in R.CATEGORIES for q in e.get(cat, []) if R._amount_missing(cat, q)]
for cat, blocks in R.CATEGORIES.items():
    missing += [k for k, m in blocks.items() for u in m.get('templates') or [] if R._amount_missing(cat, {'k': k, **u[1]})]
check(not missing, f'every real piece that prints an amount has one ({sorted(set(missing))})')
pmk = [q for sh in R.DECK['shells'] if sh.get('st') == [8, 2700, 1500] for e in sh['an'] for q in e.get('acts', []) if q['k'] == 'self_atk_per_field_race']
check(pmk and all(q.get('n') == 500 for q in pmk), 'Perfect Machine King\'s piece gains 500 for each Machine monster, like its script')
for k, ladder in ((k, m.get('n')) for cat in R.CATEGORIES.values() for k, m in cat.items()):
    if isinstance(ladder, tuple) and ladder and R.AMOUNT_TEXT.search(' '.join(str(R.CATEGORIES[c].get(k, {}).get(x, '')) for c in R.CATEGORIES for x in ('text', 'gen_text', 'tclause'))):
        if min(ladder) < 50:
            check(False, f'{k}: lowest amount {min(ladder)}')
lua = (ROOT / 'data' / 'randomizer' / 'randomizer.lua').read_text(encoding='utf8')
for k, n in R.REAL_AMOUNTS.items():
    body = lua[lua.index(f'\t{k}=function'):][:600]
    check(f'(p.n or {n})' in body, f'{k}: its script\'s default amount is {n}, the one filled in')

# 4. the joke amount: the piece and its text say 1
class Always:
    def random(self):
        return 0.0
parts = {'conds': [], 'costs': [], 'acts': [{'k': 'self_atk_per_field_race', 'race': 'Machine', 'n': 300}], 'limits': [], 'others': []}
R._one_atk(Always(), [parts], [])
text = R.effect_text({'slot': 'm_main', 'name': 'X', 'parts': parts})
check(parts['acts'][0]['n'] == 1 and 'gains 1 ATK' in text, f'the rare joke amount: {text}')

# 5. a saved card from before the fix says the amount its script used
old = {'id': R.FIRST_ID, 'slot': 'm_main', 'name': 'Ancient Tool', 'kind': 'monster',
       'effects': [eff('continuous', whole=True, acts=[{'k': 'self_atk_per_field_race', 'race': 'Machine'}])],
       'desc': 'This card gains 1 ATK for each Machine monster on the field.'}
old['parts'] = {c: old['effects'][0].get(c, []) for c in R.CATEGORIES}
R.fill_missing_amounts([old])
check(old['desc'] == 'This card gains 500 ATK for each Machine monster on the field.', f'an old card\'s text: {old["desc"]}')
check(old['effects'][0]['acts'][0]['n'] == 500, 'an old card\'s piece holds the amount its script used')

print(f'\n{len(fails)} failed' if fails else '\nall passed')
sys.exit(1 if fails else 0)
