// Behaviour flags reviewed on 2026-12-21 (after v0.2.65), CPU play group (sub-agent "c"). Hand-built boards ask the CPU's
// policy directly (both seats, each rule with a control case); the Sheep Token case plays a real core duel. Code carries the
// tag "review Dec 21".
//   runtime/ai/node.exe android/test_flags_dec21_cpu.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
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
 // ce7b667f: Horn of the Unicorn goes back on top of their Deck, so Mystical Space Typhoon takes a Set card instead.
 {
  const make=equip=>{const b=board(seat),{e,put,me,foe}=b;const ox=put('Battle Ox',foe,L.MZONE,{sequence:0});
   const eq=put(equip,foe,L.SZONE,{sequence:0,position:UP,equipCard:{controller:foe,location:L.MZONE,sequence:0}});const set=put('Waboku',foe,L.SZONE,{sequence:1});
   const mst=put('Mystical Space Typhoon',me,L.SZONE,{sequence:0});e.effect={code:mst.code,player:me};const s=b.ctx(null);
   return {eq:s.targetScore('Mystical Space Typhoon',eq,{}),set:s.targetScore('Mystical Space Typhoon',set,{})};};
  const horn=make('Horn of the Unicorn'),axe=make('Axe of Despair');
  ok(horn.eq<horn.set,'ce7b667f: Mystical Space Typhoon takes the Set card over Horn of the Unicorn'+tag);
  ok(axe.eq>axe.set,'control: an Axe of Despair is still taken first'+tag);
 }
 // c30e3339: Crush Card Virus waits for their Standby Phase while their face-up Sacred Phoenix of Nephthys would come back.
 {
  const make=(phase,bird)=>{const b=board(seat,{phase,player:1-seat}),{e,put,me,foe}=b;put(bird,foe,L.MZONE,{sequence:0});put('Gemini Elf',foe,L.MZONE,{sequence:1});
   put('Sangan',me,L.MZONE,{sequence:0});const v=put('Crush Card Virus',me,L.SZONE,{sequence:0});return b.ctx(chainP(me,[v])).activation(v,true);};
  ok(make(1,'Sacred Phoenix of Nephthys')<0,'c30e3339: no Crush Card Virus in their Draw Phase against Sacred Phoenix of Nephthys'+tag);
  ok(make(1,'Summoned Skull')===make(2,'Summoned Skull'),'control: without the Phoenix the Draw Phase is judged as the Standby Phase'+tag);
 }
 // bad897b3: their Torrential Tribute in the chain already destroys every monster: ours is not chained to it.
 {
  const make=theirs=>{const b=board(seat,{player:1-seat}),{e,put,me,foe}=b;for(let i=0;i<3;i++)put('Summoned Skull',foe,L.MZONE,{sequence:i});
   const t=put(theirs,foe,L.SZONE,{sequence:0,position:UP});const mine=put('Torrential Tribute',me,L.SZONE,{sequence:0});
   e.activeChain=[link(t,foe)];e.lastSummoned=[{controller:foe,location:L.MZONE,sequence:2}];return b.ctx(chainP(me,[mine])).activation(mine,true);};
  ok(make('Torrential Tribute')<0,'bad897b3: Torrential Tribute is not chained to their Torrential Tribute'+tag);
  ok(make('Trap Hole')>=0,'control: chained to their Trap Hole it still wipes three Summoned Skulls'+tag);
 }
 // c4f3386f: Dark Jeroid takes ATK from the Attack Position monster our attackers can then beat, not from a Defense one.
 {
  const b=board(seat),{e,put,me,foe}=b;const elf=put('Gemini Elf',foe,L.MZONE,{sequence:0});const gs=put('Giant Soldier of Stone',foe,L.MZONE,{sequence:1,position:DEF_UP});
  put('Lord of Zemia',me,L.MZONE,{sequence:0});put('Terra the Terrible',me,L.MZONE,{sequence:1});const s=b.ctx(null);
  ok(s.targetScore('Dark Jeroid',elf,{})>s.targetScore('Dark Jeroid',gs,{}),'c4f3386f: Dark Jeroid on Gemini Elf, not the Defense Position Giant Soldier'+tag);
  const b2=board(seat),{put:put2}=b2;const elf2=put2('Gemini Elf',b2.foe,L.MZONE,{sequence:0});const gs2=put2('Giant Soldier of Stone',b2.foe,L.MZONE,{sequence:1});
  put2('Lord of Zemia',b2.me,L.MZONE,{sequence:0});const s2=b2.ctx(null);
  ok(s2.targetScore('Dark Jeroid',gs2,{})>0&&s2.targetScore('Dark Jeroid',elf2,{})>0,'control: Attack Position targets still score'+tag);
 }
 // 4bac8a42: under a forced-attack relic (Barbarian's Rage) a revived The Forgiving Maiden (850) is not put in Attack
 // Position on the strength of an Axe of Despair still in hand.
 {
  const make=axe=>{const relics=[['cursed_barbarians_rage'],[]];const b=board(seat,{relics}),{e,put,me,foe}=b;put('Shining Angel',foe,L.MZONE,{sequence:0});
   if(axe)put('Axe of Despair',me,L.HAND);const maiden=put('The Forgiving Maiden',me,L.GRAVE);return b.ctx(idle(me)).betterPosition({code:maiden.code,controller:me,location:L.HAND,special:true});};
  ok(make(true)===false,'4bac8a42: Defense Position for The Forgiving Maiden under Barbarian\'s Rage, Axe in hand or not'+tag);
  ok(make(false)===false,'control: Defense Position without the Axe'+tag);
 }
 // 08839f24: Sword of the Soul-Eater only when the carrier can attack and ends above their strongest monster; it goes on the
 // strongest Normal Monster.
 {
  const make=duckPos=>{const b=board(seat),{e,put,me,foe}=b;put('Aqua Spirit',foe,L.MZONE,{sequence:0,attack:2400});
   const dewan=put('Phantom Dewan',me,L.MZONE,{sequence:0});const duck=put('Sonic Duck',me,L.MZONE,{sequence:1,position:duckPos});
   const sw=put('Sword of the Soul-Eater',me,L.HAND);e.effect={code:sw.code,player:me};const s=b.ctx(idle(me,{activates:[sw]}));
   return {v:s.activation(sw,false),dewan:s.targetScore('Sword of the Soul-Eater',dewan,{}),duck:s.targetScore('Sword of the Soul-Eater',duck,{})};};
  const def=make(DEF_UP),atk=make(1);
  ok(def.v<0,'08839f24: no Sword of the Soul-Eater when only Phantom Dewan (1700 after) can attack a 2400'+tag);
  ok(atk.v>=0&&atk.duck>atk.dewan,'control: Sonic Duck in Attack Position carries it to 2700'+tag);
 }
 // a66f0c3f: a Set Ojama Trio is activated in answer to Heavy Storm.
 {
  const make=storm=>{const b=board(seat,{player:1-seat}),{e,put,me,foe}=b;const o=put('Ojama Trio',me,L.SZONE,{sequence:0});
   if(storm){const hs=put('Heavy Storm',foe,L.SZONE,{sequence:0,position:UP});e.activeChain=[link(hs,foe)];}
   return b.ctx(chainP(me,[o])).activation(o,true);};
  ok(make(true)>0,'a66f0c3f: Ojama Trio chained to Heavy Storm'+tag);
  ok(make(false)<0,'control: not in their Main Phase without a threat'+tag);
 }
 // 3e3fde69: Michizure does not count a monster already destroyed by battle (it can no longer be targeted).
 {
  const make=status=>{const b=board(seat,{phase:8}),{e,put,me,foe}=b;put('4-Starred Ladybug of Doom',foe,L.MZONE,{sequence:0,position:DEF_UP,attack:2400,status});
   put('Seiyaryu',me,L.MZONE,{sequence:0});const m=put('Michizure',me,L.SZONE,{sequence:0});return b.ctx(chainP(me,[m])).activation(m,true);};
  ok(make(0x4000)<0,'3e3fde69: no Michizure when their only monster is already destroyed by battle'+tag);
  ok(make(0)>0,'control: Michizure on a live target'+tag);
 }
 // f81e107d: our Set Cyber Jar attacked and flipped destroys every monster anyway: no Shrink.
 {
  const make=(jar,declared)=>{const b=board(seat,{phase:8,player:1-seat}),{e,put,me,foe}=b;const clown=put('Dream Clown',foe,L.MZONE,{sequence:0});
   const d=put(jar,me,L.MZONE,{sequence:0,position:DEF_UP});const sh=put('Shrink',me,L.SZONE,{sequence:0});
   e.inDamageStep=true;e.attackCard={controller:foe,location:L.MZONE,sequence:0,code:clown.code};e.attackTarget={controller:me,location:L.MZONE,sequence:0,position:declared};
   return b.ctx(chainP(me,[sh])).activation(sh,true);};
  ok(make('Cyber Jar',DOWN)<0,'f81e107d: no Shrink for a Cyber Jar flipped by the attack'+tag);
  ok(make('Morphing Jar',DOWN)>=0,'control: Shrink still saves a flipped Morphing Jar'+tag);
 }
 // 6adc07ec: in our Main Phase, Dark Hole removes the face-up attacker that would deal lethal next turn.
 {
  const make=lp=>{const b=board(seat,{lp:seat?[8000,lp]:[lp,8000]}),{e,put,me,foe}=b;put('Obelisk the Tormentor',foe,L.MZONE,{sequence:0});
   put('Morphing Jar',me,L.MZONE,{sequence:0});put('Senju of the Thousand Hands',me,L.MZONE,{sequence:1,position:DEF_UP});put('Sinister Serpent',me,L.MZONE,{sequence:2,position:DOWN});
   const dh=put('Dark Hole',me,L.HAND);return b.ctx(idle(me,{activates:[dh],to_bp:false})).activation(dh,false);};
  ok(make(3300)>=100,'6adc07ec: Dark Hole on Obelisk the Tormentor before it attacks our 700 ATK Morphing Jar at 3300 LP'+tag);
  ok(make(8000)<100,'control: no emergency wipe at 8000 LP'+tag);
 }
 // 43f321d5: Formation Union only when a Union has a partner free to carry it.
 {
  const make=carried=>{const b=board(seat),{e,put,me,foe}=b;put('X-Head Cannon',me,L.MZONE,{sequence:0});put('Y-Dragon Head',me,L.MZONE,{sequence:1});
   if(carried)put('Y-Dragon Head',me,L.SZONE,{sequence:0,position:UP,equipCard:{controller:me,location:L.MZONE,sequence:0}});
   const fu=put('Formation Union',me,L.SZONE,{sequence:1});return b.ctx(idle(me,{activates:[fu]})).activation(fu,false);};
  ok(make(true)<0,'43f321d5: no Formation Union when X-Head Cannon already carries a Union'+tag);
  ok(make(false)>0,'control: Formation Union equips Y-Dragon Head to a free X-Head Cannon'+tag);
 }
}

