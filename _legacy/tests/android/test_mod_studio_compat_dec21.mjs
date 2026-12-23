// Mods made with Sairox's "YGO Rogue Mod Studio" load in the game's own mod loader (user, Dec 21: "make it possible to
// adapt mods written for the studio to be loaded with the ingame mod loader"; "make the modloader allow synchros, xyz and so
// on to be added/loaded, even if the UI is not there for them"). Checks the loader's side of docs/modding/MODDING.md
// "Mods made with the Mod Studio": Synchro/Xyz/Pendulum/Link card types, Studio pack slots, admin-only packs, a real
// Synchro Summon in the core, won_as:<key> unlocks, opponent tiers and boss rule, studio_effects relics and the hooks.
// Run with runtime/ai/node.exe (system Node 14 cannot parse the game's code).
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const web=new URL('./web/',import.meta.url),root=new URL('../',import.meta.url);
const read=f=>JSON.parse(fs.readFileSync(new URL(f,web),'utf8').replace(/^\uFEFF/,''));
const {normalizeCard,normalizePack,studioSlots,patchCampaign}=await import(new URL('mod-merge.js',web));
let checks=0;const ok=(cond,msg)=>{assert.ok(cond,msg);checks++};

// 1. Card types: Synchro, Xyz, Pendulum and Link load; any other monster type keeps the EDOPro number given in data.type.
const typeOf=(type,data)=>normalizeCard({id:201990100,name:'T',type,level:6,atk:1,defense:1,race:'Dragon',attribute:'DARK',...(data?{data}:{})}).card.data.type;
ok(typeOf('Synchro Monster')&0x2000,'Synchro');ok(typeOf('Synchro Tuner Monster')&0x1000,'Synchro Tuner');
ok(typeOf('Xyz Monster')&0x800000,'Xyz');ok(typeOf('Pendulum Effect Monster')&0x1000000,'Pendulum');ok(typeOf('Link Monster')&0x4000000,'Link');
ok(typeOf('Synchro Pendulum Effect Monster',{type:0x1002021})===0x1002021,'an unnamed monster type keeps data.type');
assert.throws(()=>typeOf('Skill Card'),/unknown type/);checks++;
// An official Synchro as the Studio exports it ("type" in words and EDOPro's numbers in "data").
const gaia=normalizeCard({id:97204936,name:'Gaia Knight, the Force of Earth',type:'Synchro Monster',race:'Warrior',attribute:'EARTH',level:6,atk:2600,defense:800,
 data:{code:97204936,alias:0,setcodes:[],type:8225,level:6,attribute:1,race:'1',attack:2600,defense:800}}).card;
ok(gaia.data.type===8225,'the Studio\'s Synchro keeps its type number');

// 2. Packs: slot_weights become the game's slots, rarity_draw_weights alone one weighting, "slots" a mod gives wins.
const studio={id:'s',name:'S',common:[1,2,3,4,5],rare:[6,7,8,9,10],size:9,slot_weights:[{Common:100},{Common:80,Rare:20},{Rare:59,'Super Rare':25,'Ultra Rare':16}]};
assert.deepEqual(normalizePack(studio).slots,[{from:'any',count:1,rarity:{Common:100}},{from:'any',count:1,rarity:{Common:80,Rare:20}},{from:'any',count:1,rarity:{Rare:59,'Super Rare':25,'Ultra Rare':16}}]);checks++;
assert.deepEqual(studioSlots({size:9,rarity_draw_weights:{Common:70,Rare:20,'Super Rare':0}}),[{from:'any',count:9,rarity:{Common:70,Rare:20}}]);checks++;
ok(!('slots' in normalizePack({id:'p',name:'P',common:[1],rare:[]})),'a plain pack stays the game\'s pack');
assert.deepEqual(normalizePack({...studio,slots:[{from:'rare',count:1}]}).slots,[{from:'rare',count:1}]);checks++;
// "admin_only" packs (Sairox Core's God Booster) are left out, never offered in shops.
{
 const files=JSON.parse(fs.readFileSync(new URL('campaign-files.json',web),'utf8')),problems=[];
 const ids=[...Array(12).keys()].map(i=>[89631139,46986414,5053103,4031928,83764718,12580477,53129443,44095762,72302403,5318639,44519536,8124921][i]);
 const pack=extra=>({name:'X',common:ids.slice(0,9),rare:ids.slice(9),...extra});
 const mod={id:'studio-test',manifest:{id:'studio-test',name:'Studio test',version:'1.0.0'},trusted:false,files:new Map([['packs.json',new TextEncoder().encode(JSON.stringify({add:[pack({id:'god_booster',admin_only:true}),pack({id:'kept_booster',slot_weights:[{Common:1}]})]}))]])};
 patchCampaign(files,[mod],problems);
 const packs=JSON.parse(files['data/packs.json']);
 ok(!packs.some(p=>p.id==='god_booster'),'admin-only pack left out');ok(packs.find(p=>p.id==='kept_booster')?.slots?.length===1,'slot pack added');
 assert.deepEqual(problems,[]);checks++;
}

