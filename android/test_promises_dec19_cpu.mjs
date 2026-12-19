// Discord promises reviewed on 2026-12-19 ("Said I'd fix" list), CPU group. Hand-built boards ask the CPU's policy directly;
// every rule is checked for both seats, with a negative or a control case. Code carries the tag "Discord Dec 19 #<n>".
//   runtime/ai/node.exe android/test_promises_dec19_cpu.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,R,L,I,B} from './web/duel.js';import {smartContext} from './web/smart_policy.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
function board(seat,{turn=5,phase=4,lp=[8000,8000],player=seat,relics=[[],[]]}={}){
 const e=new MobileDuel(allCards);
 Object.assign(e,{data,lp:[...lp],turn,player,phase,events:[],visuals:[],peak:{turns:0},pendingSummons:[],activeChain:[],battleProtected:[false,false],
  tributeSets:new Set(),releasedForSet:[0,0],cancelledAttacks:new Map(),piercingTurn:{},piercingCards:new Map(),feedbackStats:new Map(),
  misprintedHands:[new Set(),new Set()],misprintedHandStats:[new Map(),new Map()],attackLocks:new Map(),attacksThisTurn:new Map(),aiModifiers:{activeRelics:relics,firstPlayer:0}});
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
const DOWN=8,DEF_UP=4;

// #42 (Staruniva, Dec 15): the Shadow Coliseum Manager ran Terraforming with no Field Spell (Kaiser Colosseum is a Continuous
// Spell); the deck's builder asked for a third Mystical Space Typhoon instead.
{
 const ydk=fs.readFileSync(root+'data/decks/shadow-coliseum-manager-tier-1.ydk','utf8').split(/\r?\n/).map(s=>s.trim());
 const main=ydk.slice(ydk.indexOf('#main')+1,ydk.indexOf('#extra'));
 ok(!main.includes(String(id('Terraforming'))),'#42: no Terraforming in the Shadow Coliseum Manager deck');
 ok(main.filter(x=>x===String(id('Mystical Space Typhoon'))).length===3,'#42: three Mystical Space Typhoon');
 ok(main.length===42,'#42: a swap: still 42 cards');
}

for(const seat of [0,1]){
 const tag=` (seat ${seat})`;
 // #43 (Rhypo Dec 16, Claike Dec 19): Fiend's Sanctuary's Metal Fiend Token (0/0) was Special Summoned in Defense Position, where
 // it dies to any attack and reflects nothing. In Attack Position the battle damage they deal through it is theirs.
 {
  const pick=({attacker='Blue-Eyes White Dragon',code='Metal Fiend Token'}={})=>{const b=board(seat),{e,put,foe}=b;
   if(attacker)put(attacker,foe,L.MZONE,{sequence:0});
   const r=e.chooseDecision({type:M.SELECT_POSITION,player:seat,code:id(code),positions:1|4});return r.position;};
  ok(pick()===1,'#43: Metal Fiend Token goes to Attack Position in front of a 3000 attacker'+tag);
  ok(pick({attacker:null})===1,'#43: and on an empty board'+tag);
  ok(pick({code:'Giant Soldier of Stone'})===4,'#43 control: Giant Soldier of Stone (1300/2000) still defends against the 3000 attacker'+tag);
  // It is not turned to Defense later either.
  const toDef=withDragon=>{const b=board(seat),{e,put,me,foe}=b;
   const tok=put('Metal Fiend Token',me,L.MZONE,{sequence:0,position:1});if(withDragon)put('Blue-Eyes White Dragon',foe,L.MZONE,{sequence:0});
   const s=b.ctx(idle(me,{pos_changes:[h(tok)],to_bp:false}));return s.saferPosition(tok);};
  ok(toDef(true)===true,'#43: a face-up Metal Fiend Token is safer in Attack Position (no switch to Defense)'+tag);
  {const b=board(seat),{e,put,me,foe}=b;const tok=put('Metal Fiend Token',me,L.MZONE,{sequence:0,position:1});put('Blue-Eyes White Dragon',foe,L.MZONE,{sequence:0});
   const r=e.chooseDecision(idle(me,{pos_changes:[h(tok)],to_bp:false}));
   ok(r.action!==I.SELECT_POS_CHANGE,'#43: the idle prompt does not switch the token to Defense'+tag);}
  {const b=board(seat),{e,put,me,foe}=b;const elf=put('Mystical Elf',me,L.MZONE,{sequence:0,position:1});put('Blue-Eyes White Dragon',foe,L.MZONE,{sequence:0});
   const r=e.chooseDecision(idle(me,{pos_changes:[h(elf)],to_bp:false}));
   ok(r.action===I.SELECT_POS_CHANGE,'#43 control: Mystical Elf in Attack Position still goes to Defense in front of a 3000 attacker'+tag);}
 }
 // #44 (Staruniva, Dec 16): a Set Waboku is chained to a card that sweeps our back row, Dark Magic Attack included (it was not
 // in the list). Heavy Storm, Harpie's Feather Duster and Giant Trunade already worked (engine-checked Dec 19).
 {
  const answer=(sweeper,{targets=[]}={})=>{const b=board(seat,{player:1-seat,phase:4}),{e,put,me,foe}=b;
   const w=put('Waboku',me,L.SZONE,{sequence:0,position:DOWN});put('Kuriboh',me,L.SZONE,{sequence:1,position:DOWN});put('Dark Magician',foe,L.MZONE,{sequence:0});
   const s=put(sweeper,foe,L.SZONE,{sequence:2,position:1});e.activeChain=[{code:s.code,player:foe,targets}];
   return e.chooseDecision({type:M.SELECT_CHAIN,player:me,selects:[h(w)],forced:false}).index;};
  for(const s of ['Dark Magic Attack','Heavy Storm',"Harpie's Feather Duster",'Giant Trunade'])ok(answer(s)===0,`#44: Waboku answers ${s}`+tag);
  ok(answer('Mystical Space Typhoon',{targets:[{controller:seat,location:L.SZONE,sequence:1}]})===null,'#44 negative: an MST aimed at our other Set card leaves Waboku Set'+tag);
  ok(answer('Mystical Space Typhoon',{targets:[{controller:seat,location:L.SZONE,sequence:0}]})===0,'#44 control: an MST aimed at Waboku itself'+tag);
 }
 // #47 (Rhypo, Dec 18): Call of the Haunted revived Mystical Elf on the CPU's own turn, where it had to stay in Attack Position
 // (800 ATK). A wall is revived at their End Phase instead, and may then go to Defense on our turn.
 {
  const haunt=({phase=512,player=1-seat,grave='Mystical Elf'}={})=>{const b=board(seat,{player,phase}),{e,put,me,foe}=b;
   put(grave,me,L.GRAVE);const coh=put('Call of the Haunted',me,L.SZONE,{sequence:0,position:DOWN});put('Wolf Axwielder',foe,L.MZONE,{sequence:0});
   return b.ctx({type:M.SELECT_CHAIN,player:me,selects:[h(coh)]}).activation(coh,true);};
  ok(haunt()>=0,'#47: at their End Phase Call of the Haunted revives the 2000 DEF Mystical Elf against a 1650 attacker'+tag);
  ok(haunt({phase:4})<0,'#47 control: not in their Main Phase 1 (it still waits for the End Phase)'+tag);
  ok(haunt({grave:'Kuriboh'})<0,'#47 negative: nothing in the GY that stops the 1650 attacker'+tag);
 }
 // #46 (Rhypo, Dec 17): Pegasus Tributed Blue-Eyes Toon Dragon (3000) for Toon Summoned Skull (2500). A locked Tribute counted as
 // free even when the lock (Messenger of Peace...) holds the new Toon as well.
 {
  const toon=({lock='Messenger of Peace',fodder=null}={})=>{const b=board(seat,{phase:256}),{e,put,me,foe}=b;
   put('Toon World',me,L.SZONE,{sequence:0,position:1});put('Blue-Eyes Toon Dragon',me,L.MZONE,{sequence:0});if(fodder)put(fodder,me,L.MZONE,{sequence:1});
   const s=put('Toon Summoned Skull',me,L.HAND);put('Celtic Guardian',foe,L.MZONE,{sequence:0});if(lock)put(lock,foe,L.SZONE,{sequence:0,position:1});
   return b.ctx(idle(me,{special_summons:[h(s)],to_bp:false})).specialOk(s);};
  for(const lock of ['Messenger of Peace','Gravity Bind','Swords of Revealing Light'])ok(toon({lock})===false,`#46: no Blue-Eyes Toon Dragon for Toon Summoned Skull under ${lock}`+tag);
  ok(toon({lock:null})===false,'#46 control: nor without a lock'+tag);
  ok(toon({fodder:'Sinister Serpent'})===true,'#46 control: a Sinister Serpent is still worth Tributing for it'+tag);
 }
}
// #45 (real birb, Dec 16): the CPU (seat 1) spent cards on a monster a player relic protects. Normal Barrier: Normal Monsters
// are unaffected by the opponent's Spells. The decision to activate read it, the pick among targets and Book of Moon did not.
{
 const pick=(spell,relics)=>{const b=board(1,{relics:[relics,[]]}),{e,put,me,foe}=b;
  const bewd=put('Blue-Eyes White Dragon',foe,L.MZONE,{sequence:0}),gorilla=put('Berserk Gorilla',foe,L.MZONE,{sequence:1});const own=put('Kuriboh',me,L.MZONE,{sequence:0});
  const src=put(spell,me,L.SZONE,{sequence:0,position:1});e.effect={code:src.code,player:me};
  const r=e.chooseDecision({type:M.SELECT_CARD,player:me,min:1,max:1,selects:[bewd,gorilla,own].map(c=>({...h(c),position:1})),can_cancel:false});
  return name=>[bewd,gorilla,own][r.indicies[0]].code===id(name);};
 for(const s of ['Book of Moon','Shrink','Stop Defense'])ok(pick(s,['normal_barrier'])('Berserk Gorilla'),`#45: ${s} skips the Normal Monster under Normal Barrier`);
 ok(pick('Book of Moon',[])('Blue-Eyes White Dragon'),'#45 control: without the relic Book of Moon takes the 3000 Blue-Eyes');
 ok(pick('Snipe Hunter',['normal_barrier'])('Blue-Eyes White Dragon'),'#45 control: a monster effect (Snipe Hunter) still takes it');
 // Book of Moon at their attack.
 const moon=relics=>{const b=board(1,{player:0,phase:8,relics:[relics,[]]}),{e,put,me,foe}=b;
  const a=put('Blue-Eyes White Dragon',foe,L.MZONE,{sequence:0}),t=put('Mystical Elf',me,L.MZONE,{sequence:0,position:DEF_UP});
  const c=put('Book of Moon',me,L.SZONE,{sequence:0,position:DOWN});e.attackCard={...a};e.attackTarget={...t};
  return b.ctx({type:M.SELECT_CHAIN,player:me,selects:[h(c)]}).activation(c,true);};
 ok(moon(['normal_barrier'])<0,'#45: Book of Moon is not chained to an attacker under Normal Barrier');
 ok(moon([])>=0,'#45 control: without the relic it is');
}
console.log(`test_promises_dec19_cpu: ${checks} checks passed`);