// 77c38372 (real core duel): a 0/0 Sheep Token left in Attack Position goes to Defense before the CPU's turn ends.
{
 const duel=await new MobileDuel(allCards).init([data,scripts]);
 const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
 let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';
 for(const p of [0,1])for(let i=0;i<10;i++)s+=add('Kuriboh',p,'DECK','FACEDOWN');
 s+=add('Sheep Token',1,'MZONE','FACEUP_ATTACK',1)+add('Sheep Token',1,'MZONE','FACEUP_DEFENSE',2)+add("Gravekeeper's Assailant",0,'MZONE','FACEUP_DEFENSE',0)+'Debug.ReloadFieldEnd()\n';
 duel.start([],[],8000,8000,0,7,[],[],s,0);duel.core.startDuel(duel.h);duel.advance();
 const pass=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:m.player===0&&m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.player===0&&m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:duel.auto(m);
 let seenCpu=false;
 for(let i=0;i<300&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(m.player===1&&m.type===M.SELECT_IDLECMD)seenCpu=true;if(seenCpu&&m.player===0&&m.type===M.SELECT_IDLECMD)break;duel.respond(pass(m));}
 const tokens=duel.query(1,L.MZONE).filter(c=>c&&duel.name(c.code)==='Sheep Token');
 ok(seenCpu&&tokens.length===2&&tokens.every(c=>!(c.position&1)),'77c38372: both Sheep Tokens are in Defense Position after the CPU\'s turn');
 duel.destroy?.();
}
console.log('test_flags_dec21_cpu: '+checks+' checks passed');
