// Discord Dec 19 promises, group "duel" (export 20261219T172424-22408, 3-said-ill-fix.md).
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';
import {MobileDuel,M,L,R} from './web/duel.js';
import {automaticChainResponse} from './web/duel-presentation.js';
import {procedureChoices,relicFit} from './web/effect-chooser.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{if(typeof n==='number')return n;const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=(code,...args)=>execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.')\n${code}`,...args],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const duel=await new MobileDuel(allCards).init([data,scripts]);
const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const field=(body,deck='Kuriboh')=>{let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,1)\nDebug.SetPlayerInfo(1,8000,0,1)\n';for(const p of [0,1])for(let i=0;i<10;i++)s+=add(deck,p,'DECK','FACEDOWN');return s+body+'Debug.ReloadFieldEnd()\n'};
const start=(body,lua='')=>{duel.start([],[],8000,8000,0,7,[],[],field(body)+lua,0);duel.core.startDuel(duel.h);duel.advance()};
const runTo=(until,answer,limit=300)=>{for(let i=0;i<limit&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(until(m))return m;duel.respond(answer(m))}return null};
const passAll=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:m.player===0&&m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.player===0&&m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:duel.auto(m);
const idle=()=>runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,passAll);
const choose=re=>{const ch=duel.choices(duel.pending),k=ch.findIndex(c=>re.test(c.label));assert(k>=0,`no choice ${re} in ${ch.map(c=>c.label)}`);duel.respond(ch[k].response)};

// #7 (TricMagic, Dec 17): with Ceremonial Bell up the log said nothing about the opponent's draw; a searched card that is
// revealed never showed in the log either.
start(add('Ceremonial Bell',0,'MZONE','FACEUP_DEFENSE'),`Debug.AddCard(${id('De-Spell')},1,1,LOCATION_DECK,0,POS_FACEDOWN)\n`.replace(/^/,''));
{
 // Player 0 passes; the CPU draws De-Spell (the Deck top) with its hand revealed.
 duel.respond({type:1,action:7,index:null});
 idle();
 ok(duel.logs.some(l=>/^Opponent · Drew .*\(revealed\)$/.test(l)),'#7: the opponent draws in the open with Ceremonial Bell: '+duel.logs.slice(0,12).join(' | '));
}
start(add('Reinforcement of the Army',0,'HAND','FACEDOWN')+add('Marauding Captain',0,'DECK','FACEDOWN',0)+add('Marauding Captain',0,'DECK','FACEDOWN',0));
idle();choose(/^Activate · Reinforcement of the Army/);
runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,passAll);
ok(duel.logs.some(l=>l==='You · Revealed Marauding Captain'),'#7: a searched card that is revealed shows in the log: '+duel.logs.slice(0,8).join(' | '));
ok(!duel.logs.some(l=>/^You · Added/.test(l)),'#7: a hidden hand logs no add');
start(add('Ceremonial Bell',0,'MZONE','FACEUP_DEFENSE')+add('Reinforcement of the Army',0,'HAND','FACEDOWN')+add('Marauding Captain',0,'DECK','FACEDOWN',0)+add('Marauding Captain',0,'DECK','FACEDOWN',0));
idle();choose(/^Activate · Reinforcement of the Army/);
runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,passAll);
ok(duel.logs.some(l=>l==='You · Added Marauding Captain to the hand (revealed)'),'#7: an add to a revealed hand shows: '+duel.logs.slice(0,8).join(' | '));
ok(!duel.logs.some(l=>l==='You · Revealed Marauding Captain'),'#7: the same card is not logged twice');

// #10 (TricMagic, Dec 18): Pharaoh's Treasure is shuffled into the Deck face-up; the Deck pile showed it as the top card
// although it was not, and kept showing it through draws. The pile shows it only while it really is the top card.
start(add("Pharaoh's Treasure",0,'SZONE','FACEDOWN'));
choose(/^Activate · Pharaoh/);idle();
{
 const real=()=>{const d=duel.query(0,L.DECK).filter(Boolean),top=d.at(-1);return top&&(top.position&5)?top.code:null};
 let sawTop=false;
 for(let turn=0;turn<12&&duel.query(0,L.DECK).filter(Boolean).length;turn++){
  const shown=duel.snapshot().players[0].deckTop??null;
  ok(shown===real(),`#10: turn ${duel.turn}: the Deck pile shows ${shown}, the real face-up top is ${real()}`);
  if(shown)sawTop=true;
  duel.respond({type:1,action:7,index:null});idle();
 }
 ok(sawTop||!duel.query(0,L.DECK).filter(Boolean).length,'#10: the Treasure shows once it is the top card');
}

