"""Relic texts changed for the Discord "Said I'd fix" list of 2026-12-19 (relic group), in every game language, plus their
catalog rows. Never overwrites an existing translation. The English keys are read from the relic modules.
 #2  Chaos Orb, Four Elements, Cyclone Crown: "ATK" becomes "ATK/DEF" (each language's own ATK/DEF wording, as Maelstrom's).
Pass a folder to write into another copy of data/i18n."""
import json, re, runpy, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / 'tools/safe_write.py'))['install']()
import relic_fusions, relics_dec9
LANGS = ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh', 'zh-tw', 'ar', 'tr']
# ATK -> ATK/DEF, first occurrence, per language (the wording each one uses for Maelstrom's "400 ATK/DEF").
ATK_DEF = {'de': (' ATK', ' ATK/DEF'), 'es': (' ATK', ' ATK/DEF'), 'fr': (' ATK', ' ATK/DEF'), 'it': (' ATK', ' ATK/DEF'),
           'pt': ('de ATK', 'de ATK/DEF'), 'ja': ('攻撃力は', '攻撃力・守備力は'), 'ko': ('공격력은', '공격력 / 수비력은'),
           'zh': ('攻击力上升', '攻击力·守备力上升'), 'zh-tw': ('攻擊力上升', '攻擊力·守備力上升'), 'ar': ('هجوم', 'هجوم/دفاع'), 'tr': ('SLD', 'SLD/SVN')}


def text(rows, key):
    return next(t for k, _, t, *_ in rows if k == key)


def main(base=ROOT / 'data/i18n'):
    base = Path(base)
    atk = [text(relic_fusions.FUSED, 'chaos_orb'), text(relic_fusions.FUSED, 'four_elements'), text(relics_dec9.FUSED, 'cyclone_crown')]
    pairs = [(t, t.replace('ATK/DEF', 'ATK', 1)) for t in atk]
    added = []
    for lang in LANGS:
        path = base / f'ui/{lang}.json'
        table = json.loads(path.read_text(encoding='utf-8-sig'))
        changed = False
        for new, old in pairs:
            if new in table or old not in table:
                continue
            a, b = ATK_DEF[lang]
            assert a in table[old], (lang, old)
            table[new] = table[old].replace(a, b, 1)
            changed = True
            added.append((lang, new[:30]))
        if changed:
            path.write_text(json.dumps(table, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    path = base / 'catalog.json'
    rows = json.loads(path.read_text(encoding='utf-8-sig'))
    have = {(r['group'], r['en']) for r in rows}
    keys = {'chaos_orb': atk[0], 'four_elements': atk[1], 'cyclone_crown': atk[2]}
    new_rows = [{'group': 'relic', 'en': re.sub(r'\s+', ' ', t).strip(), 'kind': 'exact', 'ctx': f'relic effect ({k})'} for k, t in keys.items()
                if ('relic', re.sub(r'\s+', ' ', t).strip()) not in have]
    if new_rows:
        rows += new_rows
        path.write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    print(f'{len(added)} translations, {len(new_rows)} catalog rows')


if __name__ == '__main__':
    main(*sys.argv[1:])
