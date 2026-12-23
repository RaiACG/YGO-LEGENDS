// Behaviour flags after v0.2.64 reviewed on 2026-12-20 (sub-review d).
//  6bd84fa5  Silent Swordsman LV5 never became LV7: its Standby Phase trigger was listed beside Set cards, and Chain
//            sometimes passed it (its "During your next Standby Phase after ..." matched no text rule). duel-presentation.js
//            now asks for any listed card whose script has an optional trigger for the current phase.
//  7c009a1d  A randomized "Dark Energy" (equip_destroy_after_turns) destroyed the equipped monster but stayed in the GY: the
//            equip card is sent there in the same destruction (lost target). It now returns from the GY, like Ekibyo Drakmord.
//   runtime/ai/node.exe android/test_flags_dec20_d.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';
import {chainWindowAllowed} from './web/duel-presentation.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};

// Flag Dec 20, 6bd84fa5: the Standby Phase window of the replay (turn 5): Silent Swordsman LV5's trigger beside three Set cards.
{
 const context={turnPlayer:0,phase:2,attackers:0,card:code=>allCards.find(c=>c.id===code),script:code=>scripts[`c${code}.lua`]};
 const set=(name,sequence,description)=>({code:id(name),controller:0,location:L.SZONE,sequence,position:10,description,client_mode:0});
 const lv5={code:id('Silent Swordsman LV5'),controller:0,location:L.MZONE,sequence:2,position:1,description:'78002308251648',client_mode:0};
 const others=[set('Skull Dice',2,'132349165568'),set('Graceful Dice',3,'77738812637184'),set('Metalmorph',1,'0')];
 const prompt=selects=>({type:M.SELECT_CHAIN,player:0,spe_count:1,forced:false,hint_timing:2,hint_timing_other:0,selects});
 ok(chainWindowAllowed(prompt([lv5,...others]),'sometimes',[],context),'Chain sometimes asks for Silent Swordsman LV5 in the Standby Phase');
 ok(!chainWindowAllowed({...prompt(others),spe_count:0},'sometimes',[],context),'the Set cards alone still do not ask there');
 ok(!chainWindowAllowed({...prompt([lv5,...others]),hint_timing:0},'sometimes',[],{...context,phase:4}),'the Standby trigger rule does not apply in the Main Phase');
}

// Flag Dec 20, 7c009a1d: a randomized "Dark Energy" (equip, cannot attack, destroy the equipped monster at the end of its
// controller's 2nd turn, then return this card to your hand), played from current data/randomizer/randomizer.lua.
{
 const duel=await new MobileDuel(allCards).init([data,scripts]);
 duel.scripts['randomizer.lua']=fs.readFileSync(root+'data/randomizer/randomizer.lua','utf8');
 const DE=191000013,card={id:DE,name:'Dark Energy',type:'Spell Card',desc:'',data:{code:DE,alias:0,setcodes:[],type:262146,level:0,attribute:0,race:'0',attack:0,defense:0,lscale:0,rscale:0,link_marker:0}};
 duel.cards.set(DE,card);duel.data[DE]={...card.data,race:0n};
 duel.scripts[`c${DE}.lua`]=`if not Randomizer then Duel.LoadScript("randomizer.lua") end
local s,id=GetID()
s.rand={slot="s_equip",frame="",effects={{conds={},costs={},acts={{k="equip_cannot_attack"},{k="equip_destroy_after_turns",n=2}},limits={},others={}}}}
function s.initial_effect(c) Randomizer.BuildReal(c,s,id) end`;
 let lua='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';
 for(const p of [0,1])for(let i=0;i<10;i++)lua+=`Debug.AddCard(${id('Kuriboh')},${p},${p},LOCATION_DECK,0,POS_FACEDOWN)\n`;
 lua+=`Debug.AddCard(${DE},0,0,LOCATION_HAND,0,POS_FACEDOWN)\nDebug.AddCard(${id('Battle Ox')},1,1,LOCATION_MZONE,2,POS_FACEUP_ATTACK)\nDebug.ReloadFieldEnd()\n`;
 duel.start([],[],8000,8000,0,7,[],[],lua,0);duel.core.startDuel(duel.h);duel.advance();
 const pass=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:m.player===0&&m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.player===0&&m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:duel.auto(m);
 const idle=()=>{for(let i=0;i<300&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(m.player===0&&m.type===M.SELECT_IDLECMD)return m;duel.respond(pass(m))}assert.fail('no idle prompt')};
 const names=(p,loc)=>duel.query(p,loc).filter(Boolean).map(c=>duel.name(c.code));
 idle();const k=duel.choices(duel.pending).findIndex(c=>/^Activate · Dark Energy/.test(c.label));ok(k>=0,'Dark Energy can be activated');
 duel.respond(duel.choices(duel.pending)[k].response);idle();
 ok(names(0,L.SZONE).includes('Dark Energy'),'equipped to Battle Ox');
 duel.respond({type:1,action:7,index:null});idle();   // after the opponent's 1st turn
 ok(names(1,L.MZONE).includes('Battle Ox'),'Battle Ox survives its controller\'s 1st turn');
 duel.respond({type:1,action:7,index:null});idle();   // after the opponent's 2nd turn
 ok(!names(1,L.MZONE).length&&names(1,L.GRAVE).includes('Battle Ox'),'Battle Ox is destroyed at the end of its controller\'s 2nd turn');
 ok(names(0,L.HAND).includes('Dark Energy')&&!names(0,L.GRAVE).includes('Dark Energy'),'Dark Energy returns to the hand, not left in the GY');
 duel.destroy?.();
}

console.log(`PASS flags Dec 20 (d): ${checks} checks`);
