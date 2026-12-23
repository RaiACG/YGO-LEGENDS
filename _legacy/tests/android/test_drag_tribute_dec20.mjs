// Drop a Tribute Summon on your own monster to Tribute it (hand-drag.js dropTribute, user 2026-12-20).
import assert from 'node:assert/strict';
import {dropTribute,legalZones} from './web/hand-drag.js';

const M={SELECT_TRIBUTE:20,SELECT_PLACE:18,SELECT_CARD:15},L={HAND:2,MZONE:4,SZONE:8};
const mon=(seq,extra={})=>({controller:0,location:L.MZONE,sequence:seq,code:1000+seq,...extra});
const tribute=(min,max,selects)=>({player:0,type:M.SELECT_TRIBUTE,min,max,selects});
const on=seq=>({location:L.MZONE,sequence:seq,x:0,y:0});

// 1 Tribute (Level 5/6): the dropped-on monster pays it alone, so the drop answers the prompt.
assert.deepEqual(dropTribute(tribute(1,1,[mon(0),mon(2)]),on(2),{M,L}),{index:1,complete:true});
// 2 Tributes (Level 7+): it is only pre-selected; the player picks the other.
assert.deepEqual(dropTribute(tribute(2,2,[mon(0),mon(1),mon(3)]),on(3),{M,L}),{index:2,complete:false});
// A monster that counts as 2 Tributes pays a 2-Tribute Summon alone.
assert.deepEqual(dropTribute(tribute(2,2,[mon(0),mon(1,{release_param:2})]),on(1),{M,L}),{index:1,complete:true});
// Ra-style 3 Tributes: pre-selected only.
assert.equal(dropTribute(tribute(3,3,[mon(0),mon(1),mon(2)]),on(0),{M,L}).complete,false);

// The monster there cannot be Tributed (not listed by the core): nothing changes.
assert.equal(dropTribute(tribute(1,1,[mon(0)]),on(2),{M,L}),null);
// Dropped between zones or on an empty/other place: nothing.
assert.equal(dropTribute(tribute(1,1,[mon(0)]),{location:undefined,sequence:undefined,x:5,y:5},{M,L}),null);
assert.equal(dropTribute(tribute(1,1,[mon(0)]),{location:L.SZONE,sequence:0},{M,L}),null);
assert.equal(dropTribute(tribute(1,1,[mon(0)]),null,{M,L}),null);
// The opponent's monster in the same column is never the one dropped on.
assert.equal(dropTribute(tribute(1,1,[{...mon(2),controller:1}]),on(2),{M,L}),null);
// Only Tribute prompts, only the player's own.
assert.equal(dropTribute({...tribute(1,1,[mon(2)]),type:M.SELECT_CARD},on(2),{M,L}),null);
assert.equal(dropTribute({...tribute(1,1,[mon(2)]),player:1},on(2),{M,L}),null);

// Occupied Monster Zones still light up for a Level 5+ monster, and not for a Level 4.
const zones=[{location:L.MZONE,sequence:0,empty:false},{location:L.MZONE,sequence:1,empty:true}];
assert.equal(legalZones(zones,{type:1,level:5},{L}).length,2);
assert.deepEqual(legalZones(zones,{type:1,level:4},{L}).map(z=>z.sequence),[1]);

console.log('drag tribute: ok');
