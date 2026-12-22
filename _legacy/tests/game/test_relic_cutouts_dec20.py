"""Nori's and Deds' relic cutouts of Dec 15-20 (Discord #Relic Cutouts; the user, Dec 20: "apply the new cutouts from
the discord thread for cutouts to the game"): 10 relics show a transparent 500x500 cutout from assets/relics instead of
the square crop of their card art, the old crop is gone and no patch notes page (source or built copy) links it.
The user's pick: Scorpion Emblem shows Deds' emblem on skin; Spirit Sanctuary keeps its crop (the user: ignore the rest).
  python/python.exe -B tools/test_relic_cutouts_dec20.py"""
import json,sys
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'tools'))
import content
from add_dec20_relic_cutouts import CUTS,PICKS,card_id
custom=json.loads((ROOT/'data/relic-custom-art.json').read_text(encoding='utf8'))
notes=[p.read_text(encoding='utf8') for f in ('data/patch-notes','android/web/patch-notes') for p in (ROOT/f).rglob('*.html')]
checks=0
for key in {**CUTS,**PICKS}:
    name=content.ARTIFACTS[key][0]+'.png';cid=card_id(key)
    assert custom.get(key)==name,f'{key}: custom art {custom.get(key)!r}, want {name!r}'
    im=Image.open(ROOT/'assets/relics'/name)
    assert im.size==(500,500) and im.mode=='RGBA',f'{name}: {im.size} {im.mode}'
    alpha=im.getchannel('A');box=alpha.getbbox()
    assert all(alpha.getpixel(p)==0 for p in [(0,0),(499,0),(0,499),(499,499)]),f'{name}: corners are not transparent'
    assert box and 470<=max(box[2]-box[0],box[3]-box[1])<=490,f'{name}: not fitted to 486 ({box})'
    assert (ROOT/'assets/relics'/name).stat().st_size<600_000,f'{name}: too heavy for low-end phones'
    checks+=5
    if key in PICKS:continue
    assert not (ROOT/f'assets/relics/{cid}.jpg').exists(),f'{key}: leftover crop {cid}.jpg'
    assert not any(f'relics/{cid}.jpg' in s for s in notes),f'patch notes still link {cid}.jpg'
    checks+=2
# Don Zaloog's picture stays on Don Zaloog's Hideout only; the old Scorpion Emblem file is gone.
assert custom['zaloog_hideout']=="Don Zaloog's Hideout.png" and not (ROOT/'assets/relics/archetype-scorpion_emblem.png').exists()
assert not any('archetype-scorpion_emblem' in s for s in notes) and 'spirit_sanctuary' not in custom
print(f'PASS relic cutouts Dec 20: {sum(a=="Nori" for a,_ in CUTS.values())} by Nori, {sum(a=="Deds" for a,_ in CUTS.values())} by Deds, Scorpion Emblem picked, {checks+2} checks')
