// Discord Dec 19 (Sigma): Call of the Haunted showed no link to the monster it revived. Tapping a face-up card that keeps a
// card target now puts the equip marker on that monster (equip-target.js), the same way equip cards show theirs.
// A real core duel: the CPU's Call of the Haunted revives Blue-Eyes, then the snapshot plus the core's card targets point at it.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';import {equippedTarget} from './web/equip-target.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
try{
 // Pure function: equip first, card targets only for a face-up Spell/Trap, only a face-up monster gets the marker.
 {
  const mon={code:1,position:1},snap={players:[{monsters:[mon,null,null,null,null],spells:[]},{monsters:[],spells:[{code:5,position:1,equipCard:{controller:0,location:4,sequence:0}},{code:6,position:1},{code:7,position:10}]}]};
  ok(JSON.stringify(equippedTarget(snap,{controller:1,location:8,sequence:0,code:5}))==='{"controller":0,"location":4,"sequence":0}','an equip card still marks its monster');
  const targets=()=>[{controller:0,location:4,sequence:0}];
  ok(equippedTarget(snap,{controller:1,location:8,sequence:1,code:6})===null,'no card-target lookup: no marker');
  ok(equippedTarget(snap,{controller:1,location:8,sequence:1,code:6},targets)?.sequence===0,'a card target marks its monster');
  ok(equippedTarget(snap,{controller:1,location:8,sequence:2,code:7},targets)===null,'a face-down card shows no link');
  ok(equippedTarget(snap,{controller:1,location:8,sequence:1,code:6},()=>[{controller:0,location:4,sequence:1}])===null,'an empty zone gets no marker');
  ok(equippedTarget(snap,{controller:1,location:8,sequence:1,code:6},()=>{throw Error('no core')})===null,'a failing core query shows nothing');
  ok(equippedTarget(snap,{controller:0,location:4,sequence:0,code:1},targets)===null,'a monster is not asked for card targets');
 }
 // Real duel.
 {
  const duel=await new MobileDuel(allCards).init([data,scripts]);
  try{
   const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
   let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';
   for(const p of [0,1])for(let i=0;i<10;i++)s+=add('Kuriboh',p,'DECK','FACEDOWN');
   s+=add('Call of the Haunted',1,'SZONE','FACEDOWN',1)+add('Blue-Eyes White Dragon',1,'GRAVE','FACEUP')+add('Vorse Raider',0,'MZONE','FACEUP_ATTACK',2)+'Debug.ReloadFieldEnd()\n';
   duel.start([],[],8000,8000,0,7,[],[],s,0);duel.core.startDuel(duel.h);duel.advance();
   const passAll=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:duel.auto(m);
   const cpuPlays=m=>m.player===1?duel.auto(m):m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:passAll(m);
   for(let i=0;i<300&&duel.pending&&!duel.finished;i++){
    const haunt=duel.query(1,L.SZONE).find(c=>c&&duel.name(c.code)==='Call of the Haunted'&&(c.position&5));
    if(haunt&&duel.query(1,L.MZONE).some(Boolean))break;
    duel.respond(cpuPlays(duel.pending));
   }
   const haunt=duel.query(1,L.SZONE).find(c=>c&&duel.name(c.code)==='Call of the Haunted');
   ok(haunt&&(haunt.position&5),'the CPU activated Call of the Haunted');
   const dragon=duel.query(1,L.MZONE).find(c=>c&&duel.name(c.code)==='Blue-Eyes White Dragon');
   ok(dragon,'Blue-Eyes was revived');
   const snap=duel.snapshot(),source={controller:1,location:L.SZONE,sequence:haunt.sequence,code:haunt.code};
   ok(!snap.players[1].spells[haunt.sequence]?.equipCard,'Call of the Haunted is no equip (the old marker had nothing to show)');
   const marked=equippedTarget(snap,source,c=>duel.queriedTargets(c));
   ok(marked&&marked.controller===1&&marked.location===L.MZONE&&marked.sequence===dragon.sequence,`the marker goes on the revived Blue-Eyes (got ${JSON.stringify(marked)})`);
  }finally{try{duel.destroy()}catch{}}
 }
 console.log(`PASS Call of the Haunted link Dec 20: ${checks} checks`);
}catch(err){console.error(err);process.exitCode=1;}
