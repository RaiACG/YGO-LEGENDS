// Discord Dec 20 (Nori in Draft, Rhythm in solo runs): in the Deck + Collection split, sorted by Newest, adding one copy
// of a stacked card made the rest of the stack jump to its next copy's place. steadyStackOrder keeps a stack where the
// card's first copy is in the whole order, in both panes.
import assert from 'node:assert/strict';
import {groupStacks,steadyStackOrder} from './web/deck-stacks.js';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};
// Pool: index = when the card was got. Blue-Eyes (7) got at 1, 4 and 9; others once.
const run={pool:[100,7,200,300,7,400,500,600,700,7]};
const newest=run.pool.map((_,i)=>i).reverse();// the Newest sort: 9,8,...,0
const panes=selected=>{const inDeck=new Set(selected),deck=newest.filter(i=>inDeck.has(i)),rest=newest.filter(i=>!inDeck.has(i));
 const old=groupStacks(rest,run,selected).order,steady=groupStacks(steadyStackOrder(rest,newest,run),run,selected).order;
 return {old,steady,deck:groupStacks(steadyStackOrder(deck,newest,run),run,selected).order}};
const before=panes([]);
ok(before.steady[0]===9,'Blue-Eyes (newest copy 9) is the first tile before any tap');
const after=panes([9]);// the tile adds its first copy still out: 9
ok(after.old[0]===8&&after.old.indexOf(4)===4,'the old grouping moved the stack down to copy 4\'s place (the bug)');
ok(after.steady[0]===4,`the stack stays first in the Collection pane (got ${after.steady.join(',')})`);
ok(after.steady.slice(1).join(',')===before.steady.slice(1).join(','),'every other tile keeps its place');
ok(after.deck.join(',')==='9','the added copy is in the Deck pane');
const two=panes([9,4]);
ok(two.steady[0]===1&&two.deck[0]===9,'a second copy keeps both stacks in place');
// The deck pane: a stack also stays put there when its newest copy goes in after an older one.
const late=panes([1]),later=panes([1,9]);
ok(late.deck[0]===1&&later.deck[0]===9&&later.deck.length===1,'the Deck pane stack sits where the card is in the whole order');
// Same indices out as in, copies together, misprinted copies kept apart.
const mod={pool:[7,7,7,8],card_mods:{1:{atk:100}}},all=[3,2,1,0],pane=[2,1,0];
const s=steadyStackOrder(pane,all,mod);
ok(s.length===3&&new Set(s).size===3&&s.every(i=>pane.includes(i)),'the result holds exactly the pane\'s cards');
ok(groupStacks(s,mod,[]).order.length===2,'a misprinted copy keeps its own tile');
ok(steadyStackOrder([5,6],[6],run).join(',')==='6,5','cards missing from the order are kept at the end');
console.log(`PASS deck stacks steady Dec 20: ${checks} checks`);
