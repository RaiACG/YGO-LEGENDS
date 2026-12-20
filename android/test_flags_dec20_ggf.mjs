// Flag 107d2821 (Dec 20): Gate Guardian-F's text names "Sanga of the Thunder" + "Kazejin" + "Suijin" and doesn't forbid
// Fusion Material substitutes, so its script must allow them (user's call: allow, text unchanged).
// Checked on the flag's replay: Polymerization becomes activatable with Mystical Sheep #1 + Sanga + Suijin.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const ours = src('../card-scripts/custom/c190000051.lua');
assert.match(ours, /Fusion\.AddProcMix\(c,true,true,25955164,62340868,98434877\)/, 'substitutes allowed in card-scripts/custom');
const built = JSON.parse(src('./web/scripts.json'));
const entry = Array.isArray(built) ? null : (built['c190000051.lua'] ?? built.scripts?.['c190000051.lua']);
if (entry != null) assert.match(String(entry), /AddProcMix\(c,true,true,/, 'scripts.json rebuilt (run tools/card_scripts.py)');
console.log('test_flags_dec20_ggf: ok');
