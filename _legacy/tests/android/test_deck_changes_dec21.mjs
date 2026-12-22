// User's CPU notes with the Dec 21 deck changes (21 CPU decks): Mind Control, Hammer Shot and Heart of Clear Water.
// Hand-built boards ask the CPU's policy directly, for both seats, each rule with a control case.
//   runtime/ai/node.exe android/test_deck_changes_dec21.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';import {smartContext} from './web/smart_policy.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
function board(seat,{turn=5,phase=4,player=seat}={}){
 const e=new MobileDuel(allCards);
 Object.assign(e,{data,lp:[8000,8000],turn,player,phase,events:[],visuals:[],peak:{turns:0},pendingSummons:[],activeChain:[],battleProtected:[false,false],
  tributeSets:new Set(),releasedForSet:[0,0],cancelledAttacks:new Map(),piercingTurn:{},piercingCards:new Map(),feedbackStats:new Map(),
  misprintedHands:[new Set(),new Set()],misprintedHandStats:[new Map(),new Map()],attackLocks:new Map(),attacksThisTurn:new Map(),aiModifiers:{activeRelics:[[],[]],statRelics:[[],[]],firstPlayer:0}});
 const zones=[{},{}];
 e.query=(s,l)=>{const z=zones[s][l]||[];return l===L.MZONE||l===L.SZONE?Array.from({length:l===L.MZONE?5:6},(_,i)=>z.find(c=>c.sequence===i)||null):z;};
 const put=(name,side,loc,{position=loc===L.MZONE?1:loc===L.SZONE?10:0,sequence,...more}={})=>{
  const list=zones[side][loc]||(zones[side][loc]=[]);const code=id(name),d=data[code]||{};
  const c={code,controller:side,owner:side,location:loc,sequence:sequence??list.length,position,attack:d.attack,defense:d.defense,level:d.level,attribute:d.attribute,race:d.race,status:0,...more};
  list.push(c);return c;};
 for(let i=0;i<12;i++){put('Kuriboh',0,L.DECK);put('Kuriboh',1,L.DECK);}
 return {e,put,me:seat,foe:1-seat,ctx:prompt=>smartContext(e,seat,L,prompt)};
}
const idle=(seat,cards)=>({type:M.SELECT_IDLECMD,player:seat,summons:[],monster_sets:[],activates:cards,spell_sets:[],special_summons:[],pos_changes:[],to_bp:true});
const DEF_UP=4,DOWN=8;

