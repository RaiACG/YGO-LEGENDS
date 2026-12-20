"""Zombie's Bargain is out of the online PvP relic pool (Virus, Discord 2026-12-20: +800 ATK and "You cannot gain LP"
made Draft matches unwinnable; the user: "will ban from that pool"). Solo runs keep it.
Usage: python -B tools/test_draft_pvp_ban_dec20.py"""
import sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
import draft_relics,content,approved_relics

KEY='cursed_zombies_bargain'
assert KEY in content.ARTIFACTS and KEY not in approved_relics.REMOVED,'Zombie\'s Bargain is still a solo relic'
assert KEY in draft_relics.PVP_BANNED
assert KEY not in draft_relics.eligible(),'Draft must not offer it'
offered=[r['key'] for r in json.loads((ROOT/'multiplayer/cloudflare/draft-relics.json').read_text(encoding='utf-8'))]
assert KEY not in offered,'The rooms Worker\'s draft-relics.json must not list it'
# The Worker's list is draft_relics.offers(): nothing else went missing with it.
assert set(offered)<=set(draft_relics.eligible())|{KEY},sorted(set(offered)-set(draft_relics.eligible()))
print('PASS Zombie\'s Bargain is out of the Draft relic pool and still a solo relic')
