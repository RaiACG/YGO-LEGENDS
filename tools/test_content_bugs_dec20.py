"""Content bugs from the Dec 20 Discord/itch review (review-dec20.md, Bugs 10 and 21 batch).

1. Gansley's Tier 2 deck had the Fusion Monster Humanoid Worm Drake in its Main Deck (Xaddgx). The deck runs no
   Polymerization and no Worm Drake, so it could never make it: the card is gone. Every authored deck is checked so no
   Extra Deck monster sits in #main and no Main Deck card sits in #extra.
2. Mokuba Kaiba starts with Twin-Headed Thunder Dragon but nothing guaranteed a Polymerization (oriocto, itch): it was
   only a weighted Common in his pack, in his starting pool ~28% of the time. Polymerization is now a starting card, and
   no loadout may start with a Fusion Monster unless its starting cards include a card that Fusion Summons.
"""
import json,random,sys,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
import deck_files

cards={c['id']:c for c in json.loads((ROOT/'data/era-cards.json').read_text(encoding='utf8'))}
cards.update({c['id']:c for c in json.loads((ROOT/'data/custom-cards.json').read_text(encoding='utf8'))})
aliases={int(k):v for k,v in json.loads((ROOT/'data/card-aliases.json').read_text(encoding='utf8')).items()}
EXTRA_TYPES=('Fusion','Synchro','XYZ','Xyz','Link')
is_extra=lambda cid:any(t in cards[aliases.get(cid,cid)]['type'] for t in EXTRA_TYPES)

# 1. Deck sections.
paths=sorted((ROOT/'data/decks').glob('*.ydk'))
def sections(p):
 # The section split deck_files.read uses, without its copy limits (some decks have user-approved exceptions,
 # which tools/test_deck_collector_limits.py checks).
 d={'main':[],'extra':[],'side':[]};section='main'
 for line in p.read_text(encoding='utf-8-sig').splitlines():
  line=line.strip()
  if line in('#main','#extra','!side'):section={'#main':'main','#extra':'extra','!side':'side'}[line]
  elif line.isdecimal():d[section].append(int(line))
 return d
wrong=[]
for p in paths:
 d=sections(p)
 wrong+=[(p.name,'main',cards[c]['name']) for c in d['main'] if is_extra(c)]
 wrong+=[(p.name,'extra',cards[c]['name']) for c in d['extra'] if not is_extra(c)]
assert not wrong,wrong
gansley=deck_files.read('wct2004-gansley-tier2',{})
worm_drake=5600127
assert worm_drake not in gansley['main']+gansley['extra']+gansley['side']
assert len(gansley['main'])==40,len(gansley['main'])

# 2. Starting Fusion Monsters come with a way to Fusion Summon them.
import content,campaign as g,storage
summons=lambda name:'Fusion Summon' in g.BY_NAME[name].get('desc','') and 'Fusion' not in g.BY_NAME[name]['type']
for i in content.PLAYABLE_IDS:
 c=content.CHARACTERS[i]
 for label,names in [('standard',c.get('cards',[])),('alternate',(c.get('alternate') or {}).get('cards',[]))]:
  if any('Fusion' in g.BY_NAME[n]['type'] for n in names):
   assert any(summons(n) for n in names),(c['name'],label,names)
mokuba=next(i for i in content.PLAYABLE_IDS if content.CHARACTERS[i]['name']=='Mokuba Kaiba')
assert content.CHARACTERS[mokuba]['cards']==['Thunder Dragon','Thunder Dragon','Snatch Steal','Twin-Headed Thunder Dragon','Polymerization']

# A real Thunder Thief run: Polymerization is in the pool and in the starting deck, with the Fusion in the Extra Deck.
base=Path(tempfile.mkdtemp(prefix='content-dec20-',dir=ROOT/'temp'));storage.ROOT=base;g.SAVE=base/'run.json'
profile=storage.profile();profile['unlocked']=content.PLAYABLE_IDS;storage.write(base/'profile.json',profile)
poly=g.BY_NAME['Polymerization']['id'];twin=g.BY_NAME['Twin-Headed Thunder Dragon']['id']
for seed in range(20):
 r=g.new_run(mokuba,random.Random(seed))
 picked=[r['pool'][n] for n in r['selected']]
 assert poly in picked and twin in picked,(seed,picked)
 assert sum(not g.is_extra(c) for c in picked)==4 and [c for c in picked if g.is_extra(c)]==[twin],picked
 assert len(r['pool'])==5+sum(len(p) for p in r['packs'])
print(f'PASS {len(paths)} decks keep Extra Deck monsters out of #main; Gansley T2 is 40 cards without Humanoid Worm Drake; '
      'every starting Fusion Monster has a Fusion Summon card; Mokuba starts with Polymerization (20 seeded runs).')
