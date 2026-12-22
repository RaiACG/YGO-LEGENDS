"""Bottomless Purse keeps Champion Trophy's shadow relic picks: up to 3 per boss (user, 2026-12-21, after Deity of the
「 」 on Discord, Dec 20: fusing the trophy into a coins-only relic doubled the bosses needed to collect fusions in Endless)."""
import sys, uuid, random, shutil
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import storage, campaign as g, cursed_relics
from content import ARTIFACTS

base = ROOT / 'temp' / ('purse-' + uuid.uuid4().hex)
base.mkdir(parents=True)
storage.ROOT = base
g.SAVE = base / 'run.json'
g.RUNTIME = base / 'runtime'
g.RUNTIME.mkdir()
rng = random.Random(21)
checks = 0


def ok(value, why):
    global checks
    assert value, why
    checks += 1


def boss_run(artifacts):
    run = g.new_run(0, rng)
    run.update(stage='shop', round=2, gold=100, artifacts=list(artifacts), cursed_artifacts=[], shop=[])
    cursed_relics.create_offer(run, rng)
    ok(cursed_relics.pending(run) and len(run['cursed_offer']['options']) == 3, 'a boss offers 3 shadow relics')
    return run


def must_fail(fn, *args):
    try:
        fn(*args)
    except ValueError:
        return
    raise AssertionError('expected a ValueError from ' + fn.__name__)


try:
    text = ARTIFACTS['bottomless_purse'][2]
    ok(text == 'Earn 80 additional coins after each victory, and 80 more after each boss victory. You can select up to 3 '
       'shadow relics after each boss fight.', text)

    # With the purse: all 3 offered shadow relics can be taken; the 2nd and 3rd are optional.
    run = boss_run(['bottomless_purse'])
    options = list(run['cursed_offer']['options'])
    must_fail(cursed_relics.skip, run)
    cursed_relics.choose(run, options[0], rng)
    ok(run['cursed_offer']['extra_picks'] == 2 and run['cursed_offer']['options'] == options[1:], 'two more picks are left')
    ok(not run['shop'], 'no shop while picks are left')
    cursed_relics.choose(run, options[1], rng)
    ok(run['cursed_offer']['extra_picks'] == 1 and run['cursed_offer']['options'] == [options[2]], 'the third pick is left')
    cursed_relics.choose(run, options[2], rng)
    ok(not cursed_relics.pending(run) and run['cursed_artifacts'] == options and run['shop'], 'three picks, then the shop')

    # Skipping after the second pick.
    run = boss_run(['bottomless_purse'])
    options = list(run['cursed_offer']['options'])
    cursed_relics.choose(run, options[2], rng)
    cursed_relics.choose(run, options[0], rng)
    cursed_relics.skip(run, rng)
    ok(not cursed_relics.pending(run) and run['cursed_artifacts'] == [options[2], options[0]] and run['shop'], 'skip the third')

    # Skipping right after the first pick.
    run = boss_run(['bottomless_purse'])
    key = run['cursed_offer']['options'][1]
    cursed_relics.choose(run, key, rng)
    cursed_relics.skip(run, rng)
    ok(not cursed_relics.pending(run) and run['cursed_artifacts'] == [key], 'skip the second and third')

    # The boss whose pick fuses the trophy into the purse still gives the trophy's one extra pick (counted before the
    # fusion); the next boss gives the purse's two.
    run = boss_run(['champion_trophy', 'urn'])
    run['cursed_offer']['options'] = ['cursed_loaded_purse'] + [k for k in run['cursed_offer']['options'] if k != 'cursed_loaded_purse'][:2]
    cursed_relics.choose(run, 'cursed_loaded_purse', rng)
    ok('bottomless_purse' in run['artifacts'] and 'champion_trophy' not in run['artifacts'], run['artifacts'])
    ok(cursed_relics.pending(run) and run['cursed_offer']['extra_picks'] == 1, 'the fusing boss: one extra pick')
    cursed_relics.skip(run, rng)
    run.update(round=5, shop=[])
    cursed_relics.create_offer(run, rng)
    first = run['cursed_offer']['options'][0]
    cursed_relics.choose(run, first, rng)
    ok(run['cursed_offer']['extra_picks'] == 2, 'the next boss: two extra picks')

    # Without the purse or trophy nothing changes: one mandatory pick.
    run = boss_run([])
    cursed_relics.choose(run, run['cursed_offer']['options'][0], rng)
    ok(not cursed_relics.pending(run) and run['shop'], 'one pick without them')
    print(f'PASS Bottomless Purse shadow relic picks: {checks} checks')
finally:
    shutil.rmtree(base, ignore_errors=True)
