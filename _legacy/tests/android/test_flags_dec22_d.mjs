// Discord / itch reports after the Dec 21 review, reviewed on 2026-12-22 (review Dec 22, sub-review d).
//   runtime/ai/node.exe android/test_flags_dec22_d.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';
import {chainWindowAllowed} from './web/duel-presentation.js';
import {OcgHintTiming as Timing} from './web/vendor/package/dist/index.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=(code,...args)=>execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.')\n${code}`,...args],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
const passive=(run,telemetry=false)=>py(`import passives;print(passives.script(json.loads(sys.argv[1]),telemetry=${telemetry?'True':'False'}))`,JSON.stringify({curses:[],artifacts:[],round:1,character:0,lp:8000,challenge_level:0,...run}));
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{if(typeof n==='number')return n;const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const duel=await new MobileDuel(allCards).init([data,scripts]);
const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const field=(body,deck='Kuriboh')=>{let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';for(const p of [0,1])for(let i=0;i<10;i++)s+=add(deck,p,'DECK','FACEDOWN');return s+body+'Debug.ReloadFieldEnd()\n'};
const start=(body,lua='',deck)=>{duel.start([],[],8000,8000,0,7,[],[],field(body,deck)+lua,0);duel.core.startDuel(duel.h);duel.advance()};
const runTo=(until,answer,limit=300)=>{for(let i=0;i<limit&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(until(m))return m;duel.respond(answer(m))}return null};
const passAll=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:m.player===0&&m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.player===0&&m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:duel.auto(m);
const names=(p,loc)=>duel.query(p,loc).filter(Boolean).map(c=>duel.name(c.code));
const idle=()=>runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,passAll);
const choose=re=>{const ch=duel.choices(duel.pending),k=ch.findIndex(c=>re.test(c.label));assert(k>=0,`no choice ${re} in ${ch.map(c=>c.label)}`);duel.respond(ch[k].response)};
const log=[];

// Review Dec 22, item 14 (itch MIC132): Dark Ruler's Court + a Monarch Tribute Summon. The Tributed Fiend's relic summon
// waited for no chain only, so it ran inside the Tribute Summon and took the freed zone: Zaborg stayed in the hand. Now it
// waits for the Summon to be performed (relics_dec9.after_chain).
const court=(mine)=>{
 let b='';for(let i=0;i<mine;i++)b+=add('Kuriboh',0,'MZONE','FACEUP_ATTACK',i);
 start(b+add('Zaborg the Thunder Monarch',0,'HAND','FACEDOWN')+add('Feral Imp',1,'MZONE','FACEUP_ATTACK',0),passive({artifacts:['dark_rulers_court']}));
 idle();choose(/Zaborg/);
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>m.player===0&&[M.SELECT_TRIBUTE,M.SELECT_PLACE,M.SELECT_EFFECTYN,M.SELECT_YESNO,M.SELECT_CARD,M.SELECT_POSITION].includes(m.type)?duel.auto(m):passAll(m));
 return names(0,L.MZONE);
};
{
 const full=court(5);
 ok(full.includes('Zaborg the Thunder Monarch'),'full field: the Tribute Summon keeps its zone (Zaborg was left in the hand)');
 ok(full.filter(n=>n==='Kuriboh').length===4&&names(1,L.MZONE).length===0,'Zaborg destroys Feral Imp; no room left for the relic summon');
 const open=court(2);
 ok(open.includes('Zaborg the Thunder Monarch')&&open.filter(n=>n==='Kuriboh').length===2,'open zones: Zaborg, then the Court still Special Summons a Fiend from the Deck');
}

// Review Dec 22, item 23 (Discord, Matticus Finch 3rd, Mod Maker): a mod duelist whose starting packs cannot make a legal
// draft is told what is missing (Main Deck cards, Level 4 or lower Normal Summonable monsters); built-in duelists keep the
// translated sentence. Every card is counted as an Extra Deck card here, so no Main Deck card is found.
{
 const out=py(`import random,tempfile,shutil,pathlib
import campaign as g,storage,character_variants
base=pathlib.Path(tempfile.mkdtemp(prefix='dec22-d-',dir='temp'));storage.ROOT=base;g.SAVE=base/'run.json'
orig,real=character_variants.loadout,g.is_extra
out=[]
for mod in (True,False):
 character_variants.loadout=lambda chars,i,v,p,mod=mod:dict(orig(chars,i,0,p),**({'mod_key':'test'} if mod else {}))
 g.is_extra=lambda cid:True
 try:g.new_run(0,random.Random(1));out.append('no error')
 except ValueError as e:out.append(str(e))
 g.is_extra=real
shutil.rmtree(base,ignore_errors=True)
print(json.dumps(out))`);
 const [mod,plain]=JSON.parse(out.trim().split('\n').pop());
 ok(/at least 20 Main Deck cards \(3 copies of a card at most; the last try had 0\)/.test(mod)&&/9 Level 4 or lower monsters/.test(mod),'a mod duelist hears what is missing: '+mod);
 ok(plain==='This pack could not provide a legal draft. Please try another duelist.','built-in duelists keep the translated sentence');
}

// Review Dec 22, item 19 (Discord, TricMagic): Rush Recklessly on Chain sometimes. After the attacked face-down monster is
// flipped (the Damage Step window), it is now offered; before, only the attack declaration asked.
{
 const card=code=>allCards.find(c=>c.id===Number(code));
 start(add('Gemini Elf',0,'MZONE','FACEUP_ATTACK',2)+add('Rush Recklessly',0,'HAND','FACEDOWN')+add('Giant Soldier of Stone',1,'MZONE','FACEDOWN_DEFENSE',2));
 idle();choose(/End turn/);idle();choose(/Battle/i);
 let attacked=false;const asked=[];
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>{
  if(m.type===M.SELECT_CHAIN&&m.player===0&&m.selects.some(c=>duel.name(c.code)==='Rush Recklessly')){const t=Number(m.hint_timing)|Number(m.hint_timing_other);if(t&(Timing.ATTACK|Timing.DAMAGE_STEP))asked.push([t&Timing.DAMAGE_STEP?'damage':'attack',chainWindowAllowed(m,'sometimes',duel.activeChain,{turnPlayer:duel.player,phase:duel.phase,attackers:0,card,script:code=>duel.scripts?.[`c${code}.lua`]})])}
  if(m.type===M.SELECT_BATTLECMD&&m.player===0&&!attacked){const a=duel.choices(m).find(x=>/^Attack/.test(x.label));if(a){attacked=true;return a.response}}
  if(m.type===M.SELECT_CARD&&m.player===0)return duel.auto(m);
  return passAll(m)});
 ok(asked.some(([w,y])=>w==='attack'&&y),'the attack declaration still asks');
 ok(asked.some(([w,y])=>w==='damage'&&y),'the Damage Step after the flip asks too: '+JSON.stringify(asked));
}

console.log(`test_flags_dec22_d: ${checks} checks passed`);
