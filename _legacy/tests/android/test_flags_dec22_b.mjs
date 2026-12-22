// Behaviour flags after Dec 21, sub-agent b (review Dec 22). Run: runtime/ai/node.exe android/test_flags_dec22_b.mjs
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,R,L} from './web/duel.js';
let failed=0;
const ok=(cond,name)=>{console.log(`${cond?'ok  ':'FAIL'} ${name}`);if(!cond)failed++};
const root=fileURLToPath(new URL('../',import.meta.url));
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const web=new URL('./web/',import.meta.url),read=name=>JSON.parse(fs.readFileSync(new URL(name+'.json',web)));
const meta=read('content'),files=[read('engine-data'),read('scripts')],id=name=>meta.cards.find(c=>c.name===name).id;
const passives=(artifacts,curses=[],side=0)=>execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.');import passives
run={'artifacts':${JSON.stringify(artifacts)},'curses':${JSON.stringify(curses)},'challenge_level':0}
print(passives.script(run,telemetry=False) if ${side}==0 else passives.multiplayer_script(run,1))`],{cwd:root,encoding:'utf8',maxBuffer:1<<26});

// f3aab84a (review Dec 22): Hieroglyph Lithograph ("your hand size limit becomes 7") with Crowded Crypt ("Your hand size
// limit is reduced by 4") kept the relic's limit of 2: the core reads the relic's conditioned effect over the card's. The
// relic now reduces the card's 7, so the limit is 3. Without Lithograph it stays 2. Fails without the fix (limit 2).
async function endLimit(script,lithograph){
 const duel=await new MobileDuel([...meta.cards,...(meta.tokenCards||[])]).init(files);
 duel.start([...Array(3).fill(id('Hieroglyph Lithograph')),...Array(37).fill(id('Vorse Raider'))].reverse(),Array(40).fill(id('Vorse Raider')),8000,8000,13,7,[],[],script);
 let used=false,limit=null;
 for(let n=0;n<300&&duel.pending&&!duel.finished;n++){
  const m=duel.pending;
  if(m.type===M.SELECT_IDLECMD&&m.player===0){const i=(m.activates||[]).findIndex(c=>duel.name(c.code)==='Hieroglyph Lithograph');
   if(lithograph&&!used&&i>=0){used=true;duel.respond({type:R.SELECT_IDLECMD,action:5,index:i});continue}
   duel.respond({type:R.SELECT_IDLECMD,action:7});continue}
  if(m.type===M.SELECT_CARD&&m.player===0&&duel.turn===1){limit=duel.query(0,L.HAND).length-m.min;break}
  duel.respond(duel.auto());
 }
 duel.destroy();return limit;
}
{
 const crypt=passives(['cursed_crowded_crypt']);
 ok(await endLimit(crypt,false)===2,'f3aab84a Crowded Crypt alone: hand size limit 2');
 ok(await endLimit(crypt,true)===3,'f3aab84a Crowded Crypt + Hieroglyph Lithograph: 7 reduced by 4 = 3');
 ok(await endLimit(passives(['deep_pockets']),true)===10,'f3aab84a Deep Pockets + Hieroglyph Lithograph: 7 increased by 3 = 10');
 ok(await endLimit(passives(['cursed_starving_library']),true)===7,'f3aab84a Starving Library + Hieroglyph Lithograph: Lithograph\'s later "becomes 7"');
 ok(await endLimit(passives(['cursed_crowded_crypt'],['hand_limiter']),true)===1,'f3aab84a Crowded Crypt + Hand Limiter + Lithograph: 7-4-2 = 1');
 ok(/GetPlayerEffect\(e:GetOwnerPlayer\(\),EFFECT_HAND_LIMIT\)/.test(passives(['cursed_crowded_crypt'],[],1)),'f3aab84a the second seat\'s copy reads its own player\'s limits');
}

// 4884be8a (review Dec 22): with Ceremonial Bell face-up the CPU Set Don Zaloog from its revealed hand, and the player could
// not look at the Set card afterwards. The core reports a revealed hand card face-up (position 5) in its MOVE message;
// FieldKnowledge now remembers it like a face-up field card, so the zone gets its preview. Fails without the fix (0).
{
 const {FieldKnowledge}=await import('./web/field-knowledge.js');
 const k=new FieldKnowledge(),zaloog=76922029,to={controller:1,location:L.MZONE,sequence:2,position:8};
 k.message({type:M.MOVE,card:zaloog,from:{controller:1,location:L.HAND,sequence:0,position:5},to},M,L);
 k.message({type:M.SET,code:zaloog,...to},M,L);
 ok(k.known(0,{...to,code:zaloog})===zaloog,'4884be8a a card Set from a revealed hand stays known to the player');
 ok(k.known(1,{...to,code:zaloog})===zaloog,'4884be8a and to its owner');
 const hidden=new FieldKnowledge();
 hidden.message({type:M.MOVE,card:zaloog,from:{controller:1,location:L.HAND,sequence:0,position:10},to},M,L);
 ok(hidden.known(0,{...to,code:zaloog})===0,'4884be8a a card Set from a hidden hand stays unknown');
}

// ec729c9e (review Dec 22): Dark Spirit of the Silent negated Shining Angel's attack, then a second copy was activated on
// the same, already negated attack in a new chain (its script is a free-chain card that only checks for an attacker). The
// card answers "When an opponent's monster declares an attack", so it is activated only in the chain answering the
// declaration (EVENT_ATTACK_ANNOUNCE, like Negate Attack). Fails without the fix in card-scripts/official/c93599951.lua
// (the second copy is offered after the first chain resolved).
{
 const allCards=[...meta.cards,...(meta.tokenCards||[])],cid=n=>allCards.find(c=>c.name===n).id;
 const duel=await new MobileDuel(allCards).init(files);
 const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${cid(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
 let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';
 for(const p of [0,1])for(let i=0;i<10;i++)s+=add('Kuriboh',p,'DECK','FACEDOWN');
 s+=add('Dark Spirit of the Silent',0,'SZONE','FACEDOWN',1)+add('Dark Spirit of the Silent',0,'SZONE','FACEDOWN',2)+add('Gokibore',1,'MZONE','FACEUP_ATTACK',1)+add('Shining Angel',1,'MZONE','FACEUP_ATTACK',3)+'Debug.ReloadFieldEnd()\n';
 duel.start([],[],8000,8000,0,7,[],[],s,0);duel.core.startDuel(duel.h);duel.advance();
 const dsots=m=>(m.selects||[]).map((c,i)=>duel.name(c.code)==='Dark Spirit of the Silent'?i:-1).filter(i=>i>=0);
 let attacks=0,used=0,offeredAfter=false,negated=false,resolved=false;const hook=duel.onMessage;duel.onMessage=x=>{if(x.type===M.CHAIN_END&&negated)resolved=true;return hook?.call(duel,x)};
 for(let n=0;n<400&&duel.pending&&!duel.finished&&duel.turn<=2;n++){
  const m=duel.pending;
  if(m.player===0&&m.type===M.SELECT_IDLECMD){duel.respond({type:R.SELECT_IDLECMD,action:7});continue}
  if(m.player===1&&m.type===M.SELECT_BATTLECMD){const i=(m.attacks||[]).findIndex(c=>duel.name(c.code)===(attacks===0?'Gokibore':'Shining Angel'));
   if(i>=0){attacks++;duel.respond({type:0,action:1,index:i});continue}duel.respond({type:0,action:3,index:null});continue}
  if(m.player===1&&m.type===M.SELECT_CARD&&attacks>0){duel.respond({type:5,indicies:[0]});continue}
  if(m.player===0&&m.type===M.SELECT_CHAIN){const d=dsots(m);
   if(used===0&&attacks===2&&d.length){used++;duel.respond({type:8,index:d[0]});continue}
   if(used===1&&resolved&&d.length)offeredAfter=true;
   duel.respond({type:8,index:null});continue}
  if(m.player===0&&m.type===M.SELECT_CARD&&used===1){negated=true;duel.respond({type:5,indicies:[(m.selects||[]).findIndex(c=>duel.name(c.code)==='Gokibore')]});continue}
  duel.respond(duel.auto());
 }
 ok(used===1&&negated,'ec729c9e the first Dark Spirit of the Silent targets Shining Angel\'s attack');
 ok(resolved,'ec729c9e the chain resolved');
 ok(!offeredAfter,'ec729c9e no second Dark Spirit of the Silent for the negated attack');
 duel.destroy();
}

if(failed){console.log(failed+' failed');process.exit(1)}
console.log('all passed');
