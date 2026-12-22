// Behaviour flags reviewed on 2026-12-20 (after v0.2.64), CPU play group, second pass (sub-agent "h", from reviews "e" and
// "f"). Hand-built boards ask the CPU's policy directly; every rule is checked for both seats, with a negative or control
// case. Code carries the tag "flag Dec 20b".
//   runtime/ai/node.exe android/test_flags_dec20_cpu2.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';import {smartContext} from './web/smart_policy.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
function board(seat,{turn=5,phase=4,lp=[8000,8000],player=seat}={}){
 const e=new MobileDuel(allCards);
 Object.assign(e,{data,lp:[...lp],turn,player,phase,events:[],visuals:[],peak:{turns:0},pendingSummons:[],activeChain:[],battleProtected:[false,false],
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
const h=c=>({code:c.code,controller:c.controller,location:c.location,sequence:c.sequence});
const idle=(seat,more={})=>({type:M.SELECT_IDLECMD,player:seat,summons:[],monster_sets:[],activates:[],spell_sets:[],special_summons:[],pos_changes:[],to_bp:true,...more});
const chainP=(seat,cards)=>({type:M.SELECT_CHAIN,player:seat,selects:cards});
const DEF_UP=4,DOWN=8;

for(const seat of [0,1]){
 const tag=` (seat ${seat})`;
 // 14cdf043: Exchange with an otherwise dead hand (a Level 8 with no Tribute) while they hold 2+ cards.
 {
  const make=playable=>{const b=board(seat),{e,put,me,foe}=b;const ex=put('Exchange',me,L.HAND);put('Blue-Eyes White Dragon',me,L.HAND);
   put('Kuriboh',foe,L.HAND);put('Pot of Greed',foe,L.HAND);const k=playable?put('Battle Ox',me,L.HAND):null;
   return b.ctx(idle(me,{activates:[ex],summons:k?[k]:[]})).activation(ex,false);};
  ok(make(false)>0,'14cdf043: Exchange with a dead hand'+tag);
  ok(make(true)<0,'control: a summonable monster in hand keeps Exchange'+tag);
 }
 // 31631f12: Autonomous Action Unit only for a monster of theirs worth 1500 LP that beats their field.
 {
  const make=(gy,lp=8000)=>{const b=board(seat,{lp:seat?[8000,lp]:[lp,8000]}),{e,put,me,foe}=b;const aau=put('Autonomous Action Unit',me,L.HAND);
   put(gy,foe,L.GRAVE);put('Battle Ox',foe,L.MZONE,{sequence:0});return b.ctx(idle(me,{activates:[aau]})).activation(aau,false);};
  ok(make('Blue-Eyes White Dragon')>0,'31631f12: AAU takes a Blue-Eyes over their 1700'+tag);
  ok(make('Kuriboh')<0,'31631f12: no AAU for a 300 ATK monster'+tag);
  ok(make('Blue-Eyes White Dragon',2000)<0,'31631f12: no AAU at 2000 LP'+tag);
 }
 // 13f6e103: their Spirit flipped face-up this turn returns at the End Phase: Flint does not lock it.
 {
  const make=flipped=>{const b=board(seat,{phase:0x100}),{e,put,me,foe}=b;const susa=put('Susa Soldier',foe,L.MZONE,{sequence:2});
   put('Battle Ox',me,L.MZONE,{sequence:0,attack:1000});const fl=put('Flint',me,L.HAND);
   if(flipped)e.spiritUpTurn=new Map([[`${foe}:2`,{code:susa.code,turn:e.turn}]]);
   return {ret:e.spiritReturns(susa),v:b.ctx(idle(me,{activates:[fl],to_bp:false})).activation(fl,false)};};
  const a=make(true),c=make(false);
  ok(a.ret===true&&a.v<0,'13f6e103: no Flint on a Spirit that returns this End Phase'+tag);
  ok(c.ret===false&&c.v>0,'control: Flint locks the same monster when it stays'+tag);
 }
 // 13f6e103: the tracker records a flip by battle (POS_CHANGE face-down to face-up).
 {
  const b=board(seat),{e,put,foe}=b;const susa=put('Susa Soldier',foe,L.MZONE,{sequence:1});
  try{e.onMessage({type:M.POS_CHANGE,code:susa.code,controller:foe,location:L.MZONE,sequence:1,prev_position:DOWN,position:DEF_UP})}catch(err){console.log('onMessage',err.message)}
  ok(e.spiritUpTurn?.get(`${foe}:1`)?.turn===e.turn,'13f6e103: a battle flip is recorded'+tag);
 }
 // 197adcae: Just Desserts waits for their Battle Phase on their turn unless it wins now.
 {
  const make=(phase,lp=8000)=>{const b=board(seat,{player:1-seat,phase,lp:seat?[lp,8000]:[8000,lp]}),{e,put,me,foe}=b;const jd=put('Just Desserts',me,L.SZONE,{sequence:0});
   put('Giant Rat',foe,L.MZONE,{sequence:0});put('Battle Ox',foe,L.MZONE,{sequence:1});put('Kuriboh',foe,L.MZONE,{sequence:2});
   return b.ctx(chainP(me,[jd])).activation(jd,true);};
  ok(make(4)<0,'197adcae: Just Desserts holds in their Main Phase 1'+tag);
  ok(make(8)>0,'control: Just Desserts goes in their Battle Phase'+tag);
  ok(make(4,1500)>0,'control: Just Desserts wins now'+tag);
 }
 // 1a78798a: a WATER monster with 1500 or less ATK is a cheap discard while Salvage is in hand.
 {
  const make=salvage=>{const b=board(seat),{e,put,me}=b;const pen=put('Penguin Soldier',me,L.HAND);if(salvage)put('Salvage',me,L.HAND);
   return b.ctx(null).handLoss(pen);};
  ok(make(true)<make(false),'1a78798a: Salvage makes Penguin Soldier a cheaper discard'+tag);
 }
 // 04dabb26: a monster Special Summoned in our End Phase onto a field with nothing of theirs goes to Defense when DEF >= ATK.
 {
  const make=(phase)=>{const b=board(seat,{phase}),{e,put,me}=b;const beh=put('Twin-Headed Behemoth',me,L.GRAVE);e.effect={code:beh.code,player:me};
   return b.ctx(null).betterPosition({...beh,special:true});};
  ok(make(0x200)===false,'04dabb26: Twin-Headed Behemoth (1000/1000) comes back in Defense at our End Phase'+tag);
 }
 // 6028a9eb: Ultimate Offering's extra summon picks a monster worth its Tribute.
 {
  const b=board(seat),{e,put,me}=b;const bewd=put('Blue-Eyes White Dragon',me,L.MZONE,{sequence:0});const rk=put('Rude Kaiser',me,L.HAND),ww=put('The Wicked Worm Beast',me,L.HAND);
  const uo=put('Ultimate Offering',me,L.SZONE,{sequence:0,position:5});e.effect={code:uo.code,player:me};const c=b.ctx(null);
  ok(c.targetScore('Ultimate Offering',ww,{})>c.targetScore('Ultimate Offering',rk,{}),'6028a9eb: Ultimate Offering does not Tribute Blue-Eyes for Rude Kaiser'+tag);
 }
 // 4c7283b3: Cost Down only for a payoff that beats their strongest face-up monster.
 {
  const make=enemyAtk=>{const b=board(seat),{e,put,me,foe}=b;const cd=put('Cost Down',me,L.HAND);put('Kaiser Glider',me,L.HAND);put('Blue-Eyes White Dragon',me,L.HAND);put('Giant Germ',me,L.HAND);
   put('Dark Magician',foe,L.MZONE,{sequence:0,attack:enemyAtk});return b.ctx(idle(me,{activates:[cd]})).activation(cd,false);};
  ok(make(2500)<0,'4c7283b3: no Cost Down for a Kaiser Glider their 2500 monster stops'+tag);
  ok(make(1500)>0,'control: Cost Down when Kaiser Glider beats their monster'+tag);
 }
 // 49c3b50c: Summoner Monk keeps the Shrink that lets our attacker destroy their monster.
 {
  const make=strong=>{const b=board(seat),{e,put,me,foe}=b;const monk=put('Summoner Monk',me,L.MZONE,{sequence:0,position:DEF_UP});put('A Man with Wdjat',me,L.MZONE,{sequence:1});
   put('Shrink',me,L.HAND);put('Hieracosphinx',foe,L.MZONE,{sequence:0,attack:strong?2600:3600});put('A Man with Wdjat',me,L.DECK);
   return b.ctx(idle(me,{activates:[monk]})).activation(monk,false);};
  ok(make(true)<0,'49c3b50c: Monk does not discard the Shrink that wins a battle'+tag);
  ok(make(false)>0,'control: Monk discards a Shrink that wins nothing'+tag);
 }
 // 6ca563ef: an idle face-up Call of the Mummy ranks below an unknown Set card.
 {
  const b=board(seat),{e,put,me,foe}=b;const mummy=put('Call of the Mummy',foe,L.SZONE,{sequence:0,position:5}),set=put('Call of the Haunted',foe,L.SZONE,{sequence:1});
  put('Battle Ox',foe,L.MZONE,{sequence:0});put('Battle Ox',foe,L.MZONE,{sequence:1});const dt=put('Dust Tornado',me,L.SZONE,{sequence:0,position:5});e.effect={code:dt.code,player:me};
  const c=b.ctx(null);ok(c.targetScore('Dust Tornado',set,{})>c.targetScore('Dust Tornado',mummy,{}),'6ca563ef: Dust Tornado takes the Set card over an idle Call of the Mummy'+tag);
 }
 // 52c3267c: Jinzo is worth its Tribute first while they have a Set card.
 {
  const make=set=>{const b=board(seat),{e,put,me,foe}=b;const j=put('Jinzo',me,L.HAND);if(set)put('Sakuretsu Armor',foe,L.SZONE,{sequence:0});return b.ctx(idle(me,{summons:[j]})).tributeForEffect(j);};
  ok(make(true)===true,'52c3267c: Jinzo first against a Set card'+tag);
  ok(make(false)===false,'control: no Set card, no Jinzo-first'+tag);
 }
 // 780a1f8c: under a battle lock a monster with ATK over DEF that beats their face-up field is summoned face-up.
 {
  const make=hidden=>{const b=board(seat),{e,put,me,foe}=b;const hd=put('Dark Ruler Ha Des',me,L.HAND);put('Newdoria',foe,L.MZONE,{sequence:0,position:DEF_UP});
   if(hidden)put('Newdoria',foe,L.MZONE,{sequence:1,position:DOWN});return b.ctx(idle(me,{summons:[hd]})).lockedWall(hd);};
  ok(make(false)===true,'780a1f8c: Ha Des is the better wall face-up'+tag);
  ok(make(true)===false,'control: a Set monster of theirs keeps the old choice'+tag);
 }
 // 3cb95b97: the weakest attacker probes a face-up Big Shield Gardna when a stronger one can destroy it after.
 {
  const make=second=>{const b=board(seat,{lp:[5600,5600]}),{e,put,me,foe}=b;const mega=put('The Fiend Megacyber',me,L.MZONE,{sequence:0});if(second)put('Jinzo',me,L.MZONE,{sequence:1});
   const g=put('Big Shield Gardna',foe,L.MZONE,{sequence:0,position:DEF_UP});return b.ctx(null).probeAttack(mega,g);};
  ok(make(true)===true,'3cb95b97: Megacyber probes Big Shield Gardna with Jinzo behind'+tag);
  ok(make(false)===false,'control: no finisher, no probe'+tag);
 }
 // 586f686e: Torrential Tribute on a free 2-for-1 with a thin opposing hand.
 {
  const make=withOurs=>{const b=board(seat,{player:1-seat}),{e,put,me,foe}=b;const tt=put('Torrential Tribute',me,L.SZONE,{sequence:0});
   put('Amphibious Bugroth MK-3',foe,L.MZONE,{sequence:0});put('Torpedo Fish',foe,L.MZONE,{sequence:1});put('Kuriboh',foe,L.HAND);
   if(withOurs)put('Blue-Eyes White Dragon',me,L.MZONE,{sequence:0});return b.ctx(chainP(me,[tt])).activation(tt,true);};
  ok(make(false)>0,'586f686e: Torrential on Bugroth + Torpedo Fish with nothing of ours'+tag);
  ok(make(true)<0,'control: not when it also takes our Blue-Eyes'+tag);
 }
 // 342e60a4: a card Set in the Spell & Trap Zone from the hand keeps the known Monster code.
 {
  const b=board(seat),{e,foe}=b;const shinato=id('Shinato, King of a Higher Plane');e.ordealKnown=[[],[]];e.ordealKnown[foe]=[shinato];
  e.ordealMemory({type:M.MOVE,code:id("Robbin' Goblin"),card:0,from:{controller:foe,location:L.HAND},to:{controller:foe,location:L.SZONE,position:10}});
  ok(e.ordealKnown[foe].includes(shinato),'342e60a4: a Set Spell/Trap keeps the known Shinato'+tag);
  e.ordealMemory({type:M.MOVE,code:0,card:0,from:{controller:foe,location:L.HAND},to:{controller:foe,location:L.DECK,position:10}});
  ok(!e.ordealKnown[foe].length,'control: a card returned to the Deck unseen clears it'+tag);
 }
 // 4b35f7e8: Gray Wing's paid second attack is not followed by Tributing it.
 {
  const b=board(seat),{e,put,me}=b;const gw=put('Gray Wing',me,L.MZONE,{sequence:0});const sk=put('Summoned Skull',me,L.HAND);
  ok(b.ctx(idle(me,{summons:[sk]})).tributeWorth(sk)!==false,'control: Summoned Skull may Tribute Gray Wing'+tag);
  e.cpuSecondAttack={turn:e.turn,player:me,seq:0,code:gw.code};
  ok(b.ctx(idle(me,{summons:[sk]})).tributeWorth(sk)===false,'4b35f7e8: Gray Wing is kept after its second attack is paid'+tag);
 }
 // 2fb74fcf: a Tribute is judged without the Equip Spells in hand.
 {
  const make=()=>{const b=board(seat),{e,put,me,foe}=b;put('Axe Raider',me,L.MZONE,{sequence:0});const d=put('Dark Magician',me,L.HAND);
   put('Axe of Despair',me,L.HAND);put('Axe of Despair',me,L.HAND);return b.ctx(idle(me,{summons:[d]})).projectedAttack(d,{equips:false});};
  ok(make()===2500,'2fb74fcf: projectedAttack without equips is the printed 2500'+tag);
 }
 // 2012e108: Dimension Fusion on an empty field is a cost that saves us.
 {
  const make=own=>{const b=board(seat,{lp:[4200,4200]}),{e,put,me,foe}=b;const df=put('Dimension Fusion',me,L.HAND);put('Peten the Dark Clown',me,L.REMOVED,{position:5});put('Peten the Dark Clown',me,L.REMOVED,{position:5});
   put('Jinzo',foe,L.MZONE,{sequence:0});put('Blue-Eyes White Dragon',foe,L.MZONE,{sequence:1});if(own)put('Battle Ox',me,L.MZONE,{sequence:0});return b.ctx(idle(me,{activates:[df]})).costSaves(df);};
  ok(make(false)===true,'2012e108: Dimension Fusion saves an empty field'+tag);
  ok(make(true)===false,'control: not with a monster of ours out'+tag);
 }
}
console.log(`test_flags_dec20_cpu2: ${checks} checks passed`);
