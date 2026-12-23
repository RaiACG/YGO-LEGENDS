// Discord Dec 20, #cpu-improvement (Matticus Finch 3rd), CPU part of the unanswered-requests review. Hand-built boards ask
// the CPU's battle command directly, for both seats, with control cases.
//   runtime/ai/node.exe android/test_cpu_requests_dec20.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';import {smartContext} from './web/smart_policy.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
function board(seat,{turn=5,phase=4,lp=[8000,8000],player=seat,relics=[[],[]],statRelics=[[],[]]}={}){
 const e=new MobileDuel(allCards);
 Object.assign(e,{data,lp:[...lp],turn,player,phase,events:[],visuals:[],peak:{turns:0},pendingSummons:[],activeChain:[],battleProtected:[false,false],
  tributeSets:new Set(),releasedForSet:[0,0],cancelledAttacks:new Map(),piercingTurn:{},piercingCards:new Map(),feedbackStats:new Map(),
  misprintedHands:[new Set(),new Set()],misprintedHandStats:[new Map(),new Map()],attackLocks:new Map(),attacksThisTurn:new Map(),aiModifiers:{activeRelics:relics,statRelics,firstPlayer:0}});
 const zones=[{},{}];
 e.query=(s,l)=>{const z=zones[s][l]||[];return l===L.MZONE||l===L.SZONE?Array.from({length:l===L.MZONE?5:6},(_,i)=>z.find(c=>c.sequence===i)||null):z;};
 const put=(name,side,loc,{position=loc===L.MZONE?1:loc===L.SZONE?10:0,sequence,...more}={})=>{
  const list=zones[side][loc]||(zones[side][loc]=[]);const code=id(name),d=data[code]||{};
  const c={code,controller:side,owner:side,location:loc,sequence:sequence??list.length,position,attack:d.attack,defense:d.defense,level:d.level,attribute:d.attribute,race:d.race,status:0,...more};
  list.push(c);return c;};
 for(let i=0;i<12;i++){put('Kuriboh',0,L.DECK);put('Kuriboh',1,L.DECK);}
 return {e,put,me:seat,foe:1-seat,ctx:prompt=>smartContext(e,seat,L,prompt)};
}
const h=c=>({code:c.code,controller:c.controller,location:c.location,sequence:c.sequence});
const idle=(seat,more={})=>({type:M.SELECT_IDLECMD,player:seat,summons:[],monster_sets:[],activates:[],spell_sets:[],special_summons:[],pos_changes:[],to_bp:true,...more});
const chainP=(seat,cards)=>({type:M.SELECT_CHAIN,player:seat,selects:cards});
const link=(c,player,targets=[],n=1)=>({code:c.code,player,targets,location:c.location,sequence:c.sequence,controller:c.controller,link:n});
const DEF_UP=4,DOWN=8;
const B_ATTACK=1;
const battle=(seat,atks)=>({type:M.SELECT_BATTLECMD,player:seat,attacks:atks.map(c=>({...h(c),can_direct:false})),chains:[],to_m2:true,to_ep:true});
for(const seat of [0,1]){
 const tag=` (seat ${seat})`;
 // "they cannot sacrifice their last monster for an equal trade": Battle Ox, our only monster, into their Battle Ox while
 // they also hold Summoned Skull (it would attack our empty field next turn).
 const trade=({theirs=[],ours=[]})=>{const b=board(seat,{phase:8}),{e,put,me,foe}=b;const a=put('Battle Ox',me,L.MZONE,{sequence:0});
  ours.forEach((n,i)=>put(n,me,L.MZONE,{sequence:i+1,position:DEF_UP}));put('Battle Ox',foe,L.MZONE,{sequence:0});theirs.forEach((n,i)=>put(n,foe,L.MZONE,{sequence:i+1}));
  return e.chooseDecision(battle(me,[a])).action===B_ATTACK;};
 ok(!trade({theirs:['Summoned Skull']}),'no equal trade with our last monster while they keep another'+tag);
 ok(trade({}),'control: the trade still happens when theirs is their only monster too'+tag);
 ok(trade({theirs:['Summoned Skull'],ours:['Mystical Elf']}),'control: the trade still happens when we keep another monster'+tag);
 // Goblin Attack Force and Giant Orc locked in Defense Position (0 DEF) after attacking are attacked (already worked).
 for(const n of ['Goblin Attack Force','Giant Orc']){const b=board(seat,{phase:8}),{e,put,me,foe}=b;const a=put('Celtic Guardian',me,L.MZONE,{sequence:0});put(n,foe,L.MZONE,{sequence:0,position:DEF_UP});
  ok(e.chooseDecision(battle(me,[a])).action===B_ATTACK,`a 0 DEF ${n} in Defense Position is attacked`+tag);}
}
console.log(`PASS test_cpu_requests_dec20 (${checks} checks)`);
