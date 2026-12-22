"""Deds' Dec 19 sleeve batches (tools/add_dec19_deds_sleeves.py): every added row has its art, its picture, a rule the
game counts, and its unlock text in the catalog and all 11 languages."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'tools'))
import sleeve_progress as sp
from add_dec19_deds_sleeves import BATCHES, LANGS

by_id = {s['id']: s for s in sp.SLEEVES}
catalog = {r.get('en') for r in json.loads((ROOT / 'data/i18n/catalog.json').read_text(encoding='utf8'))}
tables = {lang: json.loads((ROOT / f'data/i18n/ui/{lang}.json').read_text(encoding='utf8')) for lang in LANGS}
done = 0
for batch, rows in BATCHES.items():
    for sid, file, art, card, text, rule, after in rows:
        if sid not in by_id:
            continue
        s = by_id[sid]
        assert (s['art'], s['text'], s['rule'], s.get('card')) == (art, text, rule, card), sid
        assert (ROOT / f'tools/sleeve-art/cards/{sid}.webp').exists(), sid
        assert (ROOT / f'assets/sleeves/cards/{sid}.jpg').exists(), sid
        assert rule['kind'] == 'duel' or rule['key'] in sp.OPPONENT_KEYS | sp.RUNS_WON_KEYS, sid
        assert text in catalog, text
        for lang, table in tables.items():
            assert table.get(text), (lang, text)
        done += 1
assert done >= 3, done

# Fire Princess: both more than 3,000 in the same duel.
if 'fire-princess' in by_id:
    def feats(lp_gained, burn):
        run = {}
        sp.duel(run, {'events': [{'kind': 'sleeve_metrics', 'lpGained': lp_gained, 'effectDamage': burn}], 'lp': 8000}, True, {})
        return 'fire-princess' in run.get('sleeve_feats', [])
    assert feats(3001, 3001) and feats(9000, 3500)
    assert not feats(3000, 9000) and not feats(9000, 3000) and not feats(0, 0)
print('PASS Deds Dec 19 sleeves:', done)
