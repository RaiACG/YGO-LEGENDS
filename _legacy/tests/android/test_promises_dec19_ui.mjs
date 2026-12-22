// Discord "Said I'd fix" promises, Dec 19, UI group. Run: runtime/ai/node.exe android/test_promises_dec19_ui.mjs
// CSS items (#9, #16, #21, #31) are checked as text here and were verified in the preview browser.
import fs from 'node:fs';
let failed=0;
const ok=(cond,name)=>{console.log(`${cond?'ok  ':'FAIL'} ${name}`);if(!cond)failed++};
const web=new URL('./web/',import.meta.url);
const css=fs.readFileSync(new URL('mobile.css',web),'utf8');

// #25: quick rerolls count the ones already paid for; the status line never shows a traceback.
{
 const noop=()=>{};globalThis.document??={addEventListener:noop,removeEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],documentElement:{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop}},createElement:()=>({style:{},classList:{add:noop}}),body:{append:noop}};
 globalThis.window??=globalThis;globalThis.addEventListener??=noop;globalThis.matchMedia??=()=>({matches:false,addEventListener:noop});
 const {canReroll,rerollError}=await import('./web/reward-slots.js');
 const toll=(lp,gold)=>({artifacts:['cursed_blood_toll'],lp,gold});
 ok(canReroll(toll(301,0))&&canReroll(toll(301,0),1)&&!canReroll(toll(301,0),2),'#25 LP: 301 LP pays two 150 LP rerolls, not three');
 ok(canReroll({artifacts:[],lp:1,gold:30},1)&&!canReroll({artifacts:[],lp:1,gold:30},2),'#25 coins: 30 coins pay two rerolls in flight');
 ok(canReroll(toll(151,0))&&!canReroll(toll(150,999)),'#25 one reroll as before');
 const trace='Traceback (most recent call last):\n  File "/game/payment.py", line 10, in pay\nValueError: Not enough LP for a reroll: it costs 150 LP and you must keep 1.';
 ok(rerollError(new Error(trace))==='Not enough LP for a reroll: it costs 150 LP and you must keep 1.','#25 the reason only, no traceback');
 ok(rerollError(new Error('Traceback (most recent call last):\n  File "x"\nKeyError: 3'))==='Unable to reroll.','#25 other Python errors read "Unable to reroll."');
}

// #6: a native long press (contextmenu) on the held card opens it at once, and a pointercancel after it opened keeps it open.
{
 const {installHoldToRead}=await import('./web/hold-to-read.js');
 const listeners={};const doc={addEventListener:(t,f)=>(listeners[t]||=[]).push(f),hidden:false};
 const win={addEventListener(){}};const modal={open:false,contains:()=>false};
 const card={dataset:{preview:'89631139'},isConnected:true,closest:()=>card};
 const fire=(t,e)=>{for(const f of listeners[t]||[])f({preventDefault(){},stopImmediatePropagation(){},target:card,pointerId:1,isPrimary:true,pointerType:'touch',clientX:5,clientY:5,...e})};
 let opened=0,closed=0;
 installHoldToRead({doc,win,modal,enabled:()=>true,inDuel:()=>true,holdMs:60000,
  open:()=>{opened++;modal.open=true;return {panel:true}},close:()=>{closed++;modal.open=false}});
 fire('pointerdown');fire('contextmenu');
 ok(opened===1,'#6 contextmenu during a hold opens the card without waiting for the timer');
 fire('pointercancel');
 ok(closed===0&&modal.open,'#6 pointercancel after the window opened leaves it open');
 modal.open=false;fire('pointerdown');fire('pointerup');
 ok(opened===1&&closed===0,'#6 a quick tap still opens nothing');
 fire('pointerdown');fire('contextmenu');fire('pointerup');
 ok(opened===2&&closed===1,'#6 lifting the finger still closes a window the hold opened');
}

// #17: a redraw keeps the pictures already shown instead of loading them again.
{
 const {redrawKeepingImages}=await import('./web/deck-paging.js');
 const img=src=>({outerHTML:`<img loading="lazy" src="${src}">`,complete:true,naturalWidth:10,replaced:null,replaceWith(n){this.replaced=n}});
 const el={imgs:[img('a.jpg'),img('b.jpg')],querySelectorAll(){return this.imgs},
  set innerHTML(html){this.imgs=[...html.matchAll(/<img[^>]*>/g)].map(m=>({...img(''),outerHTML:m[0]}))}};
 const before=[...el.imgs];
 redrawKeepingImages(el,'<b><img loading="lazy" src="b.jpg"></b><img loading="lazy" src="c.jpg"><img loading="lazy" src="a.jpg">');
 ok(el.imgs[0].replaced===before[1]&&el.imgs[2].replaced===before[0],'#17 shown pictures are moved into the new grid');
 ok(el.imgs[1].replaced===null,'#17 a new picture loads normally');
}

// #9: modal windows are not text-selectable; fields still are.
ok(/dialog,\[popover\]\{-webkit-user-select:none;user-select:none\}/.test(css)&&/input,textarea,\[contenteditable\]\{-webkit-user-select:text;user-select:text\}/.test(css),'#9 dialogs unselectable, fields selectable');
// #16: the NEW badge is 4 characters at most in every language and never wider than its card.
for(const f of fs.readdirSync(new URL('i18n/',web)).filter(f=>f.endsWith('.json'))){
 const word=JSON.parse(fs.readFileSync(new URL(`i18n/${f}`,web),'utf8')).ui?.NEW;
 if(word!=null)ok([...word].length<=4,`#16 ${f}: NEW is "${word}"`);
}
ok(/\.new-card-marker,\.draft-scroll \.cardbtn \.new-card-marker\{white-space:nowrap;overflow:hidden;max-width:calc\(100% - 6px\)\}/.test(css),'#16 badge clipped to its card');
// #21: the Ultimate Collector introduction keeps each panel's full height and scrolls.
ok(/\.collector-introduction\{grid-auto-rows:max-content\}/.test(css),'#21 introduction rows keep their height');
// #31: the Card Picker / Name Changer Confirm button stays on screen.
ok(/\.name-pick>\.pick-confirm\{position:sticky;bottom:-20px/.test(css),'#31 Confirm pinned to the bottom of the window');

console.log(failed?`${failed} failed`:'all passed');process.exit(failed?1:0);