// 3. A Synchro Summon in the real core: Fabled Raven (Level 2 Tuner) + Battle Ox (Level 4) -> Gaia Knight (Level 6).
{
 const content=read('content.json'),data=read('engine-data.json'),scripts=read('scripts.json');
 const {MobileDuel,M,R,I}=await import(new URL('duel.js',web));
 const RAVEN=47217354,OX=5053103,GAIA=97204936;
 if(data[GAIA]&&data[RAVEN]&&scripts[`c${GAIA}.lua`]){
  const cards=[...content.cards,...(content.tokenCards||[]),gaia,{id:RAVEN,name:'Fabled Raven',type:'Effect Monster',data:data[RAVEN],image:'',desc:'',level:2}];
  const duel=await new MobileDuel(cards).init([data,scripts]);
  const st=duel.start(Array(40).fill(OX),Array(40).fill(OX),8000,8000,5,1,[GAIA],[],`Debug.AddCard(${RAVEN},0,0,LOCATION_MZONE,0,POS_FACEUP_ATTACK) Debug.AddCard(${OX},0,0,LOCATION_MZONE,1,POS_FACEUP_ATTACK)`,5,null,null);
  const index=st.pending.special_summons.findIndex(c=>c.code===GAIA);ok(index>=0,'the core offers the Synchro Summon');
  duel.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SPECIAL_SUMMON,index});
  for(let i=0;i<20;i++){const m=duel.pending;if(!m||m.type===M.SELECT_IDLECMD)break;duel.respond(duel.auto(m))}
  ok(duel.query(0,4).some(c=>c?.code===GAIA),'Gaia Knight is on the field');
  ok(duel.query(0,16).filter(Boolean).length===2,'both materials went to the GY');
  assert.deepEqual(duel.errors,[]);checks++;
  duel.destroy?.();
 }else console.log('SKIP core Synchro check: this copy of the game has no full engine data');
}

// 3b. Pictures of real cards a mod adds without one download from the Maker's relay (mod-card-pictures.js; user, Dec 21).
{
 const {downloadPictures,downloadable}=await import(new URL('mod-card-pictures.js',web));
 ok(downloadable(34541863)&&!downloadable(191000005),'only real card IDs download');
 const asked=[],got=[];
 const reply=(status,type,body='x')=>({ok:status===200,status,headers:{get:()=>type},blob:async()=>new Blob([body],{type})});
 const fake=async url=>{asked.push(url);const id=Number(/(\d+)\.jpg$/.exec(url)[1]);return id===1?reply(200,'image/jpeg','jpegbytes'):id===2?reply(404,'text/html'):reply(200,'text/html')};
 const r=await downloadPictures([1,2,3],(id,blob)=>got.push([id,blob.size]),{fetchImpl:fake});
 ok(asked[0]==='https://mod-maker.ygo-rogue.pages.dev/card-pic/1.jpg','the Maker\'s relay');
 assert.deepEqual(got,[[1,9]]);checks++;assert.deepEqual([r.got,r.missing,r.left],[1,2,0]);checks++;
 // Offline or the relay down: stops after 5 failed connections, the rest wait for the next start.
 let calls=0;const down=await downloadPictures([...Array(20).keys()].map(i=>i+10),()=>{},{fetchImpl:async()=>{calls++;throw Error('offline')},parallel:1});
 ok(calls===5&&down.left===15,'stops when offline');
 ok(fs.readFileSync(new URL('index.html',web),'utf8').includes('https://mod-maker.ygo-rogue.pages.dev'),'the relay is allowed by the page\'s content security policy');
}

