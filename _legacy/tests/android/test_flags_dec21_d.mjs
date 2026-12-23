// Discord / itch reports after v0.2.65, reviewed on 2026-12-21 (review Dec 21, sub-review d).
//  24  De-Fusion could not Special Summon the materials of a Fusion Monster made with the relic Fusion Time: its summon
//      procedure sent the materials to the GY without recording them (c:SetMaterial), so De-Fusion found none.
//  25  A Golden Card Sleeve choice with no card left to choose (a Tag teammate's sleeve, the relics are shared) opened a
//      window with an empty grid that could not be closed. golden_cards.pending now counts only cards without a sleeve.
//  26  Delete progress came back on the next Link devices sync (it only merges). Deleting progress unlinks this device.
//  29  "Question": while its name is asked, the asked player cannot open the other player's Graveyard (questionHidesGrave).
//      PvP: a card shown to engine player 1 (the guest's Sangan/Witch search seen by the host... and the reverse) gets
//      its reveal cue; before, only cards shown to player 0 did.
//  36  Telemetry: a 9-digit card code (Mod Maker 201000001+, randomized 19xxxxxxx) resolving was read as 100 destroyed
//      or battle-destroyed opponent cards (coin tiers). Card codes now travel as 4400000000000 + group*10^10 + code.
//   runtime/ai/node.exe android/test_flags_dec21_d.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';
import {questionHidesGrave} from './web/duel-presentation.js';
import {TagDuel} from './web/tag-duel.js';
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

// Review Dec 21, item 24 (Discord, Sigma): Fusion Time, then De-Fusion. The materials (real names) come back.
{
 start(add('Flame Manipulator',0,'MZONE','FACEUP_ATTACK',0)+add('Masaki the Legendary Swordsman',0,'MZONE','FACEUP_ATTACK',1)+add('Flame Swordsman',0,'EXTRA','FACEDOWN')+add('De-Fusion',0,'HAND','FACEDOWN'),passive({artifacts:['fusion_time']}));
 idle();choose(/^Special summon · Flame Swordsman/);idle();
 ok(names(0,L.MZONE).join()==='Flame Swordsman','Fusion Time: Flame Swordsman from the materials on the field');
 choose(/^Activate · De-Fusion/);let asked=false;
 runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD,m=>{if(m.type===M.SELECT_YESNO){asked=true;return {type:duel.choices(m)[0].response.type,yes:true}}return passAll(m)});
 ok(asked,'De-Fusion asks to Special Summon the materials');
 ok(names(0,L.MZONE).sort().join()==='Flame Manipulator,Masaki the Legendary Swordsman','both materials are Special Summoned');
}

// Review Dec 21, item 25 (Discord, BlueWhiteBrosVT): no Golden Card Sleeve choice waits when every deck card has one.
{
 const out=JSON.parse(py(`import golden_cards
full=dict(artifacts=['golden_sleeve']*3,pool=[11,22,33],selected=[0,1],golden_cards=[11,22])
open_=dict(artifacts=['golden_sleeve']*3,pool=[11,22,33],selected=[0,1,2],golden_cards=[11,22])
two=dict(artifacts=['golden_sleeve']*2,pool=[11,22,33],selected=[0,1,2],golden_cards=[])
print(json.dumps([golden_cards.pending(full),golden_cards.pending(open_),golden_cards.pending(two)]))`));
 ok(out[0]===0,'every deck card already golden: nothing waits (it was 1, an empty window)');
 ok(out[1]===1&&out[2]===2,'a card without a sleeve still waits for each unchosen sleeve');
 const mobile=fs.readFileSync(root+'android/web/mobile.js','utf8');
 ok(mobile.includes('pending=Math.min(r.artifacts.filter(x=>x===\'golden_sleeve\').length-chosen.length,free.length)'),'mobile.js asks only while a card is free');
}

