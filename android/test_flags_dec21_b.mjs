// Behaviour flags after 0.2.65, sub-agent b (review Dec 21).
// 558ec0ab: a randomized "Cannot be Normal Summoned/Set. If it is your opponent's turn, you can Special Summon this card
// from your hand." never prompted: it is a Summon procedure, and those are only used in your own Main Phase. The
// randomizer no longer deals "it is your opponent's turn" as the condition of a Special Summon from the hand
// (randomizer.py _hand_state_ok). Fails without the fix: the stub deal below takes opp_turn first.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const out=JSON.parse(execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.');import randomizer as R
class Rng:
 def random(self):return .99   # no cost (states first), never free
class Deal:
 rng=Rng()
 def __init__(self):self.bag=[{'k':'opp_turn'},{'k':'lp_gap','n':3000}]
 def take(self,key,slot,pred):
  for q in self.bag:
   if pred(q):self.bag.remove(q);return q
  return None
 def give_back(self,key,q):self.bag.append(q)
proc=R._hand_summon_requirement(Deal(),{'kind':'rule','conds':[],'costs':[],'acts':[{'k':'gilasaurus_ss_proc'}],'limits':[],'others':[]},'m_main',[],None,force=True)
print(json.dumps({'opp':R._hand_state_ok({'k':'opp_turn'}),'gap':R._hand_state_ok({'k':'lp_gap','n':3000}),'conds':[p['k'] for p in proc.get('conds',[])]}))`],{cwd:root,encoding:'utf8',maxBuffer:1<<24}));
// review Dec 21, 558ec0ab
assert.equal(out.opp,false,'"it is your opponent\'s turn" is not a condition for a Special Summon from the hand');
assert.equal(out.gap,true,'other state conditions still are');
assert.deepEqual(out.conds,['lp_gap'],'the dealt procedure took the next condition: '+JSON.stringify(out.conds));
console.log('PASS 558ec0ab: no "If it is your opponent\'s turn, you can Special Summon this card from your hand" (a procedure only used in your Main Phase)');
