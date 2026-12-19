// Discord "Said I'd fix" list of Dec 19 (export 20261219T172424-22408), relic group. Each block names its item number.
// #2  Chaos Orb, Four Elements and Cyclone Crown (the Orb fused relics) give DEF as well as ATK.
// #8  Spell Ambush / Spell Sanctuary: a Set Cold Wave is offered at the start of the opponent's Main Phase 1.
// #18 Overwhelming Power in a Tag Duel: once per team, for the first member whose first Standby Phase can use it.
// #28 Overwhelming Power never negates Mystic Tomato (no target); what shows on its battle destruction is the damage effect.
// #39 Inherited Blade / Legacy of the Sword never re-equip 7 Completed (its ATK or DEF is chosen when it is activated).
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';
import {deckStats} from './web/feedback-ui.js';
import {activationBlock,ACTIVATION_REASONS} from './web/activation-reasons.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=(code,...args)=>execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.')\n${code}`,...args],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
const passive=artifacts=>py('import passives;print(passives.script(json.loads(sys.argv[1]),telemetry=False))',JSON.stringify({curses:[],artifacts,round:1,character:0,lp:8000,challenge_level:0}));
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{if(typeof n==='number')return n;const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const duel=await new MobileDuel(allCards).init([data,scripts]);
const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const field=(body,deck='Kuriboh')=>{let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';for(const p of [0,1])for(let i=0;i<10;i++)s+=add(deck,p,'DECK','FACEDOWN');return s+body+'Debug.ReloadFieldEnd()\n'};
const start=(body,lua='')=>{duel.start([],[],8000,8000,0,7,[],[],field(body)+lua,0);duel.core.startDuel(duel.h);duel.advance()};
const runTo=(until,answer,limit=600)=>{for(let i=0;i<limit&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(until(m))return m;duel.respond(answer(m)??passAll(m))}return null};
const passAll=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:m.player===0&&m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.player===0&&m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:duel.auto(m);
const names=(p,loc)=>duel.query(p,loc).filter(Boolean).map(c=>duel.name(c.code));
const pick=(m,re)=>{const ch=duel.choices(m),k=ch.findIndex(c=>re.test(c.label));return k>=0?ch[k].response:null};
const none=()=>null;

// #2: the deck editor and the Duel both give the DEF.
{
 const card=n=>meta.cards.find(c=>c.name===n),stats=(n,relic)=>deckStats(card(n),{challenge_level:0,artifacts:[relic],card_mods:{}},0,meta.artifactInfo);
 ok(stats('Dark Magician','chaos_orb')[1]===card('Dark Magician').defense+400,'#2 deck editor: Chaos Orb +400 DEF');
 ok(stats('Harpie Lady','cyclone_crown')[1]===card('Harpie Lady').defense+400,'#2 deck editor: Cyclone Crown +400 DEF');
 for(const [relic,n,def] of [['chaos_orb','Mystical Elf',400],['cyclone_crown','Harpie Lady',400],['four_elements','Mystical Elf',200]]){
  start(add(n,0,'MZONE','FACEUP_ATTACK',2),passive([relic]));runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,none);
  const c=duel.query(0,L.MZONE).filter(Boolean)[0];
  ok(c&&c.defense===card(n).defense+def&&c.attack===card(n).atk+def,`#2 ${relic}: ${n} gains ${def} ATK/DEF (${c?.attack}/${c?.defense})`);
 }
}

// #8: Cold Wave Set the turn before; the opponent's turn 2 starts Main Phase 1 and the relic offers it.
for(const [relics,offered] of [[['spell_ambush'],true],[['cursed_spell_sanctuary'],true],[[],false]]){
 let asked=0;
 start(add('Cold Wave',0,'SZONE','FACEDOWN',1)+add('Pot of Greed',1,'HAND','FACEDOWN'),relics.length?passive(relics):'');
 runTo(m=>duel.turn>=3,m=>{
  if(m.player===0&&m.type===M.SELECT_EFFECTYN&&duel.turn===2){asked++;return pick(m,/^Yes/)}
  return null});
 ok((asked>0)===offered,`#8 ${relics.join()||'no relic'}: Cold Wave ${offered?'offered':'not offered'} at the start of their Main Phase 1 (${asked})`);
 if(offered)ok(!names(0,L.SZONE).includes('Cold Wave')&&names(1,L.HAND).includes('Pot of Greed')&&!names(1,L.GRAVE).includes('Pot of Greed'),`#8 ${relics}: Cold Wave resolved and the opponent could not play Pot of Greed (${names(0,L.SZONE)} / ${names(1,L.GRAVE)})`);
 assert.deepEqual(duel.errors||[],[],'#8 no script errors');
}

