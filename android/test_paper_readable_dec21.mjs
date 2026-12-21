// Paper & Ink Duel Look, readable text (Discord Dec 20 + user Dec 21: "white on white text in that style, make it black
// instead"; "the load saves screen (or overwrites) has white on white text"). Every text that was white or pale blue on
// the light paper (or black on a dark bar) in this look gets black: the card lookup's small print, header and Close
// button; the save-slot windows (new run, resume, overwrite); the duel log's highlighted actions; and the phases you can
// go to now. Checked in headless Chrome: each element's computed colour against the paper's #dfdfdf.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const {chromium}=(await import('node:module')).createRequire(import.meta.url)(root+'tools/require-module.cjs').requireModule('playwright');
const css=fs.readFileSync(process.env.PAPER_CSS||root+'android/web/mobile.css','utf8');  // PAPER_CSS: check another copy
const html=`<!doctype html><html data-duel-theme="paper"><head><style>${css}</style></head><body>
<dialog class="card-lookup" open><header class="lookup-head"><h2>Card lookup</h2><small class="lookup-count"><b>2144</b> <span>cards</span></small><button type="button" class="lookup-close">Close</button></header>
<div class="lookup-list"><button class="lookup-row not-owned"><span class="lookup-text"><span class="lookup-name">Blue-Eyes</span><small class="lookup-owned"><span>Not owned</span></small><span class="lookup-packs"><small class="lookup-more">+7</small></span></span></button></div></dialog>
<dialog id="modal" open><div class="save-slot-grid"><button class="save-slot"><span class="slot-number">Slot 1 · Yami Yugi</span><span class="slot-portrait"></span><span class="slot-detail">Loop 1 · Duel 1/9<br><span>8,000 LP</span></span><small>Last played</small><b class="slot-action">Resume</b></button></div>
<div class="duel-log"><button class="log-action log-you"><span class="log-text">You Normal Summon Kabazauls.</span><small>›</small></button></div></dialog>
<div class="duel"><div class="phases"><button>BP</button><button class="active">MP1</button></div></div></body></html>`;
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 const page=await browser.newPage();await page.setContent(html);
 const rows=await page.evaluate(()=>{
  const parse=c=>c.match(/[\d.]+/g).map(Number),lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  // The colour actually behind the text: the nearest solid background, blended over the paper for see-through ones.
  const bgOf=e=>{for(;e;e=e.parentElement){const c=parse(getComputedStyle(e).backgroundColor);if(c.length>3&&c[3]===0)continue;const a=c.length>3?c[3]:1;if(a>=.99)return c.slice(0,3);const p=bgOf(e.parentElement)||[223,223,223];return c.slice(0,3).map((v,i)=>v*a+p[i]*(1-a))}return null};
  const pick={'lookup title':'.lookup-head h2','lookup count':'.lookup-count span','lookup Close':'.lookup-close','Not owned':'.lookup-owned span','+7':'.lookup-more',
   'slot number':'.slot-number','slot detail':'.slot-detail','slot detail LP':'.slot-detail span','slot action':'.slot-action','log action':'.log-text','log arrow':'.log-action small','ready phase BP':'.phases button:not(.active)'};
  return Object.entries(pick).map(([name,sel])=>{const e=document.querySelector(sel),fg=parse(getComputedStyle(e).color).slice(0,3),bg=bgOf(e)||[223,223,223];
   const a=lum(fg),b=lum(bg);return {name,fg:fg.join(','),bg:bg.map(Math.round).join(','),ratio:+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)}});
 });
 for(const r of rows)assert.ok(r.ratio>=4.5,`${r.name}: ${r.fg} on ${r.bg} is only ${r.ratio}:1`);
 console.log('PASS Paper & Ink: '+rows.map(r=>`${r.name} ${r.ratio}:1`).join(', '));
}finally{await browser.close()}