for(const seat of [0,1]){
 const tag=` (seat ${seat})`;
 // Mind Control: their monster is the strongest on the field -> activate; ours is stronger -> the old rule (no lethal) holds it.
 {
  const make=(theirs,mine)=>{const b=board(seat),{put,me,foe}=b;put(theirs,foe,L.MZONE,{sequence:0});put('Kuriboh',foe,L.MZONE,{sequence:1,position:DEF_UP});
   put(mine,me,L.MZONE,{sequence:0});const mc=put('Mind Control',me,L.HAND);const s=b.ctx(idle(me,[mc]));
   return {act:s.activation(mc,false),best:s.targetScore('Mind Control',b.e.query(foe,L.MZONE)[0],{}),kuri:s.targetScore('Mind Control',b.e.query(foe,L.MZONE)[1],{})};};
  const strong=make('Summoned Skull','Battle Ox');
  ok(strong.act>0,'Mind Control goes up when their Summoned Skull is the strongest monster'+tag);
  ok(strong.best>strong.kuri,'Mind Control takes the strongest monster, not the Kuriboh'+tag);
  ok(make('Battle Ox','Summoned Skull').act<0,'control: our Summoned Skull is the strongest, so Mind Control waits'+tag);
 }
 // Mind Control cannot take Spirit Reaper (it dies when targeted): no activation for it.
 {
  const b=board(seat),{put,me,foe}=b;put('Spirit Reaper',foe,L.MZONE,{sequence:0});put('Kuriboh',me,L.MZONE,{sequence:0,position:DEF_UP});
  const mc=put('Mind Control',me,L.HAND);ok(b.ctx(idle(me,[mc])).activation(mc,false)<0,'Mind Control is not cast at an untakeable Spirit Reaper'+tag);
 }
 // Hammer Shot: theirs strongest and highest ATK in Attack Position -> yes; our monster has the highest ATK -> never;
 // their strongest is in Defense Position (Hammer Shot would hit something else) -> never.
 {
  const make=(theirs,mine,pos=1)=>{const b=board(seat),{put,me,foe}=b;put(theirs,foe,L.MZONE,{sequence:0,position:pos});put(mine,me,L.MZONE,{sequence:0});
   const h=put('Hammer Shot',me,L.HAND);return b.ctx(idle(me,[h])).activation(h,false);};
  ok(make('Summoned Skull','Battle Ox')>0,'Hammer Shot destroys their Summoned Skull, the strongest and highest-ATK monster'+tag);
  ok(make('Battle Ox','Summoned Skull')<0,'Hammer Shot is never cast when our monster has the highest ATK'+tag);
  ok(make('Summoned Skull','Battle Ox',DEF_UP)<0,'Hammer Shot is never cast when their strongest monster is in Defense Position'+tag);
  // A tie at the top ATK: we choose their monster.
  const b=board(seat),{put,me,foe}=b;const t=put('Summoned Skull',foe,L.MZONE,{sequence:0});const m=put('Summoned Skull',me,L.MZONE,{sequence:0});
  const s=b.ctx(null);ok(s.targetScore('Hammer Shot',t,{})>s.targetScore('Hammer Shot',m,{}),'Hammer Shot breaks a tie on their monster'+tag);
 }
 // Heart of Clear Water: Ojama first, never 1300+ ATK, never Exiled Force, never with only Set / 1300+ / Exiled Force.
 {
  const b=board(seat),{put,me,foe}=b;put('Battle Ox',foe,L.MZONE,{sequence:0});
  const ex=put('Exiled Force',me,L.MZONE,{sequence:0}),oj=put('Ojama Yellow',me,L.MZONE,{sequence:1}),cat=put('Rescue Cat',me,L.MZONE,{sequence:2}),ox=put('Mad Dog of Darkness',me,L.MZONE,{sequence:3});
  const h=put('Heart of Clear Water',me,L.HAND),s=b.ctx(idle(me,[h]));
  ok(s.activation(h,false)>0,'Heart of Clear Water goes up beside an Ojama'+tag);
  const sc=c=>s.targetScore('Heart of Clear Water',c,{});
  ok(sc(oj)>sc(cat),'Heart of Clear Water prefers Ojama Yellow over Rescue Cat'+tag);
  ok(sc(cat)>sc(ex)&&sc(cat)>sc(ox),'Heart of Clear Water never goes on Exiled Force or a 1300+ ATK monster'+tag);
  ok(sc(b.e.query(foe,L.MZONE)[0])<sc(cat),'Heart of Clear Water never goes on their monster'+tag);
 }
 {
  const make=list=>{const b=board(seat),{put,me,foe}=b;put('Battle Ox',foe,L.MZONE,{sequence:0});
   list.forEach(([n,pos],i)=>put(n,me,L.MZONE,{sequence:i,position:pos}));const h=put('Heart of Clear Water',me,L.HAND);return b.ctx(idle(me,[h])).activation(h,false);};
  ok(make([['Ojama Green',DOWN],['Mad Dog of Darkness',1],['Exiled Force',1]])<0,'no Heart of Clear Water with only a Set monster, a 1900 ATK monster and Exiled Force'+tag);
  ok(make([['Ojama Green',DOWN],['Ojama Black',1]])>0,'control: a face-up Ojama Black takes it'+tag);
 }
}
console.log(`PASS deck changes Dec 21: Mind Control, Hammer Shot, Heart of Clear Water (${checks} checks)`);
