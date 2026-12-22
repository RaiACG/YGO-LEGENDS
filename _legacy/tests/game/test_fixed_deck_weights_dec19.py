"""Fixed-Deck relic weights, Dueling Engine exclusions and randomized archetype members (user, 2026-12-19).
Run: python -B tools/test_fixed_deck_weights_dec19.py"""
import random,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import campaign as g,content,archetype_relics as a,relic_affinity as ra,campaign_expansion as ce,approved_relics as ap

ENGINE=next(i for i,c in enumerate(content.CHARACTERS) if c.get('engine_deck'))
COPYCAT=next(i for i,c in enumerate(content.CHARACTERS) if c.get('copycat'))
PLAIN=next(i for i in content.PLAYABLE_IDS if not content.CHARACTERS[i].get('copycat') and not content.CHARACTERS[i].get('engine_deck'))
HARPIES=[c['id'] for c in g.CARDS if c['name'].startswith('Harpie Lady') and c['data']['type']&1][:3]
def run(char,variant=0,deck=HARPIES*7,**extra):
 return dict(character=char,variant=variant,pool=list(deck),selected=list(range(len(deck))),artifacts=[],lp=2000,gold=0,round=1,loop=0,**extra)

# 1. Flat weights: Copycat and the Engine's first loadout only.
assert a.flat_weights(run(ENGINE)) and a.flat_weights(run(COPYCAT))
assert not a.flat_weights(run(ENGINE,1)) and not a.flat_weights(run(PLAIN))
keys=['urn','bargain','harpie_feather','scarab','almighty','wing','gate_calling','guardians_call']
w=a.offer_weights(keys,run(ENGINE),shop=True)
assert w['urn']==(1.0,1.0,False),w['urn']
assert w['bargain'][0]==1.0,'shop relic x2 and economy x3 dropped'
assert w['scarab'][0]==1.0,'low LP boost dropped'
assert abs(w['almighty'][0]-a.RARITY['almighty'])<1e-9,'rarity kept'
for k in ('harpie_feather','gate_calling','guardians_call'):assert abs(w[k][0]-a.FLAT_ARCHETYPE)<1e-9,(k,w[k])
assert w['wing'][0]==1.0,'a Type relic is not an archetype relic'
# The shop category still lifts.
w=a.offer_weights(['wing','urn'],run(COPYCAT),favored={'wing':'strong'},favor=5,shop=True)
assert w['wing'][1]==5 and w['urn'][1]==1
# No Deck theme rolls for them; a normal duelist with the same Deck has some.
assert a.team_theme_chances(run(ENGINE))=={} and a.team_theme_chances(run(PLAIN))
# Normal duelists keep the full weighting (shop relic x2 here).
assert a.offer_weights(['bargain'],run(PLAIN))['bargain'][0]==a.SHOP_RELIC_WEIGHT

# 2. Relics the Engine's first loadout cannot use are never offered to him; Deck Assembler and others still see them.
for k in a.ENGINE_UNUSABLE:
 assert a.engine_unusable(run(ENGINE),k) and not a.engine_unusable(run(ENGINE,1),k) and not a.engine_unusable(run(PLAIN),k)
assert not ce.shop_relic_eligible(run(ENGINE),'final_hour') and ce.shop_relic_eligible(run(PLAIN),'final_hour')
assert not ap.eligible(run(ENGINE),'cursed_set_it_up')

# 3. A randomized card that fits an archetype joins its relic list; uninstall clears it.
lists=ra.theme_card_lists();fake=dict(g.BY_ID[HARPIES[0]],id=99_999_991,name='Harpie Randomized')
assert not ra.in_list(fake['id'],lists['harpie_feather'])
ra.add_random_members([fake])
assert ra.in_list(fake['id'],lists['harpie_feather']) and ra.in_list(fake['id'],lists['harpies_call']) is not None
assert a.weight_test('harpie_feather',{'artifacts':[],'pool':[]})(fake)
ra.clear_random_members();assert not ra.in_list(fake['id'],lists['harpie_feather'])
print('PASS fixed-Deck flat weights, Dueling Engine exclusions, randomized archetype members')