// Review Dec 21, item 26 (Discord, Maxx Saigen): Delete progress unlinks this device, in a scratch save folder.
{
 const dir=fs.mkdtempSync(root+'temp/reset-dec21-');
 try{
  const out=py(`import storage,pathlib
storage.ROOT=pathlib.Path(sys.argv[1])
storage.write(storage.ROOT/'device-sync.json',{'group':'G','token':'T'})
storage.reset_progress()
print(json.dumps(storage.read(storage.ROOT/'device-sync.json',None)))`,dir);
  ok(JSON.stringify(JSON.parse(out))==='{}','Delete progress leaves no device link, so the next sync cannot bring it back');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}

// Review Dec 21, item 29 (Discord, CITYDRIVER): Question hides the activating player's Graveyard while the name is asked.
{
 const fake=(type,player,code)=>({pending:{type,player},effect:{code},name:c=>c===38723936?'Question':'Other'});
 ok(questionHidesGrave(fake(M.ANNOUNCE_CARD,0,38723936),1),'naming for Question: the opponent\'s Graveyard is hidden');
 ok(!questionHidesGrave(fake(M.ANNOUNCE_CARD,0,38723936),0),'your own Graveyard stays open');
 ok(!questionHidesGrave(fake(M.ANNOUNCE_CARD,0,12345),1)&&!questionHidesGrave(fake(M.SELECT_CARD,0,38723936),1),'other cards and other prompts change nothing');
 ok(fs.readFileSync(root+'android/web/mobile.js','utf8').includes("if(kind==='grave'&&!tagUI?.watching&&questionHidesGrave(engine,player))return toast('This pile is hidden.');"),'showPile uses it');
}
// Item 29 (Discord, CITYDRIVER, Nori): engine player 0's Sangan search is shown to player 1 in PvP (a reveal cue for player 1).
for(const pvp of [false,true]){
 start(add('Sangan',0,'MZONE','FACEUP_ATTACK',2)+add('Kuriboh',0,'DECK','FACEDOWN')+add('Gemini Elf',1,'MZONE','FACEUP_ATTACK',2),'','Battle Ox');
 duel.pvp=pvp;idle();duel.respond({type:1,action:7,index:null});duel.visuals=[];
 // The opponent (auto) attacks Sangan; Sangan's search is confirmed to player 1.
 idle();
 const cue=(duel.visuals||[]).find(v=>v.kind==='reveal'&&v.audience===1);
 ok(names(0,L.GRAVE).includes('Sangan')&&names(0,L.HAND).includes('Kuriboh'),'Sangan searched Kuriboh');
 ok(pvp?cue&&TagDuel.prototype.cuesFor.call({pvp:true,team:false},1,duel.visuals).some(v=>v.kind==='reveal'&&v.cards.some(c=>duel.name(c.code)==='Kuriboh'))&&!TagDuel.prototype.cuesFor.call({pvp:true,team:false},0,duel.visuals).some(v=>v.kind==='reveal'):!cue,pvp?'PvP: the guest gets the revealed card':'solo: no cue for the CPU');
 duel.pvp=false;
}

// Review Dec 21, item 36 (Discord, Eriko, Mod Maker): a 9-digit card resolving gives no destroy events.
{
 const DE=191000013,card={id:DE,name:'Dark Energy',type:'Spell Card',desc:'',data:{code:DE,alias:0,setcodes:[],type:262146,level:0,attribute:0,race:'0',attack:0,defense:0,lscale:0,rscale:0,link_marker:0}};
 duel.scripts['randomizer.lua']=fs.readFileSync(root+'data/randomizer/randomizer.lua','utf8');
 duel.cards.set(DE,card);duel.data[DE]={...card.data,race:0n};
 duel.scripts[`c${DE}.lua`]=`if not Randomizer then Duel.LoadScript("randomizer.lua") end
local s,id=GetID()
s.rand={slot="s_equip",frame="",effects={{conds={},costs={},acts={{k="equip_cannot_attack"}},limits={},others={}}}}
function s.initial_effect(c) Randomizer.BuildReal(c,s,id) end`;
 start(`Debug.AddCard(${DE},0,0,LOCATION_HAND,0,POS_FACEDOWN)\n`+add('Battle Ox',1,'MZONE','FACEUP_ATTACK',2),passive({},true));
 idle();duel.events=[];choose(/^Activate · Dark Energy/);idle();
 const kinds=(duel.events||[]).map(e=>e.kind);
 ok(kinds.includes('resolution')&&duel.events.some(e=>e.kind==='resolution'&&e.card===DE),'the resolution names the 9-digit card');
 ok(!kinds.some(k=>['destroy','battle_destroy','banish','tribute_summons'].includes(k)),`no destroy events from the code (got ${[...new Set(kinds)]})`);
}

console.log(`PASS flags Dec 21 (d): ${checks} checks`);
