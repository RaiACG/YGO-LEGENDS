"""Hidden loadout relics (user, 2026-11-13): 5 per loadout at first, valid keys, counted x2. Since 2026-11-14 the Deck works
through theme chances instead of multipliers, so a loadout relic is a flat x2 whatever the Deck holds. Since 2026-12-12 (user:
"give the new relics that are not associated with any loadout to loadouts that fit") every offerable shop relic is in at
least one list or in EXCEPTIONS below, and lists grow past 5 (many overlapping memberships)."""
import sys,json,random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
import re
import campaign as g,archetype_relics as a,character_variants as cv,cursed_relics,relic_fusions
from content import ARTIFACTS,PLAYABLE_IDS,CHARACTERS,RETIRED_ARTIFACTS
data={k:v for k,v in json.loads((ROOT/'data/loadout-relics.json').read_text(encoding='utf8')).items() if not k.startswith('_')}
expected={f'{i}:0' for i in PLAYABLE_IDS}|{f'{i}:1' for i in PLAYABLE_IDS if str(i) in cv.VARIANTS}
assert set(data)==expected,(expected^set(data))
for k,v in data.items():
 # Yami Yugi's two loadouts also hold the three Dark Magician relics of 2026-11-15 (user): 8.
 # Rebecca's Golden Grave holds every shop relic that works with the GY, shadow relics included (user, 2026-12-08): 10.
 # Rebecca's Golden Grave also holds Sands of Time (2026-12-12), a shadow relic that fills the GY.
 assert len(v)==len(set(v))>=(8 if k in ('0:0','0:1') else 11 if k=='28:0' else 5),k
 assert all(r in ARTIFACTS and r not in relic_fusions.KEYS and (k=='28:0' or r not in cursed_relics.approved()) for r in v),k
 # Never the loadout's own starting relic.
 i,variant=map(int,k.split(':'));own=CHARACTERS[i].get('starting_relic') if not variant else (CHARACTERS[i].get('alternate') or {}).get('starting_relic')
 assert own not in v,(k,own)
# Every offerable shop relic (regular: not fused, shadow or retired) is in at least one loadout list (user, 2026-12-23: no
# exceptions any more; the lists have been public since 2026-12-19, so Draft starter relics may be on them too). Shop relics
# (archetype_relics.SHOP_RELICS) stay x2 everywhere, so their place on a list changes nothing.
EXCEPTIONS={}
listed=set().union(*map(set,data.values()))
offerable=[k for k in ARTIFACTS if k not in relic_fusions.KEYS and k not in RETIRED_ARTIFACTS and k not in cursed_relics.approved() and not k.startswith('cursed_')]
assert not [k for k in offerable if k not in listed and k not in EXCEPTIONS],[k for k in offerable if k not in listed and k not in EXCEPTIONS]
assert not listed&set(EXCEPTIONS),listed&set(EXCEPTIONS)
assert set(EXCEPTIONS)<=set(offerable),set(EXCEPTIONS)-set(offerable)
# Yami Yugi standard: Tribute Power with no high-Level cards in the Deck still counts x2 (not x0.4); a matching one doubles.
run=g.new_run(0,random.Random(1));g.auto_deck(run)
w=a.offer_weights(['tribute','fang','urn'],dict(run,pool=[g.BY_NAME['Celtic Guardian']['id']]*20,selected=list(range(20))))
assert w['tribute'][1]==a.LOADOUT_MIN and w['fang'][1]<1 and w['tribute'][2],w
zombie=dict(run,character=9,variant=0,pool=[g.BY_NAME['Armored Zombie']['id']]*20,selected=list(range(20)))
assert a.offer_weights(['restless_dead'],zombie)['restless_dead'][1]==a.LOADOUT_MIN
# Another loadout does not get Bonz's list.
assert a.offer_weights(['restless_dead'],dict(zombie,character=0))['restless_dead'][1]==1
print(f'PASS loadout relics: {len(data)} loadouts, {len(listed)} relics listed ({len(EXCEPTIONS)} commented exceptions), counted x{a.LOADOUT_MIN}, only for that loadout')