// #20 (real birb, Dec 16): Infernalqueen Archfiend asked "Gain ATK" or "Effect 2" (the 500 LP payment) every Standby Phase.
// The trigger goes first on its own, then the payment, with nothing to answer but the ATK target.
start(add('Infernalqueen Archfiend',0,'MZONE','FACEUP_ATTACK')+add('Ryu-Kishin Powered',0,'MZONE','FACEUP_ATTACK',1));
{
 const m=duel.pending;
 ok(m?.type===M.SELECT_CHAIN&&m.forced&&m.selects.length===2,'#20: the Standby Phase window holds both Infernalqueen effects');
 const auto=automaticChainResponse(m,false,M,R);
 ok(auto&&String(m.selects[auto.index].description)!=='0','#20: the Gain ATK trigger is picked without asking');
 duel.respond(auto);
 let asked=0;
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>{if(m.type===M.SELECT_CHAIN&&m.forced&&m.player===0){const a=automaticChainResponse(m,false,M,R);if(!a)asked++;return a||{type:8,index:0}}return passAll(m)});
 ok(!asked,'#20: no other order question');
 ok(duel.lp[0]===7500,'#20: the 500 LP payment still happens: LP '+duel.lp[0]);
 ok(duel.query(0,L.MZONE).filter(Boolean).some(c=>c.attack>=(duel.cards.get(c.code)?.atk??0)+1000),'#20: an Archfiend gained 1000 ATK');
}

// #19 (Dutch, Dec 16): an Exodia win in an online Draft duel gave the loser no notice. Draft and Ultimate Collector duels play
// the same card-win result window as Tag Duels.
{
 const src=fs.readFileSync(root+'android/web/mobile.js','utf8'),at=src.indexOf('new (draftMode?DraftUI:CollectorUI)'),block=src.slice(at,src.indexOf('onExit:',at));
 ok(at>0&&/isCardWin\(s\.finished\)[^;]*tagFinalePlayed/.test(block)&&block.includes('playCardWin(s.finished)'),'#19: Draft/Collector duels play the card-win window');
}

