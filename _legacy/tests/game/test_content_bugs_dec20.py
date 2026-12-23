"""Content bugs from the Dec 20 Discord/itch review (review-dec20.md, Bugs 10 and 21 batch).

1. Gansley's Tier 2 deck had the Fusion Monster Humanoid Worm Drake in its Main Deck (Xaddgx). The deck runs no
   Polymerization and no Worm Drake, so it could never make it: the card is gone. Every authored deck is checked so no
   Extra Deck monster sits in #main and no Main Deck card sits in #extra.
"""
import json,sys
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

print(f'PASS {len(paths)} decks keep Extra Deck monsters out of #main; Gansley T2 is 40 cards without Humanoid Worm Drake.')
