// "Show more" presses itself near the end of a long card list (auto-more.js; user, 2026-12-22): pack card lists and the
// shop boost card list. Drives the real module with a stand-in IntersectionObserver and checks that
//  1. a window that opens with the button in view waits (nothing scrolled), a scrolled one loads once per sight,
//  2. no second load before the redraw's sync() (no double loads), and a list still ending in view keeps loading,
//  3. a hidden button (nothing left) or a closed window disconnects; a late 'close' from the window's previous
//     contents (a <dialog> fires it a task after close()) does not stop a list opened in it again,
//  4. a button taken out for a card inspection waits instead of loading.
// Also checks mobile.js still wires both lists to it. Run: runtime/ai/node.exe android/test_auto_more_dec22.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';

const observers=[];
class FakeIO{
 constructor(cb,opts){this.cb=cb;this.opts=opts;this.targets=new Set();this.live=true;observers.push(this)}
 observe(t){this.targets.add(t)}
 disconnect(){this.live=false;this.targets.clear()}
 see(isIntersecting){if(this.live)this.cb([...this.targets].map(target=>({target,isIntersecting})),this)}
}
globalThis.IntersectionObserver=FakeIO;
globalThis.getComputedStyle=el=>({overflowY:el.overflowY||'visible'});
globalThis.document={scrollingElement:{scrollTop:0}};

const listeners={};
const modal={overflowY:'auto',scrollTop:0,open:true,parentElement:null,
 addEventListener(t,f){(listeners[t]||=new Set()).add(f)},removeEventListener(t,f){listeners[t]?.delete(f)}};
const fireClose=()=>{for(const f of [...(listeners.close||[])])f()};
const section={parentElement:modal};
let shown=80;const total=300;
const button={parentElement:section,isConnected:true,hidden:false,disabled:false,clicks:0,click(){this.clicks++;shown+=80;draw()}};

const {autoMore,scrollBox,AUTO_MORE_MARGIN}=await import('./web/auto-more.js');
const auto=autoMore(button,{closeOn:modal});
function draw(){button.hidden=shown>=total;auto.sync()}
const live=()=>observers.filter(o=>o.live);
const current=()=>live().at(-1);

assert.equal(scrollBox(button),modal,'the window is the box the list scrolls in');
draw();
assert.equal(live().length,1);
assert.equal(current().opts.root,modal);
assert.equal(current().opts.rootMargin,AUTO_MORE_MARGIN);
assert.match(AUTO_MORE_MARGIN,/^0px 0px \d+px 0px$/,'loads a bit before the very bottom');

// 1. Opened with the button in view: nothing scrolled, nothing loads (the button is there to click).
current().see(true);
assert.equal(button.clicks,0);

// Scrolled to the end: one load.
modal.scrollTop=900;
const first=current();first.see(true);
assert.equal(button.clicks,1);assert.equal(shown,160);
// 2. The redraw made a fresh observer; the old one is gone, so its late answers load nothing.
assert.equal(first.live,false);first.see(true);
assert.equal(button.clicks,1,'no double load from the old observer');
assert.equal(live().length,1);
// Leaving and coming back loads again; a list still ending in view after a load keeps loading.
current().see(false);assert.equal(button.clicks,1);
current().see(true);assert.equal(shown,240);
// Busy until the redraw: an answer arriving between the press and the sync() loads nothing.
{const saved=button.click;let inner=0;button.click=function(){this.clicks++;const io=current();io.see(true);inner=this.clicks;shown+=80;draw()};
 current().see(true);button.click=saved;assert.equal(inner,button.clicks,'nothing pressed it twice');}
assert.equal(shown,320);
// 3. Nothing left: the button hides and the observer is disconnected.
assert.equal(button.hidden,true);
assert.equal(live().length,0,'disconnected once everything is shown');

// A new sort shows 80 again and starts it again.
shown=80;modal.scrollTop=0;draw();
assert.equal(live().length,1);
// A late 'close' from the window's previous contents, with the list open in it again: keeps going.
fireClose();
assert.equal(live().length,1,'a late close from earlier contents does not stop it');
// 4. A card inspected over the window takes the button out: it waits.
button.isConnected=false;modal.scrollTop=500;current().see(true);
assert.equal(button.clicks,3);
button.isConnected=true;current().see(true);
assert.equal(button.clicks,4,'loads again once the inspection is closed');
// The window closes: disconnected, and its 'close' listener is removed.
modal.open=false;fireClose();
assert.equal(live().length,0,'disconnected when the window closes');
assert.equal(listeners.close.size,0);

// Without IntersectionObserver (very old WebViews) the button simply stays a button.
delete globalThis.IntersectionObserver;
const none=autoMore({},{closeOn:modal});none.sync();none.stop();

// mobile.js: both "Show more" lists use it and call sync() after each draw.
const src=fs.readFileSync(new URL('./web/mobile.js',import.meta.url),'utf8');
assert.match(src,/import \{autoMore\} from '\.\/auto-more\.js';/);
for(const attr of ['data-category-more','data-pack-more']){
 assert.ok(new RegExp(`more=panel\\.querySelector\\('\\[${attr}\\]'\\),[^;]*auto=autoMore\\(more,\\{closeOn:modal\\}\\)`).test(src),attr);
}
assert.equal((src.match(/more\.hidden=shown>=sorted\.length;auto\.sync\(\)\}/g)||[]).length,2,'both draws call sync()');
console.log('auto-more: ok');