// #29 (GreenZanbato, Dec 17): XYZ-Dragon Cannon from the Extra Deck with Oblivion Fusion Destruction and Machine Duplication:
// the middle way read "From Machine Duplication" (a Clone Token relic) and the last one showed the Deck sentence although
// it banishes from the GY. Each Oblivion way now names Oblivion, with its own sentence in order.
{
 const cannon=allCards.find(c=>c.name==='XYZ-Dragon Cannon'),art=k=>{const a=meta.artifacts[k];return {key:k,name:a[0],text:a[2]}};
 const ctx={code:cannon.id,relics:[art('machine_duplication'),art('oblivion_fusion_destruction')],name:c=>allCards.find(x=>x.id===c)?.name||'',text:c=>allCards.find(x=>x.id===c)?.desc||'',
  isSystem:()=>false,hasCard:c=>allCards.some(x=>x.id===c),script:()=>'',facts:()=>({race:cannon.race,attribute:cannon.attribute,level:cannon.level,type:cannon.type||'Fusion Monster'}),localText:()=>null,localRelic:()=>null};
 const ways=procedureChoices([0,0,0],ctx);
 ok(ways[0].own,'#29: the first way is its own condition');
 ok(ways[1].source==='Oblivion Fusion Destruction'&&/from your Deck/.test(ways[1].text),'#29: the second way is Oblivion from the Deck: '+JSON.stringify(ways[1]));
 ok(ways[2].source==='Oblivion Fusion Destruction'&&/from your GY/.test(ways[2].text),'#29: the third way is Oblivion from the GY: '+JSON.stringify(ways[2]));
 ok(relicFit(art('machine_duplication').text,cannon.name,{race:'Machine'})===0,'#29: a Token-only relic never fits a monster');
 // Official rulings: a "must first be Special Summoned by banishing" monster cannot be Fusion Summoned, so Oblivion's ways
 // leave XYZ-Dragon Cannon to its own condition; a normal Fusion Monster still comes out by them.
 const relic=py('import passives;print(passives.script(json.loads(sys.argv[1]),telemetry=False))',JSON.stringify({curses:[],artifacts:['oblivion_fusion_destruction'],round:1,character:0,lp:8000,challenge_level:0}));
 start(['X-Head Cannon','Y-Dragon Head','Z-Metal Tank','Flame Manipulator','Masaki the Legendary Swordsman','Flame Manipulator','Masaki the Legendary Swordsman','X-Head Cannon'].map(n=>add(n,0,'DECK','FACEDOWN')).join('')+add('XYZ-Dragon Cannon',0,'EXTRA','FACEDOWN')+add('Flame Swordsman',0,'EXTRA','FACEDOWN'),relic);
 idle();
 const labels=duel.choices(duel.pending).map(c=>c.label);
 ok(labels.some(l=>/Flame Swordsman/.test(l))&&!labels.some(l=>/XYZ-Dragon Cannon/.test(l)),'#29: Oblivion summons Flame Swordsman, not XYZ-Dragon Cannon: '+labels.join(' | '));
}

// #23 (ripidion, Dec 17): King of the Swamp could not add a randomized card named "Polymerization" (EDOPro scripts check
// passcodes). A randomized card with a real card's name carries that card's code too; a bootleg-named one does not.
{
 const made=JSON.parse(py(`sys.path.insert(0,'tools')
import randomizer as R
from test_randomizer_flags_dec17 import base
out=[]
for i,(name,frm) in enumerate((('Polymerization',24094653),('Hungered Hamburgr',24094653))):
 a=json.loads(json.dumps(base('spell','s_normal',40+i)));a['id']=R.FIRST_ID+997300+i;a['name']=name;a['name_from']=frm
 a['desc']=R._deal_text(a) if a.get('effects') is not None else a.get('desc','');a['strings']=R._strings(a)
 out.append(R.as_game_card(a))
print(json.dumps(out))`));
 ok(made[0].script.includes('SetCode(EFFECT_ADD_CODE)')&&made[0].script.includes('SetValue(24094653)')&&!made[1].script.includes('EFFECT_ADD_CODE'),'#23: only the card that really has the name carries its code');
 for(const {card,script} of made){duel.cards.set(card.id,card);duel.data[card.id]={...card.data,race:BigInt(card.data.race)};duel.scripts[`c${card.id}.lua`]=script;}
 for(const [k,x] of made.entries()){
  start(add('King of the Swamp',0,'HAND','FACEDOWN')+add(x.card.id,0,'DECK','FACEDOWN')+add(x.card.id,0,'DECK','FACEDOWN'));
  idle();
  const can=duel.choices(duel.pending).some(c=>/^Activate · King of the Swamp/.test(c.label));
  if(k===0){ok(can,'#23: King of the Swamp can search the randomized "Polymerization"');choose(/^Activate · King of the Swamp/);idle();ok(duel.query(0,L.HAND).filter(Boolean).some(c=>c.code===x.card.id),'#23: it is added to the hand');}
  else ok(!can,'#23: a renamed card is not "Polymerization"');
 }
}

console.log(`promises dec19 duel: ${checks} checks passed`);
