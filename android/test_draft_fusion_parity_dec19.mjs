// Draft relic fusion (2026-12-19): the rooms Worker's fuseDraftRelics must fuse exactly as solo runs do
// (relic_fusions.fuse), and every fused relic it can make must build its Draft duel script (draft_relics.duel_setup).
// Run with the Node 24 runtime (runtime/ai/node.exe) from the repository root; it calls Python once.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fuseDraftRelics,DRAFT_RELICS} from '../multiplayer/cloudflare/draft-pool.mjs';

let seed=1219;const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
const cases=[];
for(let i=0;i<400;i++){const n=2+Math.floor(random()*9),relics=[];for(let k=0;k<n;k++)relics.push(DRAFT_RELICS[Math.floor(random()*DRAFT_RELICS.length)]);cases.push(relics);}
// Make sure complete sets come up: add each two-piece and Surgery set on its own too.
cases.push(['light','dark'],['attribute_light','attribute_dark','attribute_fire','attribute_water'],['dragon','light','dark','attribute_wind']);

const PY=`
import json,sys
import relic_fusions,draft_relics,content
cases=json.load(sys.stdin);out=[];made=set()
for relics in cases:
 run={'artifacts':list(relics),'history_mode':'tag'}
 for m in relic_fusions.fuse(run):made.add(m['relic'])
 out.append(run['artifacts'])
fusions=[r['key'] for r in draft_relics.fusions()]
for key in sorted(made):
 s=draft_relics.duel_setup({'relics':[[key],[]],'characters':[0,0],'decks':[{'main':[],'extra':[]}]*2,'seed':1})
 assert s['passives'].count('\\n')>0,key
print(json.dumps({'out':out,'made':sorted(made),'fusions':fusions}))
`;

test('Draft fusion matches the solo rule on random Draft relic lists, and the fused relics build duel scripts',()=>{
 const py=spawnSync('python',['-c',PY],{input:JSON.stringify(cases),encoding:'utf8',maxBuffer:1<<26,timeout:600000});
 assert.equal(py.status,0,py.stderr);
 const {out,made,fusions}=JSON.parse(py.stdout.trim().split('\n').at(-1));
 assert(made.length>=2,'some sets fused');
 for(const key of made)assert(fusions.includes(key),key+' is in draft-fusions.json');
 cases.forEach((relics,i)=>{const js=[...relics];fuseDraftRelics(js,'0.2.64');assert.deepEqual(js,out[i],JSON.stringify(relics));});
});
