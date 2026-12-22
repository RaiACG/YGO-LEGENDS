// Behaviour flags reviewed on 2026-12-22 (after the Dec 21 review), CPU play group (sub-agent "cpu"). Hand-built boards ask
// the CPU's policy directly (both seats where the rule is seat-free, each rule with a control case). Code carries the tag
// "review Dec 22".
//   runtime/ai/node.exe android/test_flags_dec22_cpu.mjs   (SOFT=1 lists every failure)
import fs from 'node:fs';import {FieldKnowledge} from './web/field-knowledge.js';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';import {smartContext} from './web/smart_policy.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const soft=!!process.env.SOFT;const ok=(value,why)=>{if(soft&&!value){console.log("FAIL",why);return}assert(value,why);checks++};
function board(seat,{turn=5,phase=4,lp=[8000,8000],player=seat,relics=[[],[]]}={}){
 const e=new MobileDuel(allCards);
 Object.assign(e,{data,lp:[...lp],turn,player,phase,events:[],visuals:[],peak:{turns:0},pendingSummons:[],activeChain:[],battleProtected:[false,false],
  tributeSets:new Set(),releasedForSet:[0,0],cancelledAttacks:new Map(),piercingTurn:{},piercingCards:new Map(),feedbackStats:new Map(),
  misprintedHands:[new Set(),new Set()],misprintedHandStats:[new Map(),new Map()],attackLocks:new Map(),attacksThisTurn:new Map(),aiModifiers:{activeRelics:relics,statRelics:[[],[]],firstPlayer:0}});
 const zones=[{},{}];
 e.query=(s,l)=>{const z=zones[s][l]||[];return l===L.MZONE||l===L.SZONE?Array.from({length:l===L.MZONE?5:6},(_,i)=>z.find(c=>c.sequence===i)||null):z;};
 const put=(name,side,loc,{position=loc===L.MZONE?1:loc===L.SZONE?10:0,sequence,...more}={})=>{
  const list=zones[side][loc]||(zones[side][loc]=[]);const code=id(name),d=data[code]||{};
  const c={code,controller:side,owner:side,location:loc,sequence:sequence??list.length,position,attack:d.attack,defense:d.defense,level:d.level,attribute:d.attribute,race:d.race,status:0,...more};
  list.push(c);return c;};
 for(let i=0;i<12;i++){put('Kuriboh',0,L.DECK);put('Kuriboh',1,L.DECK);}
 return {e,put,me:seat,foe:1-seat,ctx:prompt=>smartContext(e,seat,L,prompt)};
}
const idle=(seat,more={})=>({type:M.SELECT_IDLECMD,player:seat,summons:[],monster_sets:[],activates:[],spell_sets:[],special_summons:[],pos_changes:[],to_bp:true,...more});
const chainP=(seat,cards)=>({type:M.SELECT_CHAIN,player:seat,selects:cards});
const link=(c,player,targets=[])=>({code:c.code,player,location:c.location,sequence:c.sequence,targets});
const DEF_UP=4,DOWN=8,UP=5;

