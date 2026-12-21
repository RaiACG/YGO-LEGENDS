// Blindfold, the boss curse (user, 2026-12-21, his Discord idea of Dec 19): the opponent's monsters are shown to you as
// face-down cards until they declare an attack or activate their effects; amplified every monster, base 50% per monster.
// masked-monsters.js tracks them from the core's messages; MobileDuel puts masked: true in the snapshot and hides the
// monster's name in the summon cue and the duel log. Run: runtime/ai/node.exe android/test_blindfold_dec21.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L,R,I,B} from './web/duel.js';import {MaskedMonsters,maskedChance} from './web/masked-monsters.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const mon=(controller,sequence)=>({controller,location:L.MZONE,sequence});
const move=(card,from,to)=>({type:M.MOVE,card,from,to});
try{
 // The marker passives.py writes.
 ok(maskedChance('x\n-- SHADOW_RUN_MASKED 1\ny')===1&&maskedChance('-- SHADOW_RUN_MASKED 0.5')===0.5&&maskedChance('')===0&&maskedChance('-- SHADOW_RUN_MASKED 7')===1,'the passives marker gives the chance');
 // Amplified: every monster that lands on the opponent's field is masked; yours never are.
 {
  const t=new MaskedMonsters(1,7);
  t.message(move(100,{controller:1,location:L.HAND,sequence:0},mon(1,2)),M,L);
  t.message(move(101,{controller:0,location:L.HAND,sequence:0},mon(0,2)),M,L);
  ok(t.isMasked(mon(1,2),L)&&!t.isMasked(mon(0,2),L),'the opponent\'s summoned monster is masked, yours is not');
  t.message(move(100,mon(1,2),mon(1,4)),M,L);
  ok(!t.isMasked(mon(1,2),L)&&t.isMasked(mon(1,4),L),'moving between the opponent\'s zones keeps it masked');
  t.message({type:M.ATTACK,card:mon(1,4)},M,L);
  ok(!t.isMasked(mon(1,4),L),'declaring an attack reveals it');
  t.message(move(102,{controller:1,location:L.GRAVE,sequence:0},mon(1,0)),M,L);
  ok(t.isMasked(mon(1,0),L),'a revived monster is masked too');
  t.message({type:M.CHAINING,code:102,controller:1,location:L.MZONE,sequence:0},M,L);
  ok(!t.isMasked(mon(1,0),L),'activating its effect on the field reveals it');
  // An effect activated in the hand (a monster that Special Summons itself) lands shown; the next one does not.
  t.message({type:M.CHAINING,code:103,controller:1,location:L.HAND,sequence:0},M,L);
  t.message(move(103,{controller:1,location:L.HAND,sequence:0},mon(1,1)),M,L);
  ok(!t.isMasked(mon(1,1),L),'a monster that activated its effect in the hand lands shown');
  t.message({type:M.CHAIN_END},M,L);
  t.message(move(104,{controller:1,location:L.DECK,sequence:0},mon(1,3)),M,L);
  ok(t.isMasked(mon(1,3),L),'after the chain, the next monster is masked again');
  // A monster the opponent takes from your field is already known; one you take from theirs is yours.
  t.message(move(105,mon(0,2),mon(1,2)),M,L);
  ok(!t.isMasked(mon(1,2),L),'a monster taken from your field stays shown');
  t.message(move(104,mon(1,3),mon(0,3)),M,L);
  ok(!t.isMasked(mon(1,3),L)&&!t.isMasked(mon(0,3),L),'a monster you take control of is not masked');
  t.message(move(104,mon(0,3),mon(1,3)),M,L);
  ok(!t.isMasked(mon(1,3),L),'and when it goes back it is known');
  // Leaving the field forgets it; the zone's next monster rolls again.
  t.message(move(100,mon(1,4),{controller:1,location:L.GRAVE,sequence:0}),M,L);
  ok(!t.isMasked(mon(1,4),L),'a monster leaving the field is forgotten');
  // Swap (Creature Swap): a masked monster that goes to you is not masked.
  const s=new MaskedMonsters(1,1);s.message(move(9,{controller:1,location:L.HAND,sequence:0},mon(1,0)),M,L);
  s.message({type:M.SWAP,card1:mon(1,0),card2:mon(0,1)},M,L);
  ok(!s.isMasked(mon(1,0),L)&&!s.isMasked(mon(0,1),L),'Creature Swap: what comes to the opponent from you is known');
  ok(!new MaskedMonsters(0,1).active,'no curse, nothing tracked');
 }
 // Base: each monster has a 50% chance, rolled from the duel seed in message order, so every seat agrees.
 {
  const run=seed=>{const t=new MaskedMonsters(0.5,seed),out=[];for(let i=0;i<400;i++){t.message(move(1,{controller:1,location:L.HAND,sequence:0},mon(1,0)),M,L);out.push(t.isMasked(mon(1,0),L));t.message(move(1,mon(1,0),{controller:1,location:L.GRAVE,sequence:0}),M,L)}return out};
  const a=run(12345),b=run(12345),c=run(999),hits=a.filter(Boolean).length;
  ok(JSON.stringify(a)===JSON.stringify(b),'the same seed masks the same monsters');
  ok(JSON.stringify(a)!==JSON.stringify(c),'another seed masks others');
  ok(hits>160&&hits<240,`about half are masked (${hits}/400)`);
 }
 // A real core duel: the CPU Normal Summons Vorse Raider, which you see face-down, then attacks directly and is shown.
 const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
 const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
 for(const chance of [1,0]){
  const duel=await new MobileDuel(allCards).init([data,scripts]);
  try{
   let s=(chance?`-- SHADOW_RUN_MASKED ${chance}\n`:'')+'Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';
   for(const p of [0,1])for(let i=0;i<10;i++)s+=`Debug.AddCard(${id('Kuriboh')},${p},${p},LOCATION_DECK,0,POS_FACEDOWN)\n`;
   s+=`Debug.AddCard(${id('Vorse Raider')},1,1,LOCATION_HAND,0,POS_FACEDOWN)\nDebug.ReloadFieldEnd()\n`;
   duel.start([],[],8000,8000,0,7,[],[],s,0);duel.core.startDuel(duel.h);duel.advance();
   ok(duel.maskedMonsters.active===!!chance,'the curse is read from the passives');
   let summoned=false,checked=false,attacked=false,seenMasked=false,summonCue=null,moveCue=null,log='',maskedNextTurn=null;
   for(let i=0;i<400&&duel.pending&&!duel.finished;i++){
    const m=duel.pending;
    if(m.player===1&&m.type===M.SELECT_IDLECMD){
     if(!summoned){const index=m.summons.findIndex(c=>duel.name(c.code)==='Vorse Raider');if(index>=0){summoned=true;duel.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SUMMON,index});continue}}
     // Back at the CPU's next choice, the summon has finished (its zone and position prompts are answered).
     if(summoned&&!checked){checked=true;const raider=duel.snapshot().players[1].monsters.find(c=>c&&duel.name(c.code)==='Vorse Raider');
      seenMasked=!!raider?.masked;summonCue=duel.visuals.find(v=>v.kind==='summon'&&v.card?.controller===1);moveCue=duel.visuals.find(v=>v.kind==='move'&&v.to?.controller===1&&v.to.location===L.MZONE);log=duel.logs.find(x=>/Opponent .* Summons/.test(x))||''}
     // Into the Battle Phase (or the End Phase, on a turn that has none), noting the monster is still masked.
     if(summoned&&!attacked){if(m.to_bp)maskedNextTurn=!!duel.snapshot().players[1].monsters.find(c=>c&&duel.name(c.code)==='Vorse Raider')?.masked;duel.respond({type:R.SELECT_IDLECMD,action:m.to_bp?I.TO_BP:I.TO_EP,index:null});continue}
     if(attacked)break;
    }
    if(m.player===1&&m.type===M.SELECT_BATTLECMD){
     const index=(m.attacks||[]).findIndex(c=>duel.name(c.code)==='Vorse Raider');
     if(!attacked&&index>=0){attacked=true;duel.respond({type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index});continue}
     if(attacked)break;
    }
    if(m.player===0&&m.type===M.SELECT_IDLECMD){duel.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});continue}
    duel.respond(m.type===M.SELECT_CHAIN?{type:R.SELECT_CHAIN,index:m.forced?0:null}:duel.auto(m));
   }
   ok(summoned&&attacked,`the CPU summoned and attacked (chance ${chance})`);
   const raider=duel.snapshot().players[1].monsters.find(c=>c&&duel.name(c.code)==='Vorse Raider');
   if(chance){
    ok(seenMasked,'right after the summon, the snapshot marks Vorse Raider masked');
    ok(maskedNextTurn===true,'it is still masked as the CPU enters the Battle Phase');
    ok(summonCue&&summonCue.code===0&&!/Vorse/.test(summonCue.text),'the summon cue carries no card');
    ok(log==='Opponent Normal Summons a monster.',`the duel log does not name it (${log})`);
    ok(moveCue&&moveCue.code===0,'the move cue into its zone carries no card');
    ok(raider&&!raider.masked,'after its attack it is shown');
    ok(duel.lp[0]===8000-1900,'the attack itself is untouched: 1900 damage');
   }else{
    ok(!seenMasked&&summonCue?.code&&moveCue?.code&&/Vorse Raider/.test(log)&&raider&&!raider.masked,'without the curse everything is shown as before');
   }
  }finally{try{duel.destroy()}catch{}}
 }
 console.log(`PASS Blindfold curse Dec 21: ${checks} checks`);
}catch(err){console.error(err);process.exitCode=1;}
