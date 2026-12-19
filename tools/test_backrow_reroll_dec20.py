"""Backrow removal weight per shop reroll (user, Dec 20): "increase the weight of backrow removal cards (not relics)
with every shop reroll", reset "after every duel in a run".
 - Each reroll in a shop visit, free or paid, raises the weight of singles that remove Spells/Traps
   (shop_rewards.removes_backrow) by one step: x2 after the first reroll, x3 after the second...
 - run['shop_visit_rerolls'] counts them; finish_duel sets it back to 0. Relics are untouched.
  python/python.exe -B tools/test_backrow_reroll_dec20.py"""
import random,sys,tempfile,inspect
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
import campaign as g,storage,shop_rewards as s,campaign_expansion as ce
from content import PLAYABLE_IDS
(ROOT/'temp').mkdir(exist_ok=True)
tmp=tempfile.TemporaryDirectory(prefix='backrow-reroll-',dir=ROOT/'temp')
base=Path(tmp.name);storage.ROOT=base;g.SAVE=base/'run.json';g.RUNTIME=base/'runtime';g.RUNTIME.mkdir()
profile=storage.profile();profile['unlocked']=list(PLAYABLE_IDS);storage.write(base/'profile.json',profile)

def removal_singles(run):
 return sum(1 for x in run['shop'] if x['kind']=='single' and s.removes_backrow(g.BY_ID[x['id']]))
def relic_ids(run):return [x['id'] for x in run['shop'] if x['kind']=='artifact']
def shop_run(seed):
 r=g.new_run(0,random.Random(seed))
 r.update(stage='shop',round=1,gold=999999,shop_rerolls=0,shop_visit_rerolls=0)
 r['shop_reward']=s.reward_for(3,random.Random(seed));r['bias']=r['shop_reward']['key']
 return r

# 1. The weight climbs with each reroll: general stock after 0 earlier rerolls (x2) vs after 5 (x7).
N=150;low=high=0
for seed in range(N):
 r=shop_run(seed)
 r['shop_visit_rerolls']=0;g.restock(r,random.Random(seed),general_stock=True,reroll=True);low+=removal_singles(r)
 r['shop_visit_rerolls']=5;g.restock(r,random.Random(seed),general_stock=True,reroll=True);high+=removal_singles(r)
base_cnt=0
for seed in range(N):
 r=shop_run(seed);g.restock(r,random.Random(seed),general_stock=True);base_cnt+=removal_singles(r)
print(f'removal singles per shop: no reroll {base_cnt/N:.2f}, 1st reroll {low/N:.2f}, 6th reroll {high/N:.2f}')
assert base_cnt>=N,'the guaranteed removal slot is always there'
assert low>base_cnt and high>low*1.3,(base_cnt,low,high)

# 2. Relics are not affected: the same seed gives the same relics whatever the reroll count.
r=shop_run(7);g.restock(r,random.Random(7),general_stock=True,reroll=True);a=relic_ids(r)
r=shop_run(7);r['shop_visit_rerolls']=9;g.restock(r,random.Random(7),general_stock=True,reroll=True);b=relic_ids(r)
assert a==b,(a,b)

# 3. Every reroll counts, free ones too (Dice Jar), unlike the price counter shop_rerolls.
r=shop_run(3);r['artifacts']=list(r.get('artifacts',[]))+['dice_jar']
price=g.reroll_shop(r,random.Random(1))
assert price==0 and r['shop_visit_rerolls']==1 and r['shop_rerolls']==0,(price,r['shop_visit_rerolls'],r['shop_rerolls'])
price=g.reroll_shop(r,random.Random(2))
assert price>0 and r['shop_visit_rerolls']==2 and r['shop_rerolls']==1,(price,r['shop_visit_rerolls'],r['shop_rerolls'])

# 4. Reset after every duel (finish_duel, next to the price counter's reset).
src=inspect.getsource(ce)
assert "run['shop_rerolls']=0;run['shop_visit_rerolls']=0" in src
print('backrow reroll dec20: ok')
