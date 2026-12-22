"""Blindfold, the boss curse of 2026-12-21 (the user's Discord idea of Dec 19), on the campaign side: its texts, that it
never stacks, and the marker the duel script carries for the client (base 50%, amplified every monster). What the player
sees in the duel is checked in the real core by android/test_blindfold_dec21.mjs.

  python/python.exe tools/test_blindfold_curse.py
"""
import json, random, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import challenge_levels as c, content, feedback_update as f, passives  # noqa: E402

BASE = ('Each monster your opponent controls has a 50% chance to be shown to you as a face-down card, until it declares an '
        'attack or activates its effect.')
AMP = ('Monsters your opponent controls are shown to you as face-down cards, until they declare an attack or activate '
       'their effects.')
checks = 0


def ok(value, why):
    global checks
    assert value, why
    checks += 1


ok(content.CURSES['blindfold'] == ('Blindfold', BASE), content.CURSES.get('blindfold'))
ok(c.curse_description(dict(challenge_level=1), 'blindfold', BASE) == BASE, 'base text below Challenge Level 2')
ok(c.curse_description(dict(challenge_level=2), 'blindfold', BASE) == AMP, 'amplified text from Challenge Level 2')
ui = (ROOT / 'android/web/experience-ui.js').read_text(encoding='utf8')
ok(f'blindfold:"{AMP}"' in ui and "blindfold:'flip-effect'" in ui, 'the duel screen has the amplified text and an icon')

# Never stacks: a second copy would change nothing.
for level in (0, 2, 6):
    ok('blindfold' in f.nonstackable_curses(level), level)
    ok(f.dedupe_curses(['blindfold', 'blindfold'], level) == ['blindfold'], level)
for seed in range(100):
    ok(f.draw_curses(random.Random(seed), 80, 6).count('blindfold') <= 1, seed)

# The duel script carries the marker only while the curse is active: 0.5 base, 1 amplified.
run = dict(curses=[], artifacts=[], challenge_level=0, started_at=42, round=5, loop=0)
marker = re.compile(r'^-- SHADOW_RUN_MASKED (\S+)$', re.M)
ok(not marker.search(passives.script(run)), 'no curse, no marker')
ok(marker.findall(passives.script(dict(run, curses=['blindfold']))) == ['0.5'], 'base: 0.5')
ok(marker.findall(passives.script(dict(run, curses=['blindfold'], challenge_level=2))) == ['1'], 'amplified: 1')
ok(marker.findall(passives.script(dict(run, curses=['blindfold'], challenge_level=6))) == ['1'], 'Challenge Level 6: 1')

# Every language has the name, both texts and the duel log lines.
keys = ['Blindfold', BASE, AMP] + [f'Opponent {k} Summons a monster.' for k in ('Normal', 'Tribute', 'Special', 'Flip')]
for lang in ('de', 'es', 'fr', 'it', 'pt', 'ja', 'ko', 'zh', 'zh-tw', 'tr', 'ar'):
    table = json.loads((ROOT / f'data/i18n/ui/{lang}.json').read_text(encoding='utf8'))
    bundle = json.loads((ROOT / f'android/web/i18n/{lang}.json').read_text(encoding='utf8'))['ui']
    for key in keys:
        ok(table.get(key) and bundle.get(key) == table[key], (lang, key))
print(f'PASS Blindfold curse texts, no stacking, duel marker, translations: {checks} checks')
