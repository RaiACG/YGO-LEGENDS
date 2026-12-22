// Discord Dec 19 promises, group "maker" (items of 3-said-ill-fix.md).
//   runtime/ai/node.exe android/test_promises_dec19_maker.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';
import {smartContext} from './web/smart_policy.js';
import {deckStats} from './web/feedback-ui.js';
import {liveCardFacts} from './web/duel-presentation.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=(code,...args)=>execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.')\n${code}`,...args],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
const passive=run=>py('import passives;print(passives.script(json.loads(sys.argv[1]),telemetry=False))',JSON.stringify({curses:[],artifacts:[],round:1,character:0,lp:8000,challenge_level:0,...run}));
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{if(typeof n==='number')return n;const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const duel=await new MobileDuel(allCards).init([data,scripts]);
const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const field=(body,deck='Kuriboh')=>{let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';for(const p of [0,1])for(let i=0;i<10;i++)s+=add(deck,p,'DECK','FACEDOWN');return s+body+'Debug.ReloadFieldEnd()\n'};
const start=(body,lua='')=>{duel.start([],[],8000,8000,0,7,[],[],field(body)+lua,0);duel.core.startDuel(duel.h);duel.advance()};

// #49 (Deds, #og-and-cool-kids Dec 18): Genetic Override ("All your monsters are treated as having every Type and
// Attribute") gave Jinzo every Type in the core (Insect Swarm's +800 applied), but the inspection chips, the hand forecast,
// the deck view and the Type line read only one Type, so no Insect or Beast-Warrior relic showed.
{
 const relics=['genetic_override','insect_swarm','apex_predator'];
 start(add('Jinzo',0,'HAND','FACEDOWN')+add('Jinzo',0,'MZONE','FACEUP_ATTACK',2),passive({artifacts:relics}));
 const s=smartContext(duel,0,L),hand=duel.query(0,L.HAND)[0],mon=duel.query(0,L.MZONE)[2];
 ok(BigInt(mon.race)===0x3ffffffn,'the core gives every Type');
 // 2400 + 300 (1 monster) + 800 Insect Swarm + 500 Apex Predator (Beast-Warrior).
 ok(mon.attack===4000,`the core gives Insect Swarm and Apex Predator (${mon.attack})`);
 const keys=x=>x.relics.filter(r=>r.atk>0).map(r=>r.key).sort();
 const chips=keys(s.statSources({...mon,controller:0,location:L.MZONE},0));
 ok(chips.includes('insect_swarm')&&chips.includes('apex_predator'),`the field Jinzo shows the Insect and Beast-Warrior relics (${chips})`);
 const handChips=keys(s.statSources({...hand,controller:0,location:L.HAND},0));
 ok(handChips.includes('insect_swarm')&&handChips.includes('apex_predator'),`the hand Jinzo too (${handChips})`);
 const shown=liveCardFacts(allCards.find(c=>c.id===id('Jinzo')),mon,allCards);
 ok(/Insect/.test(shown.race)&&/Beast-Warrior/.test(shown.race)&&/Machine/.test(shown.race),`the Type line lists every Type (${shown.race})`);
 const one=liveCardFacts(allCards.find(c=>c.id===id('Jinzo')),{...mon,race:32},allCards);
 ok(one.race==='Machine','one Type reads as before');
 // The deck view (feedback-ui deckStats): Insect Swarm +800/+800 and Apex Predator +500 on a printed Machine.
 const jinzo=allCards.find(c=>c.id===id('Jinzo')),info={insect_swarm:{effect:'fused_insect_swarm'},apex_predator:{effect:'fused_apex_predator'},genetic_override:{effect:'fused_genetic_override'}};
 const [a,d]=deckStats(jinzo,{artifacts:relics,challenge_level:0},0,info);
 const [a0,d0]=deckStats(jinzo,{artifacts:relics.slice(1),challenge_level:0},0,info);
 ok(a-a0===1300&&d-d0===800,`deck view: +1300 ATK / +800 DEF with Genetic Override (${a0}/${d0} -> ${a}/${d})`);
}

// The Mod Maker's block editor, headless (Blockly runs without a page).
const {createRequire}=await import('node:module');
globalThis.window??=globalThis;
{const memory=new Map();globalThis.localStorage??={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)}}
globalThis.Blockly=createRequire(import.meta.url)('../mod-maker/vendor/blockly/blockly_compressed.js');
const makerGame=json('mod-maker/data/game-data.json');
const store=await import('../mod-maker/store.js'),blocks=await import('../mod-maker/blocks-editor.js');
blocks.setupBlocks(makerGame);
store.project.files={'mod.json':{format:1,id:'t',name:'T',version:'1.0.0'},'cards/cards.json':{add:[{id:201000001,name:'Trailing Space Card ',type:'Effect Monster'}],change:{'27827272':{name:'Makiu, the Renamed Mist'}}}};
store.project.text={};store.project.assets={};

// #48 (魔王, #bugs-and-glitches Dec 18): "whenever I put an ID in and go back to edit it, the ID changes to the name of the
// Card but the card name is wrong even though spelt exactly the same". A name with a comma was cut at the comma when the
// box was read again, so reopening and saving said "no card is named ...".
{
 const turtle=11714098,knave=20374520,makiu=27827272;
 const read=t=>blocks.readCards(t,'gy_named');
 ok(JSON.stringify(read(`${turtle}`))===JSON.stringify({codes:[turtle],names:['30,000-Year White Turtle']}),'an ID reads as the card');
 ok(read('30,000-Year White Turtle, Begone, Knave!, Kuriboh').codes.join()===[turtle,knave,40640057].join(),'names with commas read whole');
 ok(read('Makiu, the Magical Mist').codes.join()===String(makiu),'the game name of a card the mod renames still finds it');
 ok(read('Makiu, the Renamed Mist').names.join()==='Makiu, the Renamed Mist'&&read(`${makiu}`).names.join()==='Makiu, the Renamed Mist','the mod\'s new name is the one written');
 ok(read('trailing space card').codes.join()==='201000001','a mod card name with a space at the end');
 assert.throws(()=>read('Makiu'),/no card is named "Makiu"/);checks++;
 // The box as it opens again, and the round trip through the block editor.
 ok(blocks.cardsBoxText([turtle,40640057],['30,000-Year White Turtle','Kuriboh'])===`${turtle}, Kuriboh`,'a name with a comma opens as its ID');
 const card={name:'C',type:'Effect Monster',effects:[{kind:'activated',conds:[{k:'gy_named',codes:[turtle,knave,40640057],names:['30,000-Year White Turtle','Begone, Knave!','Kuriboh']}],acts:[{k:'draw',n:1}]}]};
 const again=blocks.roundTrip('card',card)[0].conds[0];
 ok(JSON.stringify(again.codes)===JSON.stringify([turtle,knave,40640057]),`the cards survive reopening (${JSON.stringify(again)})`);
 const twice=blocks.roundTrip('card',{...card,effects:[{...card.effects[0],conds:[again]}]})[0].conds[0];
 ok(JSON.stringify(twice.codes)===JSON.stringify(again.codes),'and a second reopening');
}

// #50 (Lunabell, #bugs-and-glitches Dec 15): a relic's Effect block had no "always on" setting ("there's nothing to click
// on, on that block"). It now has one, like a card's Effect block; "always on" is the effect with no "when" block.
{
 const relic=[{do:[{k:'extra_normal_summon'}]},{when:{k:'normal_summon',side:'you'},do:[{k:'draw',n:1}]}];
 const back=blocks.roundTrip('relic',{name:'R',blocks:relic});
 ok(!back[0].when&&back[1].when?.k==='normal_summon','both effects read back as before');
 const state=kind=>({blocks:{languageVersion:0,blocks:[{type:'ygo_relic_effect',x:0,y:0,fields:{KIND:kind},inputs:{when:{block:{type:'ygo_relic_when__normal_summon'}},do:{block:{type:'ygo_relic_do__draw'}}}}]}});
 ok(blocks.roundTrip('relic',{},state('moment'))[0].when?.k==='normal_summon','"when …" with a moment reads');
 assert.throws(()=>blocks.roundTrip('relic',{},state('always')),/set to "always on" has no "when" block/);checks++;
 const src=fs.readFileSync(root+'mod-maker/blocks-editor.js','utf8');
 ok(/fields:\{KIND:!e\.when\|\|e\.when\.k==='always'\?'always':'moment'\}/.test(src),'a saved effect opens with the switch set');
}

// #53 (Farn Magi, #modding-discussion Dec 19): imported cards (pre-release cards, a new Blue-Eyes Fusion) did nothing in a
// duel unless switched to "One Lua script": the game ships no script for them, and only the switch fetched it. The JSON
// import now brings the script of every real card the game lacks.
{
 const noop=()=>{};globalThis.addEventListener??=noop;globalThis.removeEventListener??=noop;
 globalThis.location??={href:'http://localhost/',search:'',hostname:'localhost',protocol:'http:',origin:'http://localhost'};
 globalThis.document??={hidden:false,addEventListener:noop,removeEventListener:noop,createElement:()=>({style:{},setAttribute:noop,append:noop,addEventListener:noop}),body:{append:noop},querySelector:()=>null,querySelectorAll:()=>[]};
 const schemas=await import('../mod-maker/schemas.js');schemas.setGame(makerGame);
 const fetched=[];
 globalThis.fetch=async url=>{url=String(url);
  if(/edopro-cards\.json$/.test(url))return new Response(fs.readFileSync(root+'mod-maker/data/edopro-cards.json'));
  const m=/CardScripts\/master\/([\w-]+)\/(c\d+\.lua)$/.exec(url);
  if(m&&fs.existsSync(root+`third_party/CardScripts/${m[1]}/${m[2]}`)){fetched.push(m[2]);return new Response(fs.readFileSync(root+`third_party/CardScripts/${m[1]}/${m[2]}`,'utf8'))}
  return new Response('',{status:404})};
 const {importCustomCards}=await import('../mod-maker/edopro.js');
 const PRE=100200292,REDMD=88264978,TELEPORT=483,NORMAL=201999999;
 const cards=[{id:PRE,name:'Pre-release Card',type:'Effect Monster',race:'Dragon',attribute:'LIGHT',level:4,atk:1000,def:1000,desc:'x'},
  {id:REDMD,name:'Red-Eyes Darkness Metal Dragon',type:'Effect Monster',race:'Dragon',attribute:'DARK',level:10,atk:2800,def:2400,desc:'x'},
  {id:TELEPORT,name:'Parallel Teleport',type:'Spell Card',race:'Normal',desc:'x'}];
 store.project.files={'mod.json':{format:1,id:'t',name:'T',version:'1.0.0'},'cards/cards.json':{add:[]}};store.project.text={};
 // Pictures already there: the import draws no card (no canvas here).
 store.project.assets=Object.fromEntries([PRE,REDMD,TELEPORT].map(id=>[`cards/art/${id}.jpg`,{bytes:new Uint8Array([1]),type:'image/jpeg',fetched:'full'}]));
 const r=await importCustomCards([{name:'cards.json',text:async()=>JSON.stringify(cards)}]);
 ok(r.added===3,`3 cards imported (${JSON.stringify(r)})`);
 ok(/GetID/.test(store.project.text[`cards/scripts/c${PRE}.lua`]||''),'the pre-release card gets its script');
 ok(/GetID/.test(store.project.text[`cards/scripts/c${REDMD}.lua`]||''),'a card the game has no script for gets its script');
 ok(!store.project.text[`cards/scripts/c${TELEPORT}.lua`]&&!fetched.includes(`c${TELEPORT}.lua`),'a card whose script the game ships needs none');
}

// #52 (Yoshi, #modding-discussion Dec 17): "is it possible to just change a card image and leave the rest untouched? ...
// i dont find it". A changed game card's picture fields come first, and a picture made from art whose art file was
// deleted no longer hides both of them.
{
 const sc=await import('../mod-maker/schemas.js'),id='91842653';
 const shown=()=>sc.CHANGE_FIELDS({},id).filter(f=>f.type==='asset'&&(!f.show||f.show({}))).map(f=>f.label);
 store.project.assets={};
 ok(sc.CHANGE_FIELDS({},id)[0].label==='Only the artwork','"Only the artwork" is the first field');
 ok(shown().length===2,'nothing yet: both picture fields');
 store.project.assets[`cards/art/${id}.jpg`]={bytes:new Uint8Array([1]),type:'image/jpeg',made:true,artOnly:true};
 ok(shown().length===2,`a made picture without its art file: both fields (${shown()})`);
 store.project.assets[`cards/art-source/${id}.png`]={bytes:new Uint8Array([1]),type:'image/png'};
 ok(shown().join()==='Only the artwork','with its art: only the artwork field');
 store.project.assets={[`cards/art/${id}.jpg`]:{bytes:new Uint8Array([1]),type:'image/jpeg'}};
 ok(shown().join()==='Card picture (the whole card)','a whole card picture: that field');
}

// #51 (Shunaka Raiku, #modding-discussion Dec 17): the Run timeline page was blank "even in the Everything Sample
// preset". The sample now has a timeline, the game's own run screen by screen, to start from (not played by default).
{
 const out=JSON.parse(py(`import zipfile, run_timeline
z=zipfile.ZipFile('mod-maker/examples/everything-sample.zip')
t=json.loads(z.read('timeline.json'))
c=run_timeline.check(t['timelines'][0],'sample')
print(json.dumps(dict(default=t.get('default'),duels=sum(1 for s in c['stops'] if s['type']=='duel'),bosses=sum(1 for s in c['stops'] if s.get('boss')),first=c['stops'][0]['type'])))`));
 ok(out.duels===9&&out.bosses===3&&out.first==='packs'&&!out.default,`the sample timeline is the game's run (${JSON.stringify(out)})`);
}

console.log(`PASS promises Dec 19 (maker): ${checks} checks`);
process.exit(0);
