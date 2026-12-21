"""Pull rates (user, Dec 19; softened Dec 21): a real set's rare slot follows its pull_rates (docs/PULL-RATES.md); the game's own packs do not.
Dec 21 (user: rarer cards "should still be less frequent than common cards but they should appear more than in irl pack pulls"):
Super 1:3.5, Ultra 1:7 (BE2/EE2/DB1/DR1 1:6), Secret / Ultimate 1:15.
Then (user, Dec 21: "make it even more likely to pull good cards ... Super: 1 in 3, Ultra: 1 in 5, Secret: 1 in 10"):
Super 1:3, Ultra 1:5, Secret / Ultimate 1:10 in all 18 sets."""
import sys,random,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
import campaign as g,content,card_rarity,pack_odds
REAL=['EN-LOB','EN-MRD','EN-MRL','EN-PSV','EN-LON','EN-LOD','EN-PGD','EN-MFC','EN-DCR','EN-IOC','EN-AST','EN-SOD','EN-RDS','EN-FET','JP-BE2','JP-EE2','EN-DB1','EN-DR1']
assert sorted(p['id'] for p in content.PACKS if p.get('pull_rates'))==sorted(REAL)
assert not any(p.get('pull_rates') for p in content.PACKS if p['id'].startswith(('DRAFT-','CUSTOM-','WC4-')))
def tier_share(pid):
 p=content.PACK_BY_ID[pid];pool=[c for c in p['rare'] if c in g.BY_ID]
 w=card_rarity.premium_weights(p,pool,p.get('rarity_weights'));share=collections.Counter()
 for cid,chance in w.items():
  printed=p['rarities'].get(str(cid)) or ['Common']
  share[max(printed,key=['Common','Rare','Super Rare','Ultra Rare','Secret Rare'].index if all(t in ['Common','Rare','Super Rare','Ultra Rare','Secret Rare'] for t in printed) else len)]+=chance
 return w,share
for pid in REAL:
 w,_=tier_share(pid);assert abs(sum(w.values())-1)<1e-9,pid
_,lob=tier_share('EN-LOB')
assert abs(lob['Secret Rare']-1/10)<1e-9 and abs(lob['Ultra Rare']-1/5)<1e-9 and abs(lob['Super Rare']-1/3)<1e-9,lob
assert abs(lob['Rare']+lob['Common']-(1-1/3-1/5-1/10))<1e-9,lob
# Every set: Rare > Super > Ultra > Secret/Ultimate, and each rarer than Rare comes up more often than in real packs.
REAL_RATES={'Super Rare':4,'Ultra Rare':12,'Secret Rare':24}
for pid in REAL:
 r=content.PACK_BY_ID[pid]['pull_rates'];chances=[1-sum(1/n for n in r.values())]+[1/r[t] for t in ('Super Rare','Ultra Rare','Secret Rare','Ultimate Rare') if t in r]
 assert chances==sorted(chances,reverse=True) and len(set(chances))==len(chances),(pid,r)
 assert 1/r['Super Rare']>1/4 and 1/r['Ultra Rare']>(1/8 if pid in ('JP-BE2','JP-EE2','EN-DB1','EN-DR1') else 1/12),(pid,r)
_,be=tier_share('JP-BE2');assert abs(be['Super Rare']-1/3)<1e-9 and abs(be['Ultra Rare']-1/5)<1e-9,be
# SOD: every Rare-or-better also has an Ultimate Rare print, so an Ultra Rare card comes up 1/5 + 1/10 of its share.
p=content.PACK_BY_ID['EN-SOD'];w,_=tier_share('EN-SOD')
ultra=[c for c in w if 'Ultra Rare' in p['rarities'][str(c)]];assert abs(sum(w[c] for c in ultra)-(1/5+len(ultra)/len(w)/10))<1e-6
# Seeded opens match the rates, and the shown odds still add up to nine cards.
rng=random.Random(38);n=4000;hits=collections.Counter()
for _ in range(n):hits[max(p0 for p0 in content.PACK_BY_ID['EN-LOB']['rarities'][str(g.open_pack('EN-LOB',rng)[-1])])]+=1
assert abs(hits['Ultra Rare']/n-1/5)<0.02 and abs(hits['Super Rare']/n-1/3)<0.025 and abs(hits['Secret Rare']/n-1/10)<0.015,hits
for pid in ('EN-LOB','EN-SOD','JP-BE2','DRAFT-DUKE-DEVLIN'):assert abs(sum(r['chance'] for r in pack_odds.inspect_pack(pid,{}))-9)<1e-6,pid
# A game pack keeps plain card weights.
assert card_rarity.premium_weights(content.PACK_BY_ID['DRAFT-DUKE-DEVLIN'],content.PACK_BY_ID['DRAFT-DUKE-DEVLIN']['rare']) is None
print('PASS pull rates (softened Dec 21): 18 real sets, exact tier shares, seeded opens, shown odds; game packs unchanged')