for(const seat of [0,1]){
 const tag=` (seat ${seat})`;
 // 2f6f8da5: no Dark Energy on our Archfiend Soldier while their Mask of the Accursed keeps it from attacking.
 {
  const make=mask=>{const b=board(seat),{e,put,me,foe}=b;put('Rogue Doll',foe,L.MZONE,{sequence:0});put('Frenzied Panda',me,L.MZONE,{sequence:1,position:DEF_UP});
   const arch=put('Archfiend Soldier',me,L.MZONE,{sequence:0});
   if(mask)put('Mask of the Accursed',foe,L.SZONE,{sequence:0,position:UP,equipCard:{controller:me,location:L.MZONE,sequence:0}});
   const de=put('Dark Energy',me,L.HAND);e.effect={code:de.code,player:me};const s=b.ctx(idle(me,{activates:[de],pos_changes:[arch]}));
   return {v:s.activation(de,false),t:s.targetScore('Dark Energy',arch,{})};};
  ok(make(true).v<0,'2f6f8da5: no Dark Energy on an Archfiend Soldier held by their Mask of the Accursed'+tag);
  ok(make(false).v>=0,'control: Dark Energy still goes on a free Archfiend Soldier'+tag);
 }
 // ef93c1f3: a Set Ring of Destruction their Harpie's Feather Duster is destroying is used on their monster now.
 {
  const make=theirs=>{const b=board(seat,{player:1-seat}),{e,put,me,foe}=b;put('Two-Headed King Rex',foe,L.MZONE,{sequence:0});
   const t=put(theirs,foe,L.SZONE,{sequence:0,position:UP});const ring=put('Ring of Destruction',me,L.SZONE,{sequence:0});put('Metalmorph',me,L.SZONE,{sequence:1});
   e.activeChain=[link(t,foe)];e.effect={code:t.code,player:foe};return b.ctx(chainP(me,[ring])).activation(ring,true);};
  ok(make("Harpie's Feather Duster")>=0,"ef93c1f3: Ring of Destruction answers Harpie's Feather Duster with their monster on the field"+tag);
  ok(make('Pot of Greed')<0,'control: chained to a harmless Pot of Greed it still waits'+tag);
 }
 // 17e18c43: a Set Skill Drain their Harpies' Hunting Ground is destroying is not flipped for 1000 LP.
 {
  const make=hitSkill=>{const b=board(seat,{player:1-seat}),{e,put,me,foe}=b;put('Jinzo',foe,L.MZONE,{sequence:0});put('Exiled Force',foe,L.MZONE,{sequence:1});
   const hg=put("Harpies' Hunting Ground",foe,L.SZONE,{sequence:5,position:UP});const sd=put('Skill Drain',me,L.SZONE,{sequence:0});put('Negate Attack',me,L.SZONE,{sequence:1});
   e.activeChain=[link(hg,foe,[{controller:me,location:L.SZONE,sequence:hitSkill?0:1}])];e.effect={code:hg.code,player:foe};return b.ctx(chainP(me,[sd])).activation(sd,true);};
  ok(make(true)<0,"17e18c43: Skill Drain is not chained to Harpies' Hunting Ground that destroys it"+tag);
  ok(make(false)>=0,'control: with the other Set card hit, Skill Drain still answers their effect monsters'+tag);
 }
 // f510a580: Gravity Bind goes up only against a stronger monster it stops (Level 4 or higher).
 {
  const make=foeName=>{const b=board(seat,{player:1-seat}),{e,put,me,foe}=b;const m=put(foeName,foe,L.MZONE,{sequence:0});
   const gb=put('Gravity Bind',me,L.SZONE,{sequence:0});e.lastSummoned=[{controller:foe,location:L.MZONE,sequence:0}];return b.ctx(chainP(me,[gb])).activation(gb,true);};
  ok(make('Spirit Reaper')<0,'f510a580: no Gravity Bind against a lone Spirit Reaper (Level 3)'+tag);
  ok(make('Summoned Skull')>=0,'control: Gravity Bind against Summoned Skull'+tag);
 }
 // f32c200f: a monster that battled their face-up Attack Position The Unhappy Girl cannot attack (duel.js unhappyLocks).
 {
  const make=girlPos=>{const b=board(seat),{e,put,me,foe}=b;put('The Unhappy Girl',foe,L.MZONE,{sequence:3,position:girlPos});
   const mob=put('Mobius the Frost Monarch',me,L.MZONE,{sequence:2});e.unhappyLocks=new Map([[`${me}:2`,{controller:foe,sequence:3,code:mob.code}]]);
   return b.ctx(idle(me)).attackBlocked(mob,me);};
  ok(make(1)===true,'f32c200f: Mobius the Frost Monarch locked by The Unhappy Girl cannot attack'+tag);
  ok(make(DEF_UP)===false,'control: the lock ends while The Unhappy Girl is in Defense Position'+tag);
 }
 // e887be3a: The Wicked Eraser attacks first and destroys itself in Main Phase 2.
 {
  const make=phase=>{const b=board(seat,{phase}),{e,put,me,foe}=b;put("Van'Dalgyon the Dark Dragon Lord",foe,L.MZONE,{sequence:0});
   for(let i=1;i<5;i++)put('Mystical Elf',foe,L.MZONE,{sequence:i,position:DOWN});put('Cloning',foe,L.SZONE,{sequence:0});
   const er=put('The Wicked Eraser',me,L.MZONE,{sequence:0,attack:6000,defense:6000});return b.ctx(idle(me,{activates:[er],to_bp:phase===4})).activation(er,false);};
  ok(make(4)<0,'e887be3a: The Wicked Eraser does not destroy itself before its attack'+tag);
  ok(make(0x100)>=0,'control: in Main Phase 2 it still wipes their six cards'+tag);
 }
 // 4b0a951b replay: Cost Down's -2 Levels count, so Van'Dalgyon (Level 6 in hand) needs one Tribute.
 {
  const make=level=>{const b=board(seat),{e,put,me,foe}=b;put('Kuriboh',foe,L.MZONE,{sequence:0,position:DOWN});put('Metal Fiend Token',me,L.MZONE,{sequence:0});
   const v=put("Van'Dalgyon the Dark Dragon Lord",me,L.HAND,{sequence:0,level});const entry={code:v.code,controller:me,location:L.HAND,sequence:0};
   return b.ctx(idle(me,{summons:[entry]})).tributeWorth(entry);};
  ok(make(6)!==false,"4b0a951b: Van'Dalgyon at Level 6 after Cost Down is worth its one Tribute"+tag);
  ok(make(8)===false,'control: at Level 8 one monster is not enough'+tag);
 }
 // 162b2b11: Rescue Cat calls Ojama Yellow and Black when the Set Ojama Green can be Flip Summoned for Ojama Delta Hurricane!!.
 {
  const make=flip=>{const b=board(seat),{e,put,me,foe}=b;put('Gradius',foe,L.MZONE,{sequence:0});put('Mad Dog of Darkness',me,L.MZONE,{sequence:0});
   const green=put('Ojama Green',me,L.MZONE,{sequence:1,position:DOWN});const cat=put('Rescue Cat',me,L.MZONE,{sequence:2});
   put('Ojama Delta Hurricane!!',me,L.HAND);put('Ojama Yellow',me,L.DECK);put('Ojama Black',me,L.DECK);
   return b.ctx(idle(me,{activates:[cat],pos_changes:flip?[green]:[]})).activation(cat,false);};
  ok(make(true)>=0,'162b2b11: Rescue Cat calls Ojama Yellow and Black for Ojama Delta Hurricane!! with a Set Ojama Green to flip'+tag);
  ok(make(false)<0,'control: not while the Set Ojama Green cannot be flipped'+tag);
 }
 // 6256224c: Brain Control takes the one Tribute Levia-Dragon - Daedalus needs, on an empty field facing lethal.
 {
  const make=daedalus=>{const b=board(seat,{lp:seat?[6740,3100]:[3100,6740]}),{e,put,me,foe}=b;put('Horus the Black Flame Dragon LV6',foe,L.MZONE,{sequence:0,attack:3200});
   put('Armed Dragon LV3',foe,L.MZONE,{sequence:1});put('A Legendary Ocean',me,L.SZONE,{sequence:5,position:UP});
   if(daedalus)put('Levia-Dragon - Daedalus',me,L.HAND,{level:6});const bc=put('Brain Control',me,L.HAND);const s=b.ctx(idle(me,{activates:[bc]}));
   return {v:s.activation(bc,false),cost:!!s.costSaves?.(bc)};};
  const yes=make(true),no=make(false);
  ok(yes.v>=0&&yes.cost,'6256224c: Brain Control on Armed Dragon LV3 to Tribute for Levia-Dragon - Daedalus, its 800 LP worth paying'+tag);
  ok(no.v<0&&!no.cost,'control: no Brain Control without the monster to Tribute for'+tag);
 }
}

