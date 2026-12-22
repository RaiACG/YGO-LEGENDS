// Shiny popup after a duel (user, Dec 22): which card the window shows, and that it shows once per duel.
// The roll itself (storage.roll_shiny at "begin") never picks a card that is already shiny; run with
// runtime/ai/node.exe android/test_shiny_popup_dec22.mjs
import assert from 'node:assert/strict';
import {duelShiny,showShinyPopup} from './web/shiny-cards.js';

const seen=new Set();
// No roll this duel: no window.
assert.equal(duelShiny(undefined,seen),0);
assert.equal(duelShiny({seed:5},seen),0);
assert.equal(duelShiny({seed:5,new_shiny:null},seen),0);
assert.equal(duelShiny({seed:5,new_shiny:'abc'},seen),0);
assert.equal(duelShiny({seed:5,new_shiny:-3},seen),0);
// A card rolled at duel start (kept on run.mobile_duel until "finish"): shown once, as a number.
assert.equal(duelShiny({seed:7,new_shiny:'89631139'},seen),89631139);
assert.equal(duelShiny({seed:7,new_shiny:89631139},seen),0,'the same duel never shows it twice');
// A later duel that rolls another card shows that one.
assert.equal(duelShiny({seed:8,new_shiny:46986414},seen),46986414);
// Without a DOM (or a code) nothing is opened.
assert.equal(showShinyPopup({code:46986414,name:'Dark Magician',src:'x.jpg'}),null);
assert.equal(showShinyPopup({}),null);

// The roll: storage.roll_shiny skips cards that are already shiny (checked in Python).
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const py=`
import random, storage
class R:
    def __init__(self): self.n=0
    def random(self): return 0.0
    def choice(self, pool): return pool[0]
p={'shiny_cards':[111]}
assert storage.roll_shiny(p,[111,222],R())==222, 'an already shiny card is never rolled again'
assert storage.roll_shiny(p,[111,222],R()) is None, 'nothing left to roll'
class Miss(R):
    def random(self): return 0.99
assert storage.roll_shiny({'shiny_cards':[]},[333],Miss()) is None
print('ok')
`;
const out=execFileSync(path.join(root,'python/python.exe'),['-B','-c',py],{cwd:root,encoding:'utf8'});
assert.equal(out.trim(),'ok');
console.log('shiny popup dec22: all checks passed');