// #18: the Tag fix is in the script; outside Tag the first Standby Phase still decides.
{
 const lua=passive(['overwhelming_power']);
 ok(/seen<Duel\.GetPlayersCount\(0\)/.test(lua)&&/seen=seen\+1/.test(lua),'#18 Overwhelming Power counts each Tag member\'s first Standby Phase (TEAM_ONCE)');
 start(add('Kuriboh',0,'HAND','FACEDOWN')+add('Blue-Eyes White Dragon',0,'DECK','FACEDOWN'),lua);
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>m.player===0&&m.type===M.SELECT_CARD?{type:5,indicies:[0]}:null);
 ok(names(0,L.MZONE).includes('Blue-Eyes White Dragon'),'#18 solo: the Level 8 is Special Summoned in the first Standby Phase');
}

// #28: Blue-Eyes destroys Mystic Tomato by battle under Overwhelming Power: the damage effect resolves, Tomato's summon too.
{
 start(add('Blue-Eyes White Dragon',0,'MZONE','FACEUP_ATTACK',2)+add('Mystic Tomato',1,'MZONE','FACEUP_ATTACK',2),passive(['overwhelming_power']));
 runTo(m=>duel.turn>=3&&m.player===0&&m.type===M.SELECT_IDLECMD,none);
 duel.respond({type:1,action:6,index:null});
 const bp=runTo(m=>m.player===0&&m.type===M.SELECT_BATTLECMD,none);
 ok(bp?.attacks?.length,'#28 Blue-Eyes can attack');
 const lp=duel.lp[1];duel.respond({type:0,action:1,index:0});
 runTo(m=>m.player===0&&m.type===M.SELECT_BATTLECMD||duel.turn>3,m=>m.player===1&&m.type===M.SELECT_EFFECTYN?pick(m,/^Yes/):null);
 ok(names(1,L.GRAVE).includes('Mystic Tomato')&&names(1,L.MZONE).includes('Kuriboh'),`#28 Mystic Tomato's summon is not negated (${names(1,L.MZONE)})`);
 ok(lp-duel.lp[1]>=1400,`#28 the battle-destruction damage (Tomato's 1400 ATK) is what the relic did (${lp-duel.lp[1]})`);
}

// #39: the destroyed monster's 7 Completed is never offered again; an Axe of Despair is.
for(const [equip,offered] of [['7 Completed',false],['Axe of Despair',true]]){
 let asked=0;
 const body=`local a=Debug.AddCard(${id('Mechanicalchaser')},0,0,LOCATION_MZONE,0,POS_FACEUP_ATTACK)
Debug.AddCard(${id('Cannon Soldier')},0,0,LOCATION_MZONE,1,POS_FACEUP_ATTACK)
local q=Debug.AddCard(${id(equip)},0,0,LOCATION_SZONE,0,POS_FACEUP) Debug.PreEquip(q,a)
`;
 const kill=`do local k=Effect.GlobalEffect() k:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) k:SetCode(EVENT_PHASE_START|PHASE_STANDBY) k:SetCountLimit(1)
k:SetOperation(function() local a=Duel.GetFieldCard(0,LOCATION_MZONE,0) if a then Duel.Destroy(a,REASON_EFFECT) end end) Duel.RegisterEffect(k,0) end\n`;
 start(body,passive(['inherited_blade'])+'\n'+kill);
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>m.player===0&&m.type===M.SELECT_CARD?(asked++,{type:5,indicies:[0]}):null);
 ok((asked>0)===offered,`#39 ${equip}: ${offered?'offered':'not offered'} to re-equip (${asked})`);
}

// #8: the greyed Activate no longer says "only in your Main Phase" for a Set Spell under Spell Ambush in their turn.
{
 const info=relics=>({type:2,desc:'This card can only be activated at the start of Main Phase 1.',loc:L.SZONE,seq:1,faceDown:true,status:0x10,pending:{player:1,type:M.SELECT_IDLECMD},turnPlayer:1,phase:4,modifiers:{activeRelics:[relics]},M,L});
 ok(activationBlock(info(['spell_ambush']))===ACTIVATION_REASONS.wait,'#8 Spell Ambush: their turn, Set this turn: wait for your move');
 ok(activationBlock(info([]))===ACTIVATION_REASONS.spellOpponentTurn,'#8 without it: the opponent-turn reason stays');
}
console.log(`promises dec19 relics: ${checks} checks passed`);
