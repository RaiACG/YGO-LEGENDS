// Dec 21 (Nori, Discord Dec 20: "Can we Check our ENTIRE Collection ... While Choosing Packs or a Relic?"; user: "Fair",
// option A): the Draft pick screen's "View cards" shows the whole Draft pool, deck cards marked, with filters.
import {readFileSync} from 'node:fs';
const ok=(c,m)=>{if(!c){console.error('FAIL',m);process.exit(1)}};
const ui=readFileSync(new URL('./web/draft-ui.js',import.meta.url),'utf8');
// View cards: the whole pool, deck first, filters that hide tiles.
const view=ui.slice(ui.indexOf(' viewDeck(){'),ui.indexOf(' pickingMarkup(){'));
ok(/whole=!!du\.pool\?\.length,pool=whole\?du\.pool/.test(view),'whole pool');
ok(/inDeck=new Set\(whole\?this\.pickedFromDeck\(\)/.test(view),'deck cards from the deck list');
ok(/sort\(\(a,b\)=>inDeck\.has\(b\)-inDeck\.has\(a\)/.test(view),'deck cards first');
ok(/data-pool-type/.test(view)&&/data-pool-search/.test(view)&&/data-pool-status/.test(view)&&/el\.hidden=!show/.test(view),'filters hide tiles');
ok(/if\(!box\.style\.minHeight\)box\.style\.minHeight=box\.offsetHeight\+'px'/.test(view),'keeps its height while filtered');
ok(/this\.dialog\('Your cards'/.test(view),'title');
ok((ui.match(/button\('View cards','view-deck'/g)||[]).length===2&&!/button\('View deck','view-deck'/.test(ui),'both buttons say View cards');
const css=readFileSync(new URL('./web/mobile.css',import.meta.url),'utf8');
ok(/\.draft-pool-view \.cardbtn\.in-deck\{outline:2px solid #bcdff6/.test(css),'pastel-blue deck rim');
for(const l of ['de','es','fr','it','pt','ja','ko','zh','zh-tw','tr','ar']){
 const t=JSON.parse(readFileSync(new URL(`./web/i18n/${l}.json`,import.meta.url),'utf8')).ui;
 for(const k of ['View cards','Your cards','Search cards','Any card','In deck','Not in deck','All','Monster','Spell','Trap','Extra'])ok(t[k],`${l}: ${k}`);
}
console.log('draft pool view dec21: ok');
