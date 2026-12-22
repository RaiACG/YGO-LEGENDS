"""Dec 20, R restarts the run at any time (user, 2026-12-19: "make it possible to quick reset by holding R or pressing R
three times in a row but if it's done after the first duel, pop up a confirmation window first").

Backend: android/mobile_backend.restartable allows a restart before the first duel ends, and later only when the player
confirmed (mobile.js sends {confirmed: true} from the confirmation window); never for a finished, secret or Tag run.
Front end: R (held or pressed 3 times) asks first once a duel has ended (restartLater), and the window's Restart
button restarts."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'android')); sys.path.insert(0, str(ROOT))
checks = 0
def ok(cond, msg):
    global checks
    assert cond, msg
    checks += 1

src = (ROOT / 'android/mobile_backend.py').read_text(encoding='utf8')
start = src.index('def restartable(')
scope = {}
exec(src[start:src.index('\ndef ', start + 1)], scope)
restartable = scope['restartable']
fresh = {'round': 0, 'stage': 'draft'}
later = {'round': 2, 'stage': 'routes'}
ok(restartable(fresh), 'before the first duel ends: no question')
ok(not restartable(later), 'after a duel: not without the confirmation')
ok(restartable(later, later=True), 'after a duel, confirmed: restarts')
ok(restartable({'loop': 1, 'round': 0, 'stage': 'shop'}, later=True), 'a later loop, confirmed: restarts')
for run in ({'round': 3, 'stage': 'gameover'}, {'round': 3, 'stage': 'complete'}, {'round': 1, 'secret_challenge': 1},
            {'round': 1, 'history_mode': 'tag'}, None):
    ok(not restartable(run, later=True), ('never', run))
ok("value.get('confirmed')" in src, 'the backend reads the confirmation')

mob = (ROOT / 'android/web/mobile.js').read_text(encoding='utf8')
ok("command('restart-run',{confirmed:true})" in mob, 'restartRun sends the confirmation')
ok('if(!restartLater())return void restartRun()' in mob, 'before the first duel ends R restarts at once')
ok("btn('Restart','restart-run-confirm'" in mob and "a==='restart-run-confirm'" in mob, 'the window asks, Restart restarts')
ok(mob.count('quickRestart()') >= 2, 'both the hold and the three presses go through quickRestart')
print(f'PASS quick restart Dec 20: {checks} checks')
