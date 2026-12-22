// Dec 21 (Nori, Discord Dec 20: "Can we Right Click or Click on Packs in the Character Selection Screen to See the Pack
// Contents Like We Can in Main Game?"; user: "Will do"): Draft character select packs open their pack window.
import {readFileSync} from 'node:fs';
import {draftCharacterSelect} from './web/draft-character-select.js';
const ok=(c,m)=>{if(!c){console.error('FAIL',m);process.exit(1)}};
const content={characters:[{name:'Yami',pack:'P1',starting_packs:['P1','P1','P2','RANDOM-PACK'],cards:[],sprite:'x.png'},
 {name:'Copy',copycat:true,alternate:{name:'Rand'},cards:[],sprite:'y.png'}],playable:[0,1],packs:[{id:'P1',name:'One'}],cards:[]};
const html=draftCharacterSelect(content,0,()=>'',{});
const packs=[...html.matchAll(/<img src="assets\/packs\/[^"]+"[^>]*>/g)].map(m=>m[0]);
ok(packs.length===4,'four pack pictures');
for(const [i,id] of ['P1','P1','P2','RANDOM-PACK'].entries())ok(packs[i].includes(`data-collector="inspect-pack" data-pack="${id}"`)&&packs[i].includes('role="button"'),'pack '+id+' opens its window');
// Random boosters (Copycat's Randomizer) have no pack to open.
ok(!/inspect-pack/.test(draftCharacterSelect(content,1,()=>'',{},{variant:1,unlocked:true})),'random boosters stay a picture');
const ui=readFileSync(new URL('./web/draft-ui.js',import.meta.url),'utf8');
ok(/action==='inspect-pack'\)\{if\(this\.mode==='characters'&&el\.dataset\.pack\)this\.inspectOffer\('pack',el\.dataset\.pack\)/.test(ui),'Draft opens the pack window');
console.log('draft pack click dec21: ok');
