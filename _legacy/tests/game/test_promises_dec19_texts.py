"""Discord Dec 19 "Said I'd fix" promises, group "texts" (Python side).

#24 Resupply: a reroll with Resupply keeps the boosted category, yet the shop heading said "General stock" after every
reroll. restock() now records run['shop_general'], which the heading reads (mobile.js / tag-ui.js).
#11 Pyramid of Lightning / Chimera Sphinx: "Once per Duel, during your Standby Phase: Place 1 "Pyramid of Light" from
your Deck ..." (user on Discord). The duel side is in android/test_sphinx_relics_nov23.mjs.
  python/python.exe -B tools/test_promises_dec19_texts.py
"""
import sys,random,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
import campaign as g,storage,content as c
storage.ROOT=Path(tempfile.mkdtemp(dir=ROOT/'temp',prefix='promises-dec19-texts-'));g.SAVE=storage.ROOT/'run.json'
profile=storage.profile();profile['unlocked']=list(c.PLAYABLE_IDS);storage.write(storage.ROOT/'profile.json',profile)

# #24
def rerolled(relics):
 r=g.new_run(1,random.Random(3));g.auto_deck(r);r.update(stage='shop',round=2,gold=900,lp=8000)
 r['artifacts']=r.get('artifacts',[])+relics;g.restock(r,random.Random(4))
 assert r['shop_general'] is False,'a fresh shop is featured stock'
 g.reroll_shop(r,random.Random(6));return r
assert rerolled([])['shop_general'] is True,'#24: a plain reroll is general stock'
assert rerolled(['resupply'])['shop_general'] is False,'#24: Resupply keeps the category, so not "General stock"'

# #11
# Wording settled by 0809b20b (start-of-Duel relics: either player's Standby Phase, from your Deck).
pyramid='Once per Duel, during either player\'s Standby Phase, if you have "Pyramid of Light" in your Deck: Place it face-up in your Spell & Trap Zone.'
assert c.ARTIFACTS['pyramid_of_lightning'][2]==pyramid,c.ARTIFACTS['pyramid_of_lightning']
assert c.ARTIFACTS['chimera_sphinx'][2].startswith(pyramid+' '),c.ARTIFACTS['chimera_sphinx']
print('PASS promises Dec 19 texts (Python): #24 Resupply heading, #11 Pyramid of Lightning text')
