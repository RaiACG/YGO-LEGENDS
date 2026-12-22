"""Randomized cards reported broken on Discord #bugs-and-glitches, Dec 17.

1. Sigma: a randomized Counter Trap "When a card is activated: Discard 1 card; negate the activation, and if you do,
   destroy that card" never answered a flip (Magician of Faith in the Damage Step, Cyber Jar). Its Lua timing
   (activate_any) answers Spell/Trap Card activations only, which is what the official "a card is activated" means, so
   the text now says "When a Spell/Trap Card is activated" (saved cards too: randomizer.say_spell_trap). Separately,
   randomized negates that are not Counter Traps (monster Quick Effects, Normal/Continuous Traps on "When your opponent
   activates a card or effect") could not be activated in the Damage Step at all; the official rule allows effects that
   negate an activation there, so they get EFFECT_FLAG_DAMAGE_STEP|EFFECT_FLAG_DAMAGE_CAL (randomizer.lua activated()).
2. Sigma: a randomized Quick-Play "Tribute 1 monster you control to gain LP based on its ATK or DEF, then target 1
   face-up monster you control; its DEF becomes ..." gained no LP: Mystik Wok's cost only remembered the stat, the gain
   was Mystik Wok's own action (recover_tribute_stat). The cost's LP is now gained as the effect resolves whenever that
   action is not there, and that action is never dealt without its cost (it gained 0).
3. smloader: a face-up randomized Continuous Trap "During your Standby Phase: You can activate this effect; ..." only
   asked on Always chain (android/web/duel-presentation.js; checked in tools/test_randomizer_flags_dec17.mjs).

  python/python.exe -B tools/test_randomizer_flags_dec17.py
  python/python.exe -B tools/test_randomizer_flags_dec17.py --engine-cards <out.json>   (for the .mjs engine test)"""
import json
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import randomizer as R

E = lambda acts, costs=(), conds=(): {'kind': 'activated', 'conds': list(conds), 'costs': list(costs), 'acts': list(acts), 'limits': [], 'others': []}
COUNTER = E([{'k': 'negate_activation'}], costs=[{'k': 'discard', 'n': 1}], conds=[{'k': 'activate_any'}])
NEGATE_TRAP = E([{'k': 'negate_effect'}], conds=[{'k': 'opp_activate'}])
MARCH = E([{'k': 'set_target_def_to_total_original_def'}], costs=[{'k': 'tribute_recover_stat', 'mode': 'choose'}])
WOK = E([{'k': 'recover_tribute_stat'}], costs=[{'k': 'tribute_recover_stat', 'mode': 'choose'}])
P = lambda acts, costs=(): {'conds': [], 'costs': list(costs), 'acts': list(acts), 'limits': [], 'others': []}

fails = []


def check(ok, what):
    print(('ok   ' if ok else 'FAIL ') + what)
    if not ok:
        fails.append(what)


def text(slot, effect):
    return R._deal_text({'slot': slot, 'name': 'Flags Dec 17', 'effects': [effect]})


def generator_checks():
    t = text('t_counter', COUNTER)
    check(t == 'When a Spell/Trap Card is activated: Discard 1 card; negate the activation, and if you do, destroy that card.', f'report 1 text: {t}')
    # A card saved before the fix gets the new timing text; others keep theirs.
    old = {'id': R.FIRST_ID + 997001, 'slot': 't_counter', 'effects': [COUNTER],
           'desc': 'When a card is activated: Discard 1 card; negate the activation, and if you do, destroy that card.'}
    R.say_spell_trap([old])
    check(old['desc'] == t, f'saved card text: {old["desc"]}')
    other = {'id': R.FIRST_ID + 997002, 'slot': 't_normal', 'effects': [NEGATE_TRAP], 'desc': 'When a card is activated: x.'}
    R.say_spell_trap([other])
    check(other['desc'] == 'When a card is activated: x.', 'a card without activate_any keeps its text')
    check('say_spell_trap' in (ROOT / 'random_cards.py').read_text(encoding='utf8'), 'random_cards._register runs it for saved runs')
    for lang in ('ar', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'tr', 'zh', 'zh-tw'):
        units = json.loads((ROOT / f'android/web/i18n/random/{lang}.json').read_text(encoding='utf8'))['units']
        check(all(units.get(f'When a Spell/Trap Card is activated{p}') for p in ':,'), f'{lang} translates the new timing')

    # Report 2: the cost's own LP; Mystik Wok's action never dealt alone; its text says the LP once.
    t = text('s_quick', MARCH)
    check(t.startswith('Tribute 1 monster you control to gain LP based on its ATK or DEF'), f'report 2 text: {t}')
    t = text('s_quick', WOK)
    check(t == "Tribute 1 monster you control; gain LP equal to the Tributed monster's ATK or DEF.", f'Mystik Wok copy says the LP once: {t}')
    check(not R._deal_ok(P([{'k': 'recover_tribute_stat'}]), 's_quick', 'activated'), 'refused: the LP gain without its Tribute cost')
    check(R._deal_ok(P([{'k': 'recover_tribute_stat'}], [{'k': 'tribute_recover_stat', 'mode': 'choose'}]), 's_quick', 'activated'), 'Mystik Wok whole is still dealt')

    lua = (ROOT / 'data/randomizer/randomizer.lua').read_text(encoding='utf8')
    check("p.k=='tribute_recover_stat' then cost_lp=true" in lua and 'R.TributeLP[e]=useatk and atk or def' in lua and 'R.TributeLP[e]=n' in lua,
          'randomizer.lua gains the cost\'s LP as the effect resolves')
    check('evt.code==EVENT_CHAINING and (cat&CATEGORY_NEGATE)~=0 then prop=prop|EFFECT_FLAG_DAMAGE_STEP|EFFECT_FLAG_DAMAGE_CAL' in lua,
          'randomizer.lua: negating an activation is allowed in the Damage Step')
    check((ROOT / 'mod-maker/game/lua/randomizer.lua').read_text(encoding='utf8') == lua, 'Mod Maker copy matches')


def base(kind, slot, seed):
    rng = random.Random(seed)
    ids = iter(range(R.FIRST_ID + 500000, R.FIRST_ID + 900000))
    while True:
        for c in R.make_card(random.Random(rng.random()), lambda: next(ids), set(), kind=kind):
            if c.get('slot') == slot:
                return c


def engine_cards():
    out = []
    for i, (name, kind, slot, effect) in enumerate((('negate', 'trap', 't_normal', NEGATE_TRAP),
                                                    ('march', 'spell', 's_quick', MARCH),
                                                    ('wok', 'spell', 's_quick', WOK))):
        a = json.loads(json.dumps(base(kind, slot, 7 + i)))
        a['id'] = R.FIRST_ID + 997100 + i
        a['effects'] = [effect]
        a['desc'] = R._deal_text(a)
        a['strings'] = R._strings(a)
        g = R.as_game_card(a)
        g['case'] = name
        out.append(g)
    return out


if __name__ == '__main__':
    if sys.argv[1:2] == ['--engine-cards']:
        Path(sys.argv[2]).write_text(json.dumps(engine_cards(), ensure_ascii=False), encoding='utf8')
        sys.exit(0)
    generator_checks()
    print(f'\n{len(fails)} failure(s)' if fails else '\nPASS randomized-card flags Dec 17 (texts, saved cards, dealing)')
    sys.exit(1 if fails else 0)
