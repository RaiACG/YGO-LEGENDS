// Dec 20 (Deds, Discord Dec 18; user, Dec 19: yes): relic effects on a Normal Monster whose grant marks were not found
// name the relic whose "You can" part fits the effect's name, and never show the monster's flavor text as an effect.
import assert from 'node:assert/strict';
import {effectChoices} from '../../android/web/effect-chooser.js';
const flavor='A monstrous creature whose body is lined with cannons that never miss their targets.';
const relics=[{key:'living_monolith',name:'Living Monolith',text:'Once per turn, you can change 1 monster you control to face-down Defense Position (Set).'},
 {key:'atk_swap',name:'Mirror Stance',text:'Once per turn: You can change a monster\'s ATK/DEF to their original values swapped.'}];
const said={1:'Set',2:'Change ATK/DEF',3:'Effect'};
const ctx={code:1,name:()=>'Cannon Monster',text:()=>flavor,spellTrap:()=>false,describe:d=>said[d]||'',isSystem:()=>false,hasCard:()=>true,script:()=>'',randomized:()=>false,relics,granted:()=>[]};
const out=effectChoices([{description:1},{description:2},{description:3}],ctx);
console.log(out);
assert.equal(out[0].source,'Living Monolith');assert.equal(out[1].source,'Mirror Stance');
assert.ok(out.every(x=>!x.text.includes('monstrous creature')),'no flavor text as an effect');
console.log('PASS effect chooser on a Normal Monster: relic effects name their relic, no flavor text');