// 4. Python: won_as:<key>, opponent tiers and boss rule, studio_effects relics and the on_opponents / on_relic_allowed hooks.
const python=fileURLToPath(new URL('python/python.exe',root));
const out=execFileSync(fs.existsSync(python)?python:'python',['-B','-c',`
import sys,json,types;sys.path.insert(0,'.')
import content,mod_hooks,unlocks
mod_hooks.CHARACTER_KEYS['studio_hero']=len(content.CHARACTERS)
assert unlocks.won_as('won_as:studio_hero',[len(content.CHARACTERS)])==1
assert unlocks.won_as('won_as:studio_hero',[0])==0
assert unlocks.won_as('won_as:nobody',[0,1])==0
assert unlocks.won_as('won_as:0',[0])==1
# Opponents of a mod: "studio_tiers" / "tiers" and "boss_allowed": false / "boss": false.
base=len(content.CHARACTERS)
content.CHARACTERS.extend([dict(name='Late',mod_key='late',studio_tiers=[3]),dict(name='NoBoss',mod_key='noboss',boss_allowed=False),dict(name='Tiered',mod_key='tiered',tiers=[1,2],boss=False)])
mod_hooks._enabled=[dict(id='t',package='m_t',name='T',trusted=True)]
mod_hooks._modules=[]
late,noboss,tiered=base,base+1,base+2
ids=[0,2,late,noboss,tiered]
f=lambda rd,boss:mod_hooks.opponent_filter(dict(round=rd,character=0,loop=0),list(ids),boss)
assert late not in f(1,False) and late in f(7,False), 'tiers'
assert noboss in f(4,False) and noboss not in f(5,True), 'boss_allowed'
assert tiered in f(4,False) and tiered not in f(7,False) and tiered not in f(2,True), 'tiers and boss'
# A trusted mod's on_opponents and on_relic_allowed.
hooks=types.SimpleNamespace(on_opponents=lambda run,ids,boss:ids.remove(2),on_relic_allowed=lambda run,key:False if key=='era_gate_gx' else None)
mod_hooks._modules=[(mod_hooks._enabled[0],hooks)]
assert 2 not in f(4,False), 'on_opponents'
assert mod_hooks.vetoed('relic_allowed',run={},key='era_gate_gx') and not mod_hooks.vetoed('relic_allowed',run={},key='seal')
hooks.on_opponents=lambda run,ids,boss:ids.clear()
assert f(4,False), 'an empty result keeps the list'
# studio_effects: the game's archetype_atk and the Studio's archetype_szone_atk become relic Lua.
lua=mod_hooks.studio_effects_lua([{'kind':'archetype_atk','amount':1000,'filter':'0xf'},{'kind':'archetype_szone_atk','amount':200,'filter':'0x1034'}])
assert 'IsSetCard(0xf)' in lua and 'LOCATION_SZONE' in lua and '200*' in lua and 'IsSetCard(0x1034)' in lua, lua
for bad in ([{'kind':'archetype_atk','amount':5,'filter':'Ojama'}],[{'kind':'no_such_kind','amount':5}]):
    try:mod_hooks.studio_effects_lua(bad);raise SystemExit('accepted '+json.dumps(bad))
    except ValueError:pass
print('PY OK')
`],{cwd:fileURLToPath(root),encoding:'utf8'});
ok(out.includes('PY OK'),out);
console.log('PASS',checks,'Mod Studio compatibility checks');
