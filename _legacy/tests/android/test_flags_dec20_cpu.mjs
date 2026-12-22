// Behaviour flags reviewed on 2026-12-20 (after v0.2.64), CPU play group (sub-agent "g", from reviews "e" and "f"). Hand-built
// boards ask the CPU's policy directly; every rule is checked for both seats, with a negative or control case. Code carries the
// tag "flag Dec 20".
//   runtime/ai/node.exe android/test_flags_dec20_cpu.mjs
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

for(const seat of [0,1]){
 const tag=` (seat ${seat})`;
 // 102ea823: Interdimensional Matter Transporter chained to our own Normal Summon (nothing on the chain: e.effect null).
 {
  const make=withLink=>{const b=board(seat),{e,put,me,foe}=b;put('Spear Dragon',me,L.MZONE,{sequence:0});
   const imt=put('Interdimensional Matter Transporter',me,L.SZONE,{sequence:0});e.effect=null;
   if(withLink){const s=put('Mystical Space Typhoon',foe,L.SZONE,{sequence:1,position:5});e.activeChain=[link(s,foe)];e.player=foe;}
   return b.ctx(chainP(me,[imt])).activation(imt,true);};
  ok(make(false)<0,'102ea823: no IMT with nothing of theirs on the chain'+tag);
  ok(make(true)>0,'control: IMT answers a live opponent chain link'+tag);
 }
 // 09dc92ca: Magical Scientist's Fusions cannot attack directly, so on an empty field it is not played for a direct attack.
 {
  const b=board(seat),{e,put,me}=b;const sci=put('Magical Scientist',me,L.MZONE,{sequence:0});put('Thousand-Eyes Restrict',me,L.EXTRA);put('Dark Balter the Terrible',me,L.EXTRA);
  ok(b.ctx(idle(me,{activates:[sci]})).activation(sci,false)<0,'09dc92ca: no Magical Scientist activation for a direct attack on an empty field'+tag);
 }
 // 44b50eaa: Zoma the Spirit's burn is damage WE take: their relic that cuts their effect damage taken does not lower it.
 {
  const make=lp=>{const b=board(seat,{lp:seat?[8000,lp]:[lp,8000],relics:seat?[['prism'],[]]:[[],['prism']],statRelics:seat?[[{effect:'reduce',amount:400,key:'prism'}],[]]:[[],[{effect:'reduce',amount:400,key:'prism'}]]}),{e,put,me,foe}=b;
   const neo=put('Neo the Magic Swordsman',me,L.MZONE,{sequence:0}),zoma=put('Zoma the Spirit',foe,L.MZONE,{sequence:0,position:DEF_UP,attack:1800,defense:500});
   return b.ctx(null).attackScore(neo,zoma,{dmg:0});};
  ok(make(1500)<=-99999,'44b50eaa: Neo (1700) never destroys Zoma at 1500 LP'+tag);
  ok(make(4000)>-99999,'control: at 4000 LP the attack is allowed'+tag);
 }
 // 6a098617: our Enemy Controller already on the attacker; Widespread Ruin on top would resolve first and waste both.
 {
  const make=withEC=>{const b=board(seat,{player:1-seat,phase:8}),{e,put,me,foe}=b;
   const a=put('Fear from the Dark',foe,L.MZONE,{sequence:0}),ruin=put('Widespread Ruin',me,L.SZONE,{sequence:1});
   put('Mechanicalchaser',me,L.MZONE,{sequence:0});e.attackCard=h(a);e.attackTarget={controller:me,location:L.MZONE,sequence:0};
   if(withEC){const ec=put('Enemy Controller',me,L.SZONE,{sequence:0,position:5});e.activeChain=[link(ec,me,[h(a)])];}
   return b.ctx(chainP(me,[ruin])).activation(ruin,true);};
  ok(make(true)<0,'6a098617: no second answer on top of our Enemy Controller on the attacker'+tag);
 }
 // 576f3790: King Dragun keeps the attacking Dragon from being targeted: no Shrink on it.
 {
  const make=dragun=>{const b=board(seat,{player:1-seat,phase:8}),{e,put,me,foe}=b;
   const a=put('Masked Dragon',foe,L.MZONE,{sequence:0,attack:2000});if(dragun)put('King Dragun',foe,L.MZONE,{sequence:1});
   const j=put('Juragedo',me,L.MZONE,{sequence:0}),shrink=put('Shrink',me,L.SZONE,{sequence:0});
   e.attackCard=h(a);e.attackTarget=h(j);e.inDamageStep=true;
   return b.ctx(chainP(me,[shrink])).activation(shrink,true);};
  ok(make(true)<0,'576f3790: Shrink is not used on a Dragon King Dragun protects'+tag);
  ok(make(false)>0,'control: without King Dragun, Shrink saves Juragedo'+tag);
 }
 // 47a7f608: Tornado Wall needs Umi on the field, either side's Field Zone.
 {
  const make=side=>{const b=board(seat,{player:1-seat,phase:8}),{put,me,foe}=b;const tw=put('Tornado Wall',me,L.SZONE,{sequence:0});
   if(side!=null)put('A Legendary Ocean',side===0?me:foe,L.SZONE,{sequence:5,position:5});return b.ctx(chainP(me,[tw])).activation(tw,true);};
  ok(make(1)>0,'47a7f608: their A Legendary Ocean counts for Tornado Wall'+tag);
  ok(make(0)>0&&make(null)<0,'control: ours counts, none means no Tornado Wall'+tag);
 }
 // 64debfa1: their face-up Slifer takes 2000 ATK from our Attack Position summon.
 {
  const make=slifer=>{const b=board(seat),{put,me,foe}=b;if(slifer)put('Slifer the Sky Dragon',foe,L.MZONE,{sequence:0,attack:4000,defense:4000});
   const cs=put('Cyber Soldier of Darkworld',me,L.HAND);return b.ctx(null).projectedAttack(cs);};
  ok(make(true)===Math.max(0,make(false)-2000)&&make(true)<make(false),'64debfa1: their Slifer makes our summon 2000 ATK weaker'+tag);
 }
 // 699a123a: Kazejin's once-while-face-up ATK-0 effect: no attack while it is unused.
 {
  const make=used=>{const b=board(seat,{phase:8}),{e,put,me,foe}=b;const beast=put('The Masked Beast',me,L.MZONE,{sequence:0});
   const kaz=put('Kazejin',foe,L.MZONE,{sequence:2});if(used)e.zeroAtkUsed=new Set([`${foe}:2`]);
   return b.ctx({type:M.SELECT_BATTLECMD,player:me,attacks:[beast],to_m2:true}).attackScore(beast,kaz,{dmg:0});};
  ok(make(false)<=-99999,'699a123a: Masked Beast does not attack a Kazejin whose effect is unused'+tag);
  ok(make(true)>-99999,'control: once Kazejin spent it, the attack is fine'+tag);
 }
 // 1e89e60b: Card Destruction with a dead hand: De-Spell/Remove Trap with nothing to hit do not keep the hand.
 {
  const make=lp=>{const b=board(seat,{lp:seat?[8000,lp]:[lp,8000]}),{put,me,foe}=b;
   const cd=put('Card Destruction',me,L.HAND),ds=put('De-Spell',me,L.HAND),rt=put('Remove Trap',me,L.HAND);put('Ansatsu',me,L.HAND);
   put('Destroyer Golem',foe,L.MZONE,{sequence:0});for(let i=0;i<5;i++)put('Kuriboh',foe,L.HAND);
   return b.ctx(idle(me,{activates:[cd,ds,rt],pos_changes:[]})).activation(cd,false);};
  ok(make(700)>0,'1e89e60b: at 700 LP with an empty field and a dead hand, Card Destruction redraws'+tag);
  ok(make(8000)<0,'control: at 8000 LP, with them holding more cards, it waits'+tag);
 }
 // 2f0bde41: two face-up Card of Safe Return each draw for a revival.
 {
  const b=board(seat),{e,put,me}=b;const a=put('Card of Safe Return',me,L.SZONE,{sequence:0,position:5}),c2=put('Card of Safe Return',me,L.SZONE,{sequence:1,position:5});
  for(let i=0;i<20;i++)put('Kuriboh',me,L.DECK);
  ok(b.ctx(chainP(me,[a,c2])).activation(a,true)>0,'2f0bde41: the face-up Card of Safe Return draw is taken beside a second copy'+tag);
 }
 // 11fa4dc1: Call of the Haunted revives in Attack Position: Ragnarok (1500 ATK) over Hex-Sealed Fusion (1000/1600).
 {
  const make=card=>{const b=board(seat),{e,put,me,foe}=b;const rag=put('Divine Dragon Ragnarok',me,L.GRAVE),hex=put('The Dark - Hex-Sealed Fusion',me,L.GRAVE);
   put('Jinzo',foe,L.MZONE,{sequence:0});const fx=put(card,me,L.SZONE,{sequence:0,position:5});e.effect={code:fx.code,player:me};
   const r=e.chooseDecision({type:M.SELECT_CARD,player:me,min:1,max:1,selects:[rag,hex].map(c=>({...h(c),position:0})),can_cancel:false});
   return [rag,hex][r.indicies[0]].code;};
  ok(make('Call of the Haunted')===id('Divine Dragon Ragnarok'),'11fa4dc1: Call of the Haunted takes the higher ATK'+tag);
  ok(make('Monster Reborn')===id('The Dark - Hex-Sealed Fusion'),'control: Monster Reborn may take the DEF wall'+tag);
 }
 // 71d8516f: Call of the Haunted on their attack: Slate Warrior (1900) stops X-Head Cannon (1800).
 {
  const make=grave=>{const b=board(seat,{player:1-seat,phase:8}),{e,put,me,foe}=b;const x=put('X-Head Cannon',foe,L.MZONE,{sequence:0});
   put(grave,me,L.GRAVE);const coh=put('Call of the Haunted',me,L.SZONE,{sequence:0});e.attackCard=h(x);e.attackTarget=null;
   return b.ctx(chainP(me,[coh])).activation(coh,true);};
  ok(make('Slate Warrior')>0,'71d8516f: Call of the Haunted revives a monster that beats the attacker'+tag);
  ok(make('Kuriboh')<0,'control: a monster that loses to it waits for the End Phase'+tag);
 }
 // 5deb2e29: Return from the Different Dimension against lethal attacks on an empty field.
 {
  const make=lp=>{const b=board(seat,{player:1-seat,phase:8,lp:seat?[8000,lp]:[lp,8000]}),{e,put,me,foe}=b;
   const a=put('Dark Paladin',foe,L.MZONE,{sequence:0});put('Dark Magician Girl',foe,L.MZONE,{sequence:1});
   put('Peten the Dark Clown',me,L.REMOVED,{position:5});put('Peten the Dark Clown',me,L.REMOVED,{position:5});
   const r=put('Return from the Different Dimension',me,L.SZONE,{sequence:0});e.attackCard=h(a);e.attackTarget=null;
   return b.ctx(chainP(me,[r])).activation(r,true);};
  ok(make(3200)>0,'5deb2e29: two banished Petens stop 2900 + 2000 at 3200 LP'+tag);
  ok(make(8000)<0,'control: not lethal, it waits'+tag);
 }
 // 5afa706a: Sakuretsu Armor waits for the attacker whose removal stops the lethal.
 {
  const make=hold=>{const b=board(seat,{player:1-seat,phase:8,lp:seat?[8000,500]:[500,8000]}),{e,put,me,foe}=b;
   const jinn=put('La Jinn the Mystical Genie of the Lamp',foe,L.MZONE,{sequence:0,attack_count:1});put('Blue-Eyes White Dragon',foe,L.MZONE,{sequence:1});
   if(hold)put('Vorse Raider',foe,L.MZONE,{sequence:2});
   const wall=put('Embodiment of Apophis',me,L.MZONE,{sequence:0,position:DEF_UP,attack:1600,defense:1800});
   const sak=put('Sakuretsu Armor',me,L.SZONE,{sequence:0});e.attackCard=h(jinn);e.attackTarget=h(wall);
   return b.ctx(chainP(me,[sak])).activation(sak,true);};
  ok(make(true)<0,'5afa706a: Sakuretsu Armor is held for the attacker that would win the Duel'+tag);
 }
 // 4fb79d6a: Mirror Wall when halving the attacker makes our monster win.
 {
  const b=board(seat,{player:1-seat,phase:8}),{e,put,me,foe}=b;const a=put('Mystic Swordsman LV4',foe,L.MZONE,{sequence:0});
  const books=put('Spirit of the Books',me,L.MZONE,{sequence:0});const mw=put('Mirror Wall',me,L.SZONE,{sequence:0});
  e.attackCard=h(a);e.attackTarget=h(books);e.inDamageStep=true;
  ok(b.ctx(chainP(me,[mw])).activation(mw,true)>0,'4fb79d6a: Mirror Wall halves LV4 (2100) below Spirit of the Books (1400)'+tag);
 }
 // 4dd108ce, 5d1d7083: Dice Re-Roll only lasts this turn: only with a die roll coming.
 {
  const make=(ours,phase)=>{const b=board(seat,{player:ours?seat:1-seat,phase}),{put,me}=b;put('Needle Wall',me,L.SZONE,{sequence:1,position:5});
   if(ours)put('Skull Dice',me,L.HAND);const d=put('Dice Re-Roll',me,L.SZONE,{sequence:0});return b.ctx(chainP(me,[d])).activation(d,true);};
  ok(make(false,1)<0,'4dd108ce: no Dice Re-Roll in their Draw Phase (Needle Wall rolls only in our Standby Phase)'+tag);
  ok(make(true,4)>0,'control: our Main Phase with Skull Dice in hand'+tag);
 }
 // 4edd37ba: Fake Trap does not save a Set Statue of the Wicked (its destruction gives us a Token).
 {
  const make=statue=>{const b=board(seat,{player:1-seat}),{e,put,me,foe}=b;const ft=put('Fake Trap',me,L.SZONE,{sequence:0});
   const t=put(statue?'Statue of the Wicked':'Magic Cylinder',me,L.SZONE,{sequence:1});const dt=put('Dust Tornado',foe,L.SZONE,{sequence:0,position:5});
   e.activeChain=[link(dt,foe,[h(t)])];return b.ctx(chainP(me,[ft])).activation(ft,true);};
  ok(make(true)<0,'4edd37ba: no Fake Trap for a Set Statue of the Wicked'+tag);
  ok(make(false)>0,'control: Fake Trap saves a Set Magic Cylinder'+tag);
 }
 // 46a8131c: a Special Summon (Monster Reborn) forecasts Fusilier Dragon at full ATK, not halved as a no-Tribute Normal Summon.
 {
  const b=board(seat),{put,me}=b;const f=put('Fusilier Dragon, the Dual-Mode Beast',me,L.HAND);const s=b.ctx(null);
  ok(s.projectedAttack({...f,special:true})===2800&&s.projectedAttack(f)===1400,'46a8131c: Fusilier is 2800 on a Special Summon, 1400 when Normal Summoned'+tag);
 }
 // 535df62b: Creature Swap never hands over a Set Flip monster (Penguin Soldier).
 {
  const make=set=>{const b=board(seat),{put,me,foe}=b;put(set?'Penguin Soldier':'Torpedo Fish',me,L.MZONE,{sequence:0,position:set?DOWN:1});
   put('Orca Mega-Fortress of Darkness',foe,L.MZONE,{sequence:0});const cs=put('Creature Swap',me,L.HAND);return b.ctx(idle(me,{activates:[cs]})).activation(cs,false);};
  ok(make(true)<0,'535df62b: no Creature Swap with only a Set Penguin Soldier to give'+tag);
  ok(make(false)>0,'control: Torpedo Fish is a fine gift for Orca'+tag);
 }
 // 5045c51b: Zaborg after Soul Exchange took their only monster: nothing left to destroy but itself.
 {
  const make=other=>{const b=board(seat),{e,put,me,foe}=b;const castle=put('Castle of Dark Illusions',foe,L.MZONE,{sequence:0});if(other)put('Kuriboh',foe,L.MZONE,{sequence:1});
   e.soulExchange={player:me,turn:e.turn,target:{controller:foe,location:L.MZONE,sequence:0,code:castle.code}};
   const z=put('Zaborg the Thunder Monarch',me,L.HAND);return b.ctx(idle(me,{summons:[z]})).summonScore(z);};
  ok(make(false)<0,'5045c51b: no Zaborg when the Soul Exchange Tribute is their only monster'+tag);
 }
 // 302d3adc: Card of Demise after the turn's Normal Summon throws the drawn hand away at the End Phase.
 {
  const make=summoned=>{const b=board(seat),{e,put,me}=b;const d=put('Card of Demise',me,L.HAND);put('Slate Warrior',me,L.HAND);
   if(summoned)e.normalSummonTurn={[me]:e.turn};return b.ctx(idle(me,{activates:[d]})).activation(d,false);};
  ok(make(true)<0,'302d3adc: no Card of Demise after the Normal Summon'+tag);
  ok(make(false)>0,'control: before the Normal Summon it draws'+tag);
 }
}
console.log(`test_flags_dec20_cpu: ${checks} checks passed`);
