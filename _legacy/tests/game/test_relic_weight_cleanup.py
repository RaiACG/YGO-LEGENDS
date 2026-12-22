"""Relic weight cleanup (user, 2026-12-19): a relic in two Deck themes rolls only in the one the Deck fits best, and family
relics stop climbing past x1 with Deck cards. Run: python -B tools/test_relic_weight_cleanup.py"""
import random,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import archetype_relics as a

# theme_owners: highest chance wins; a tie goes to the theme that rolls first (the more specific one).
order=[('narrow',(.30,['sword_and_shield','buckler'],1.2,1)),('wall',(.20,['sword_and_shield','anime_rule'],.8,2)),('tie',(.30,['buckler'],1,2))]
owner=a.theme_owners(order)
assert owner=={'sword_and_shield':'narrow','buckler':'narrow','anime_rule':'wall'},owner
order=[('narrow',(.10,['x'],.4,1)),('wall',(.25,['x'],1,2))]
assert a.theme_owners(order)=={'x':'wall'}

# themed_picks never offers a relic through a theme that lost it: with one theme certain and the other empty of its own
# relics, every pick comes from the winning theme.
real=a.team_theme_chances
a.team_theme_chances=lambda run:{'strong':(1.0,['s1','both'],4,1),'weak':(.9,['both'],1,2)}
w={k:(1.0,1.0,False) for k in ('s1','both','p1','p2')}
for seed in range(200):
 picks=a.themed_picks(['s1','both','p1','p2'],3,{},random.Random(seed),w)
 assert len(picks)<=1 and set(picks)<={'s1','both'},picks
a.team_theme_chances=real

# Family relics: x0.25 with no Deck cards, x1 from the first card on, never more.
assert a.family_weight(0)==a.FAMILY_BASE==.25 and a.family_weight(1)==a.family_weight(30)==1.0
print('PASS relic weight cleanup: strongest theme only, family relics x0.25 / x1')
