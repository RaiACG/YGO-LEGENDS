// Behaviour flags after 0.2.64, sub-agent c (flag Dec 20).
// 15a4c523 Grave Protector: battle-destroyed monsters stayed on top of the Deck. The core only puts a LOCATION_DECKSHF card on
//          top and shuffles later; any continuous effect answering the same event (relics, the game's telemetry) loses that
//          shuffle. card-scripts/official/c11448373.lua shuffles the Deck itself.
// 428d4d48 Grimoire of Greed discarded Dandylion and no Fluff Tokens came: triggers of cards it discards were lost at the start
//          of the Draw Phase. It now resolves in the Draw Phase (EVENT_PHASE), relic_fusions.py.
// 1c4dd77f Tour of Doom (Set) never asked in the opponent's Standby Phase on Chain sometimes. duel-presentation.js asks for a
//          Set Continuous Trap in the phase its text names ("During your opponent's Standby Phase").
// 7b3673cb Fusion Gate + a GY/Deck/field Fusion relic: once the summon started, the material choice had no way back. The relic
//          procedures now pass FUSPROC_CANCELABLE: Cancel shows while nothing is selected.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';
import {chainWindowAllowed} from './web/duel-presentation.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=(code,...args)=>execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.')\n${code}`,...args],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
const passive=run=>py('import passives;print(passives.script(json.loads(sys.argv[1]),telemetry=False))',JSON.stringify({curses:[],artifacts:[],round:1,character:0,lp:8000,challenge_level:0,...run}));
const allCards=[...meta.cards,...(meta.tokenCards||[])],card=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c},id=n=>typeof n==='number'?n:card(n).id;
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const duel=await new MobileDuel(allCards).init([data,scripts]);
const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const field=(body,decks=['Kuriboh','Kuriboh'])=>{let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';for(const p of [0,1])for(let i=0;i<10;i++){const d=decks[p];s+=add(Array.isArray(d)?d[i%d.length]:d,p,'DECK','FACEDOWN')}return s+body+'Debug.ReloadFieldEnd()\n'};
const start=(body,lua='',decks)=>{duel.start([],[],8000,8000,0,7,[],[],field(body,decks)+lua,0);duel.core.startDuel(duel.h);duel.advance()};
const runTo=(until,answer,limit=300)=>{for(let i=0;i<limit&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(until(m))return m;duel.respond(answer(m))}return null};
const names=(p,loc)=>duel.query(p,loc).filter(Boolean).map(c=>duel.name(c.code));
const choose=re=>{const ch=duel.choices(duel.pending),k=ch.findIndex(c=>re.test(c.label));assert(k>=0,`no choice ${re} in ${ch.map(c=>c.label)}`);duel.respond(ch[k].response)};

// 15a4c523: Grave Protector shuffles the Deck the monster returns to, even with a continuous effect on the same event (any
// relic does that; a no-op one is enough).
{
 const noop='\ndo local d=Effect.GlobalEffect() d:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) d:SetCode(EVENT_TO_DECK) d:SetOperation(function() end) Duel.RegisterEffect(d,0) end\n';
 const deck=['Kuriboh','Battle Ox','Dark Magician','Celtic Guardian','Mystical Elf','Feral Imp','Giant Soldier of Stone','Summoned Skull','Gaia The Fierce Knight','Curse of Dragon'];
 start(add('Grave Protector',0,'MZONE','FACEUP_DEFENSE',0)+add('Hysteric Fairy',0,'MZONE','FACEUP_ATTACK',1)+add('Anthrosaurus',1,'MZONE','FACEUP_ATTACK',2),noop,[deck,deck]);
 const seen=[];duel.onMessage=m=>{if(m.type===M.SHUFFLE_DECK)seen.push('shuffle'+m.player);if(m.type===M.MOVE&&m.to?.location===L.DECK)seen.push('todeck'+m.to.controller)};
 let attacked=false;
 runTo(()=>attacked&&duel.phase===0x200||duel.turn>3,m=>{
  if(m.type===M.SELECT_IDLECMD&&m.player===0)return duel.turn<3?{type:1,action:7,index:null}:duel.phase<8?{type:1,action:6,index:null}:{type:1,action:7,index:null};
  if(m.type===M.SELECT_BATTLECMD&&m.player===0){if(!attacked&&m.attacks?.length){attacked=true;return {type:0,action:1,index:m.attacks.findIndex(c=>duel.name(c.code)==='Hysteric Fairy')}}return {type:0,action:3,index:null}}
  if(m.type===M.SELECT_CHAIN)return {type:8,index:null};
  return duel.auto(m)});
 duel.onMessage=null;
 ok(names(1,L.DECK).includes('Anthrosaurus')&&!names(1,L.MZONE).length,'Anthrosaurus was destroyed by battle and returned to the Deck');
 const k=seen.indexOf('todeck1');
 ok(k>=0&&seen.slice(k).includes('shuffle1'),`the opponent's Deck is shuffled after the return: ${seen.join(' ')}`);
}

