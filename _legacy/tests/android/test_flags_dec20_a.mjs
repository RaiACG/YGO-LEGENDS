// Behaviour flags after 0.2.64, sub-agent a (flag Dec 20).
// 3e23c417: Tainted Goddess Blessing was never offered for a Fusion Monster of 2 copies of one name (Twin-Headed Thunder
// Dragon): c.material lists "Thunder Dragon" once. Fixed in relics_dec9b.py (tainted_goddess).
// 330ef6a7, 14030e30, 1d9e7ed2, 35c9099d, 604c9add: correct "can't attack" rulings whose stoppers the greyed Attack note did
// not name; activation-reasons.js ATTACK_BLOCK_TEXT now matches their texts.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I,L}=await import('./web/duel.js');
const {ATTACK_BLOCK_TEXT,attackBlock,ATTACK_REASONS}=await import('./web/activation-reasons.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),card=n=>{const c=meta.cards.find(c=>c.name===n);assert.ok(c,n);return c},id=n=>card(n).id;
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const script=JSON.parse(execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.');import passives
print(json.dumps(passives.script({'curses':[],'challenge_level':0,'character':0,'artifacts':['tainted_goddess_blessing']},telemetry=False)))`],{cwd:root,encoding:'utf8',maxBuffer:1<<26}));
const e=await new MobileDuel([...meta.cards,...meta.tokenCards]).init([data,json('android/web/scripts.json')]);
const named=n=>e.query(0,L.MZONE).filter(Boolean).filter(c=>c.code===id(n));
const fill=n=>Array.from({length:40},()=>id(n));
const at=code=>`Duel.MoveToField(Duel.CreateToken(0,${code}),0,0,LOCATION_MZONE,POS_FACEUP_ATTACK,true)`;
const toHand=code=>`Duel.SendtoHand(Duel.CreateToken(0,${code}),0,REASON_RULE)`;
const toExtra=code=>`Duel.SendtoDeck(Duel.CreateToken(0,${code}),0,SEQ_DECKTOP,REASON_RULE)`;
const hook=setup=>`local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW) s:SetOperation(function(e) e:Reset() ${setup} end) Duel.RegisterEffect(s,0)`;
function blessing(extra){
 const seen={};
 e.start(fill('Kuriboh'),fill('Kuriboh'),8000,8000,5,5,[],[],hook([at(id('Celtic Guardian')),at(id('Battle Ox')),toExtra(id(extra)),toHand(id('Polymerization'))].join(' '))+'\n'+script);
 for(let i=0;i<500&&e.pending&&!e.finished&&e.turn<=1;i++){
  const m=e.pending;
  if(m.type===M.SELECT_IDLECMD&&m.player===0){
   const k=seen.blessed?-1:m.activates.findIndex(c=>Number(c.description)===1150);
   if(seen.offered===undefined)seen.offered=k>=0;
   if(k>=0){seen.blessed=true;e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index:k});continue}
   const p=seen.blessed&&!seen.poly?m.activates.findIndex(c=>c.code===id('Polymerization')):-1;
   if(p>=0){seen.poly=true;e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index:p});continue}
   e.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});continue;
  }
  e.respond(e.auto());
 }
 assert.deepEqual(e.errors.filter(x=>String(x).trim()),[],'no script errors');
 return seen;
}
try{
 // flag Dec 20 (3e23c417): "Thunder Dragon" + "Thunder Dragon": offered, both targets become Thunder Dragon, Polymerization works.
 let seen=blessing('Twin-Headed Thunder Dragon');
 assert.equal(seen.offered,true,'3e23c417: offered for Twin-Headed Thunder Dragon');
 assert.equal(named('Twin-Headed Thunder Dragon').length,1,'3e23c417: Polymerization Fusion Summons it from the 2 blessed monsters');
 // Still offered for 2 different names (Flame Swordsman), still not for 3 copies of one name (Blue-Eyes Ultimate Dragon).
 seen=blessing('Flame Swordsman');
 assert.equal(named('Flame Swordsman').length,1,'Flame Swordsman still works');
 seen=blessing('Blue-Eyes Ultimate Dragon');
 assert.equal(seen.offered,false,'a 3-material Fusion of one name is not offered');

 // flag Dec 20 (can't attack): the texts of the stoppers in the five replays are named by the greyed Attack note.
 for(const n of ['Marauding Captain','Thousand-Eyes Restrict','Gora Turtle',"Gravekeeper's Servant",'Messenger of Peace','Gravity Bind'])
  assert.ok(ATTACK_BLOCK_TEXT.test(card(n).desc),n+' text names an attack stop');
 for(const n of ['Battle Ox','Polymerization','Celtic Guardian'])assert.ok(!ATTACK_BLOCK_TEXT.test(card(n).desc),n+' is not a stopper');
 const note=attackBlock({loc:L.MZONE,seq:0,position:1,pending:{type:M.SELECT_BATTLECMD,player:0,attacks:[]},opponentMonsters:2,blockers:['Marauding Captain'],M,L});
 assert.equal(note,ATTACK_REASONS.generic+' A card on the field may be stopping it: Marauding Captain.','note lists the monster');
 console.log('test_flags_dec20_a: ok');
}catch(error){console.error(error);process.exitCode=1}
