"""Pure Chaos never names a randomized card (flag a50caf76, 0.2.63: "I killed my opponent and now the game is frozen. Text
saying one of my randomized monsters didn't exist appeared briefly").

After a won duel finish_duel rolls Pure Chaos a new effect (pure_chaos.after_duel). A named-card effect ("While you control a
face-up ...", "At the start of the Duel: Add 1 ...") could pick a randomized card of the Deck; the relic blocks' check then
raised 'no card is named "A training on the traveling person"' (a bootleg name), the result never reached the run and the
won duel stayed on screen. A randomized card with a real card's borrowed name ("Regenerating Mummy") passed the check but
meant the real card. Now named effects only pick real cards, and a kept effect that names a randomized card is rolled again.
  python/python.exe tools/test_pure_chaos_random_cards_dec19.py"""
import random
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import storage
import campaign as g

TMP = Path(tempfile.mkdtemp(prefix='pure-chaos-random-'))
storage.ROOT = TMP
g.SAVE = TMP / 'run.json'
import content
import mod_relic_blocks as mrb
import pure_chaos as pc
import random_cards

p = storage.profile()
p['unlocked'] = content.PLAYABLE_IDS
p['variants_unlocked'] = True
storage.write(TMP / 'profile.json', p)
checks = 0


def ok(value, why):
    global checks
    assert value, why
    checks += 1


NAMED = {'while_card', 'open_named', 'gy_named'}
ok(NAMED <= set(pc.TEMPLATES), 'the named-card templates exist')

# A Mokuba Kaiba run (as in the flag) with a Random Pack's 9 randomized cards in its Deck.
# Bootleg names come now and then (randomizer.bootleg_names): the first pack seed that deals one.
for seed in range(200):
    run = g.new_run(24, random.Random(1))
    run['pool'] += random_cards.open_pack(run, random.Random(seed))
    if any(g.BY_ID[c]['name'] not in mrb.card_codes() for c in run['pool'] if random_cards.is_random(c)):
        break
run['selected'] = list(range(len(run['pool'])))
deck = pc.deck_ids(run)
randomized = [cid for cid in dict.fromkeys(deck) if random_cards.is_random(cid)]
ok(len(randomized) == 9, 'the Deck holds the 9 randomized cards')
real_name = {cid for cid in randomized if g.BY_ID[cid]['name'] in mrb.card_codes()}
ok(len(real_name) < len(randomized), 'some randomized cards have a name no real card has (as in the flag)')

# 1. No named-card template offers a randomized card (before: open_named offered the bootleg card, and its effect raised
# 'no card is named "..."'), named effects never pick one, and every effect passes the blocks' check and writes Lua.
subs = pc.subjects(deck)
for key in NAMED:
    ok(not set(pc.TEMPLATES[key][1](deck, subs)) & set(randomized), f'{key} offers no randomized card')
named = 0
for seed in range(600):
    effect = pc.generate(deck, random.Random(seed))
    mrb.check(effect['blocks'])
    mrb.lua(effect['blocks'])
    if effect['template'] in NAMED:
        named += 1
        ok(not set(effect['touches']) & set(randomized), f'seed {seed}: {effect["text"]}')
ok(named > 20, f'named effects were rolled ({named})')

# 2. A Deck of randomized cards only (Copycat's Randomizer) never rolls a named effect, and still gets one.
copy = g.new_run(37, random.Random(3), variant=1)
g.auto_deck(copy)
only = pc.deck_ids(copy)
ok(only and all(random_cards.is_random(c) for c in only), 'a Deck of randomized cards only')
for seed in range(200):
    effect = pc.generate(only, random.Random(seed))
    ok(effect and effect['template'] not in NAMED, f'seed {seed}: no named effect for randomized cards ({effect and effect["text"]})')
    mrb.check(effect['blocks'])

# 3. finish_duel after a win: the roll no longer stops it (the flag's freeze).
run['artifacts'] = ['pure_chaos']
for seed in range(40):
    r = dict(run, pool=list(run['pool']), artifacts=['pure_chaos'], round=3)
    request = g.prepare_duel(r, random.Random(seed))
    g.finish_duel(r, {'protocol': 1, 'id': request['id'], 'winner': 0, 'lp': 2000, 'events': []}, random.Random(seed))
    ok(r['stage'] in ('shop', 'complete'), 'the won duel reaches the shop')
    ok(not set(pc.current(r)['touches']) & set(randomized) or pc.current(r)['template'] not in NAMED, 'no randomized card named')

# 4. A run saved before this fix with an effect naming a randomized card rolls a new one before it is used.
bootleg = next(c for c in randomized if c not in real_name)
name = g.BY_ID[bootleg]['name']
run[pc.KEY] = dict(template='while_card', text=f'While you control a face-up "{name}", monsters you control gain 300 ATK.',
                   touches=[bootleg], blocks=[{'if': [{'k': 'control_card', 'card': name}], 'do': [{'k': 'boost_atk', 'monster': 'any', 'n': 300}]}])
ok(pc._stale(run), 'the old effect counts as stale')
pc.before_duel(run, random.Random(5))
ok(pc.current(run)['touches'] != [bootleg] and not pc._broken(pc.current(run)), 'and is rolled again before the duel')
pc.lua(run)
if real_name:
    borrowed = next(iter(real_name))
    run[pc.KEY] = dict(template='open_named', text='', touches=[borrowed],
                       blocks=[{'when': {'k': 'duel_start'}, 'do': [{'k': 'named_from_deck', 'card': g.BY_ID[borrowed]['name'], 'to': 'hand'}]}])
    ok(pc._broken(run[pc.KEY]), 'a borrowed real name on a randomized card is not kept either')
# A real named card is kept.
real = next(c for c in dict.fromkeys(deck) if not random_cards.is_random(c) and g.BY_ID[c]['data']['type'] & 1)
run[pc.KEY] = dict(template='while_card', text='', touches=[real],
                   blocks=[{'if': [{'k': 'control_card', 'card': g.BY_ID[real]['name']}], 'do': [{'k': 'boost_atk', 'monster': 'any', 'n': 300}]}])
ok(not pc._stale(run), 'an effect naming a real Deck card is kept')

print(f'Pure Chaos with randomized cards: {checks} checks passed ({named} named effects rolled)')