// 428d4d48: Grimoire of Greed discarding Dandylion: its Fluff Tokens come.
{
 start('',passive({artifacts:['grimoire_of_greed']}),['Dandylion','Kuriboh']);
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:duel.auto(m));
 ok(names(0,L.GRAVE).includes('Dandylion'),'Grimoire of Greed discarded Dandylion');
 ok(names(0,L.MZONE).filter(n=>n==='Fluff Token').length>=2,`Dandylion's Fluff Tokens are on the field: ${names(0,L.MZONE)}`);
}

// 1c4dd77f: a Set Tour of Doom asks in the opponent's Standby Phase on Chain sometimes, not in your own or in Main Phases.
{
 const tod=card('Tour of Doom'),cardOf=code=>allCards.find(c=>c.id===code);
 const prompt={type:M.SELECT_CHAIN,player:0,hint_timing:0,hint_timing_other:2,selects:[{code:tod.id,location:8,position:10,description:'0'}]};
 ok(chainWindowAllowed(prompt,'sometimes',[],{turnPlayer:1,phase:2,card:cardOf})===true,"Tour of Doom asks in the opponent's Standby Phase");
 ok(chainWindowAllowed({...prompt,hint_timing_other:0},'sometimes',[],{turnPlayer:1,phase:1,card:cardOf})===false,"no question in the opponent's Draw Phase");
 ok(chainWindowAllowed(prompt,'sometimes',[],{turnPlayer:0,phase:2,card:cardOf})===false,'no question in your own Standby Phase');
 ok(chainWindowAllowed({...prompt,hint_timing_other:0},'sometimes',[],{turnPlayer:1,phase:4,card:cardOf})===false,"no question in a quiet Main Phase");
}

// 7b3673cb: Fusion Gate + Oblivion Fusion Destruction (materials banished from the GY): the material choice can be cancelled.
{
 // Kuriboh on the field: Fusion Gate's own Standby Phase summon needs an empty field.
 start(add('Kuriboh',0,'MZONE','FACEUP_ATTACK',0)+add('Blue-Eyes Ultimate Dragon',0,'EXTRA','FACEDOWN')+add('Dark Magician',0,'GRAVE','FACEUP')+add('Skilled Dark Magician',0,'GRAVE','FACEUP')+add('Magician of Black Chaos',0,'GRAVE','FACEUP'),
  passive({artifacts:['fusion_gate','oblivion_fusion_destruction']}),['Pot of Greed','Kuriboh']);
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:duel.auto(m));
 choose(/^Special summon · Blue-Eyes Ultimate Dragon$/);
 runTo(m=>m.type===M.SELECT_UNSELECT_CARD,m=>duel.auto(m),5);
 ok(duel.pending?.type===M.SELECT_UNSELECT_CARD&&duel.pending.can_cancel,'the material choice offers Cancel while nothing is selected');
 choose(/^Cancel$/);
 const m=runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>duel.auto(m),5);
 ok(m&&names(0,L.EXTRA).includes('Blue-Eyes Ultimate Dragon')&&names(0,L.GRAVE).length===3,'cancelled: back to the Main Phase, nothing summoned or banished');
 choose(/^Special summon · Blue-Eyes Ultimate Dragon$/);
 for(const n of ['Dark Magician','Skilled Dark Magician','Magician of Black Chaos'])choose(new RegExp(`^Select · ${n}$`));
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>m.type===M.SELECT_CHAIN?{type:8,index:null}:duel.auto(m));
 ok(names(0,L.MZONE).includes('Blue-Eyes Ultimate Dragon'),'choosing 3 materials still summons it');
}
console.log(`test_flags_dec20_c: ${checks} checks passed`);
