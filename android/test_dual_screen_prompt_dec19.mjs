// Dual screens start off (user, Dec 19): DualScreenCompanion.java no longer turns them on by itself, and a device with a
// built-in second panel asks once on the main menu (mobile.js askDualScreens). Monitors, casts and browsers never ask.
//   runtime/ai/node.exe android/test_dual_screen_prompt_dec19.mjs
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'');
const mobile=read('android/web/mobile.js'),java=read('android/src/com/shadowrun/game/DualScreenCompanion.java');
let checks=0;const ok=(v,why)=>{assert(v,why);checks++};
const block=start=>{const i=mobile.indexOf(start);assert(i>=0,`mobile.js has ${start}`);let depth=0;
 for(let j=mobile.indexOf('{',i);j<mobile.length;j++){if(mobile[j]==='{')depth++;else if(mobile[j]==='}'&&--depth===0)return mobile.slice(i,j+1)}throw Error(start)};

ok(/enabled = prefs\.getBoolean\("enabled", false\);/.test(java),'Android: off unless the player turned it on');
ok(!/: builtIn;/.test(java),'Android: a built-in panel no longer turns it on by itself');
ok(/function renderTitle\(\)\{[^\n]*askDualScreens/.test(mobile),'the main menu asks');
ok(/function refreshDualScreenSetting\(\)\{\s*askDualScreens\(\);/.test(mobile),'a panel noticed later also asks');
ok(/soundNotice\(soundCheck\);dualAskReady=true;askDualScreens\(\);/.test(mobile),'first asked after the other startup notices');

const ask=block('function askDualScreens(){');
function run({web=false,supported=true,builtIn=true,enabled=false,asked=false,screen='title',modalOpen=false,ready=true}={}){
 const store=new Map(asked?[['ygo-dual-screens-asked','1']]:[]),shown=[],closeListeners=[];
 const bridge={web,supported:()=>supported,builtIn:()=>builtIn,enabled:()=>enabled,setEnabled(){}};
 const modal={open:modalOpen,addEventListener:(n,f)=>closeListeners.push(f)};
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const env={timers:[]};
 const fn=new Function('dualBridge','screen','modal','localStorage','esc','dialog','setTimeout',
  `const DUAL_ASKED_KEY='ygo-dual-screens-asked';var dualAskReady=${ready},dualAskWaiting=false;${ask};return askDualScreens;`)(
  bridge,screen,modal,localStorage,s=>s,(title,html)=>{shown.push({title,html});modal.open=true},f=>env.timers.push(f));
 return {fn,shown,store,modal,closeListeners,env};
}
let r=run();r.fn();
ok(r.shown.length===1&&r.shown[0].title==='Dual screens'&&/data-dual-ask="on"/.test(r.shown[0].html)&&/data-dual-ask="later"/.test(r.shown[0].html),'a dual-screen device asks on the main menu, with Turn on and Not now');
ok(r.store.get('ygo-dual-screens-asked')==='1','and remembers it asked');
r.modal.open=false;r.fn();ok(r.shown.length===1,'asked only once');
r=run({modalOpen:true});r.fn();r.fn();
ok(r.shown.length===0&&r.closeListeners.length===1,'waits for the cloud save (or other) window to close, once');
ok(!r.store.has('ygo-dual-screens-asked'),'not counted as asked until it is shown');
r.modal.open=false;r.closeListeners[0]();r.env.timers[0]();ok(r.shown.length===1,'then asks');
for(const [why,o] of [['asked before',{asked:true}],['already on',{enabled:true}],['a monitor or cast (not built in)',{builtIn:false}],
 ['one screen',{supported:false}],['desktop browsers',{web:true}],['not on the main menu',{screen:'draft'}],['before startup is done',{ready:false}]]){
 r=run(o);r.fn();ok(r.shown.length===0&&r.closeListeners.length===0,`no question: ${why}`);
}
ok(/data-dual-ask\]'\)\?\.dataset\.dualAsk;if\(!choice\)return;\s*e\.preventDefault\(\);modal\.close\(\);\s*if\(choice==='on'\)\{dualBridge\?\.setEnabled\(true\)/.test(mobile),'Turn on switches it on; both answers close the window');

for(const lang of ['de','es','fr','it','pt','ja','ko','zh','zh-tw','ar','tr']){
 const t=JSON.parse(read(`data/i18n/ui/${lang}.json`));
 for(const k of ['This device has a second screen. Turn on dual screens to see card details, your run and the duel on it?',
  'You can change this any time in Settings › Gameplay.','Dual screens on.','Not now','Turn on','Dual screens'])ok(t[k],`${lang}: ${k}`);
}
console.log(`PASS ${checks} checks: dual screens start off, one main-menu question on built-in dual-screen devices, 11 languages.`);
