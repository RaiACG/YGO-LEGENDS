// Discord Dec 20 (Colonelwheel: "with the relic Set It Up we should be able to preview the card instead of the choice being
// instant to prevent misclicks"; user: "yes do that"): Set It Up and Lucky Loot select first, show the card's text, and a
// button makes the choice, like Card Picker.
//   runtime/ai/node.exe android/test_set_it_up_preview_dec20.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),src=fs.readFileSync(root+'android/web/mobile.js','utf8'),css=fs.readFileSync(root+'android/web/mobile.css','utf8');
let checks=0;const ok=(v,why)=>{assert(v,why);checks++};
const start=src.indexOf('const cardChoice=pendingCardChoice(r);'),block=src.slice(start,src.indexOf('const chosen=r.golden_cards',start));
ok(start>0&&block.includes('data-do="relic-card-select"'),'a card tap selects');
ok(!/cardButton\(id,`data-do="relic-card"/.test(block),'a card tap no longer makes the choice');
ok(/btn\('Choose a card','relic-card',`data-kind="\$\{cardChoice\.kind\}" disabled`/.test(block),'a disabled Choose button makes it');
ok(block.includes('class="card-pick-text"'),'the selected card\'s text is shown');
const sel=src.slice(src.indexOf("if(a==='relic-card-select')"));const handler=sel.slice(0,sel.indexOf('\n'));
ok(/b\.dataset\.code=c\.id;b\.disabled=false;b\.textContent=`Choose \$\{c\.name\}`/.test(handler),'selecting arms the button with the card');
ok(/cardFacts\(c\)/.test(handler)&&/displayCardText\(c\.desc\)/.test(handler),'selecting shows the card facts and text');
ok(/if\(a==='relic-card'\)\{if\(!el\.dataset\.code\)return;/.test(src),'the button does nothing before a card is selected');
ok(css.includes('.relic-card-choices .cardbtn.selected'),'the selected card gets the Card Picker outline');
// "Choose {0}" and "Choose a card" are translated already.
for(const lang of ['ar','de','es','fr','it','ja','ko','pt','tr','zh','zh-tw']){const ui=JSON.parse(fs.readFileSync(root+`data/i18n/ui/${lang}.json`,'utf8').replace(/^\uFEFF/,''));const has=k=>JSON.stringify(ui).includes(JSON.stringify(k)+':');ok(has('Choose {0}')&&has('Choose a card'),`${lang}: button texts translated`);}
console.log(`PASS test_set_it_up_preview_dec20 (${checks} checks)`);
