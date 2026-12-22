// Behaviour flags after 0.2.65, sub-agent a (review Dec 21). Run: runtime/ai/node.exe android/test_flags_dec21_a.mjs
import fs from 'node:fs';
import {MobileDuel,M,R,L} from './web/duel.js';
let failed=0;
const ok=(cond,name)=>{console.log(`${cond?'ok  ':'FAIL'} ${name}`);if(!cond)failed++};
const web=new URL('./web/',import.meta.url),read=name=>JSON.parse(fs.readFileSync(new URL(name+'.json',web)));
const src=fs.readFileSync(new URL('mobile.js',web),'utf8');

// 3a7a7276 (review Dec 21): Ancient Telescope asks how many cards to look at (1-5) with the core's number prompt. The
// window said only "Resolve effect" over five buttons, with no card, so "1" read like one of five choices.
// It is now headed "Declare a number" and shows the resolving card.
ok(/\[M\.ANNOUNCE_NUMBER\]:'Declare a number'/.test(src),'3a7a7276 the number prompt is headed "Declare a number"');
ok(/m\.type===M\.ANNOUNCE_NUMBER\?Number\(engine\.resolvingChain\|\|engine\.forcedSource\|\|engine\.effect\?\.code\)/.test(src),'3a7a7276 the number prompt shows the resolving card');
{
 // The engine knows the card while it asks: Ancient Telescope activated from the hand.
 const meta=read('content'),files=[read('engine-data'),read('scripts')],id=name=>meta.cards.find(c=>c.name===name).id;
 const duel=await new MobileDuel([...meta.cards,...(meta.tokenCards||[])]).init(files);
 duel.start(Array(40).fill(id('Ancient Telescope')),Array(40).fill(id('Vorse Raider')),8000,8000,5,7,[],[],'');
 let asked=null;
 for(let n=0;n<200&&duel.pending&&!duel.finished&&!asked;n++){
  const m=duel.pending;
  if(m.type===M.ANNOUNCE_NUMBER&&m.player===0){asked=m;break}
  if(m.type===M.SELECT_IDLECMD&&m.player===0){const i=(m.activates||[]).findIndex(c=>duel.name(c.code)==='Ancient Telescope');if(i>=0){duel.respond({type:R.SELECT_IDLECMD,action:5,index:i});continue}}
  duel.respond(duel.auto());
 }
 ok(!!asked&&asked.options.join()==='1,2,3,4,5','3a7a7276 Ancient Telescope asks 1-5');
 ok(duel.name(Number(duel.resolvingChain||duel.forcedSource||duel.effect?.code))==='Ancient Telescope','3a7a7276 the engine names Ancient Telescope as the resolving card');
 duel.destroy();
}
if(failed){console.log(failed+' failed');process.exit(1)}
console.log('all passed');
