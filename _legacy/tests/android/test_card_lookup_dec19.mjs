// Card lookup (user, Dec 19, option D): which packs hold a card (by name, like campaign.print_identity), the Millennium
// Puzzles last, and the wiring: the shop button beside BUY, the header button on the run screens, the K hotkey, Back
// closing the panel, and the card window's Where to Find tab.
import assert from 'node:assert/strict';
import fs from 'node:fs';
Object.assign(globalThis,{window:globalThis,Audio:class{},addEventListener(){},innerHeight:800,
 document:{hidden:false,addEventListener(){},removeEventListener(){},querySelector(){return null},querySelectorAll(){return []},documentElement:{dataset:{}}},location:{search:''},
 localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
const L=await import('./web/card-lookup.js');
const content=JSON.parse(fs.readFileSync(new URL('./web/content.json',import.meta.url),'utf8'));
const byId=new Map(content.cards.map(c=>[c.id,c])),card=id=>byId.get(Number(id));

// Ra: the four Draft packs that hold it and Heaven's Wrath, then the two Millennium Puzzles.
const ra=card(10000010),packs=L.packsHolding(ra,content.cards,content.packs,card);
for(const id of ['DRAFT-YAMI-YUGI','DRAFT-MARIK-ISHTAR','DRAFT-ODION','DRAFT-YAMI-MARIK','CUSTOM-HEAVENS-WRATH','WC4-22','WC4-23'])assert.ok(packs.includes(id),'Ra is in '+id);
assert.deepEqual(packs.slice(-2),['WC4-22','WC4-23'],'Millennium Puzzles come last');
// Every pack the index names really holds a card of that name.
for(const id of packs){const p=content.packs.find(x=>x.id===id);assert.ok([...p.common,...p.rare].some(x=>card(x)?.name===ra.name),id)}
// A card no pack holds gets an empty list, not an error.
assert.deepEqual(L.packsHolding({name:'No Such Card'},content.cards,content.packs,card),[]);

const mobile=fs.readFileSync(new URL('./web/mobile.js',import.meta.url),'utf8');
assert.match(mobile,/lookupButton\('shop-lookup'\)/,'the shop counter has the lookup button (beside BUY in portrait)');
assert.match(mobile,/lookupOnScreen\(\)\?lookupButton\('header-lookup/,'run screens show it in the header');
assert.match(mobile,/'card\.lookup':/,'the K hotkey opens it');
assert.match(mobile,/dialog\.card-lookup\[open\]'\)\)\{/,'Android Back closes the panel before leaving the screen');
// Since 62fd5561 (Dec 20) every card window but the tutorial's has Where to Find, so the lookup needs no special case.
assert.match(mobile,/import \{openCardLookup,cardLookupOpen,lookupButton\} from '\.\/card-lookup\.js'/,'the lookup is wired into the game');
const keys=fs.readFileSync(new URL('./web/hotkeys.js',import.meta.url),'utf8');
assert.match(keys,/id:'card\.lookup'.*keys:\['k'\]/);
const css=fs.readFileSync(new URL('./web/mobile.css',import.meta.url),'utf8');
assert.match(css,/\.shop-counter \.shop-lookup\{display:none\}/,'landscape shops use the header button');
assert.doesNotMatch(css.slice(css.indexOf('/* Card lookup')),/#(?:f[0-9a-f]c|ffd|e[0-9a-f]b[0-9a-f]{3}|d4af37|ffc)/i,'no gold in the panel');
console.log('card lookup dec19: ok');