// 760e77c7: a monster revealed from the top of the Deck (Cyber Jar) and Set from it stays known to both players.
{
 const run=confirm=>{const k=new FieldKnowledge();const jar=id('Cyber Jar');
  if(confirm)k.message({type:M.CONFIRM_DECKTOP,player:0,cards:[{code:jar,controller:0,location:L.DECK,sequence:20}]},M,L);
  k.message({type:M.MOVE,card:jar,from:{controller:0,location:L.DECK,sequence:20,position:8},to:{controller:0,location:L.MZONE,sequence:2,position:8}},M,L);
  return k.known(1,{code:jar,controller:0,location:L.MZONE,sequence:2,position:8});};
 ok(run(true)===id('Cyber Jar'),'760e77c7: the CPU remembers the Cyber Jar Set from the revealed top of the Deck');
 ok(run(false)===0,'control: a monster Set from the Deck unseen stays unknown');
}

// fea8ae7a, 5349fc57: in Main Phase 2 with a hand that the End Phase would cut, the last Spell & Trap Zone takes a Trap.
for(const seat of [0,1]){
 const make=(phase,extra)=>{const b=board(seat,{phase}),{e,put,me,foe}=b;put('Blue-Eyes White Dragon',me,L.MZONE,{sequence:0});put('Gemini Elf',foe,L.MZONE,{sequence:0});
  put('Gravity Bind',foe,L.SZONE,{sequence:0,position:UP});for(let i=0;i<4;i++)put('Waboku',me,L.SZONE,{sequence:i,position:UP});
  const dt=put('Dust Tornado',me,L.HAND);put('Multiplication of Ants',me,L.HAND);for(let i=0;i<4+extra;i++)put('Big Insect',me,L.HAND);
  const r=e.auto(idle(me,{spell_sets:[dt],to_bp:phase===4}));return r.action===4&&r.index===0;};
 ok(make(0x100,1),'fea8ae7a: Dust Tornado is Set in the last zone in Main Phase 2 with 7 cards in hand (seat '+seat+')');
 ok(!make(0x100,0),'control: with 6 cards the zone is still kept for the Spell in hand (seat '+seat+')');
}

// Discord arase (no replay): Cannon Soldier is Normal Summoned when its burn wins, not Set.
for(const [lp,mine] of [[500,[]],[1000,['Kuriboh']],[1500,['Dark Magician','Kuriboh']]]){
 const b=board(1,{lp:[lp,8000]}),{e,put}=b;mine.forEach((n,i)=>put(n,1,L.MZONE,{sequence:i}));put('Blue-Eyes White Dragon',0,L.MZONE,{sequence:0});
 const cs=put('Cannon Soldier',1,L.HAND,{sequence:0});put('Kuriboh',1,L.HAND,{sequence:1});const entry={code:cs.code,controller:1,location:L.HAND,sequence:0};
 const r=e.auto(idle(1,{summons:[entry],monster_sets:[entry]}));
 ok(r.action===0&&r.index===0,`arase: Cannon Soldier Normal Summoned for ${lp} burn lethal`);
}
console.log('test_flags_dec22_cpu: '+checks+' checks passed');
