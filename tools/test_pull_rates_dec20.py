"""Real pull rates (user, Dec 19): a real set's rare slot follows its pull_rates (docs/PULL-RATES.md); the game's own packs do not."""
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
assert abs(lob['Secret Rare']-1/24)<1e-9 and abs(lob['Ultra Rare']-1/12)<1e-9 and abs(lob['Super Rare']-1/4)<1e-9,lob
assert abs(lob['Rare']+lob['Common']-5/8)<1e-9,lob
_,be=tier_share('JP-BE2');assert abs(be['Super Rare']-1/4)<1e-9 and abs(be['Ultra Rare']-1/8)<1e-9,be
# SOD: every Rare-or-better also has an Ultimate Rare print, so an Ultra Rare card comes up 1/24 + 1/12 of its share.
p=content.PACK_BY_ID['EN-SOD'];w,_=tier_share('EN-SOD')
ultra=[c for c in w if 'Ultra Rare' in p['rarities'][str(c)]];assert abs(sum(w[c] for c in ultra)-(1/24+len(ultra)/len(w)/12))<1e-6
# Seeded opens match the rates, and the shown odds still add up to nine cards.
rng=random.Random(38);n=4000;hits=collections.Counter()
for _ in range(n):hits[max(p0 for p0 in content.PACK_BY_ID['EN-LOB']['rarities'][str(g.open_pack('EN-LOB',rng)[-1])])]+=1
assert abs(hits['Ultra Rare']/n-1/12)<0.015 and abs(hits['Super Rare']/n-1/4)<0.025,hits
for pid in ('EN-LOB','EN-SOD','JP-BE2','DRAFT-DUKE-DEVLIN'):assert abs(sum(r['chance'] for r in pack_odds.inspect_pack(pid,{}))-9)<1e-6,pid
# A game pack keeps plain card weights.
assert card_rarity.premium_weights(content.PACK_BY_ID['DRAFT-DUKE-DEVLIN'],content.PACK_BY_ID['DRAFT-DUKE-DEVLIN']['rare']) is None
print('PASS real pull rates: 18 real sets, exact tier shares, seeded opens, shown odds; game packs unchanged')
