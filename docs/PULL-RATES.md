# Pull rates of the real sets

Malchior asked on Discord for the real packs to use their real pull rates. User, Dec 19: "look up real pull rates for the real packs (all of the real packs) and incorporate them 1 to 1 in this game".

## Game rates (since Dec 21)

0.2.65 used the real rates below 1 to 1. On Dec 21 the user first softened them: rare cards "should still be less frequent than common cards but they should appear more than in irl pack pulls". That gave Super 1:3.5, Ultra 1:7 and Secret 1:15. Later that day the user asked for more: "make it even more likely to pull good cards ... Super: 1 in 3, Ultra: 1 in 5, Secret: 1 in 10". Every card keeps its rarity. Only the rare slot's odds change:

| Packs                          | Rare  | Super Rare  | Ultra Rare | Secret Rare | Ultimate Rare |
| ------------------------------ | ----- | ----------- | ---------- | ----------- | ------------- |
| EN-LOB to EN-AST (11 sets)     | 36.7% | 1:3 (33.3%) | 1:5 (20%)  | 1:10 (10%)  | n/a           |
| EN-SOD, EN-RDS, EN-FET         | 36.7% | 1:3 (33.3%) | 1:5 (20%)  | n/a         | 1:10 (10%)    |
| JP-BE2, JP-EE2, EN-DB1, EN-DR1 | 46.7% | 1:3 (33.3%) | 1:5 (20%)  | n/a         | n/a           |

In every set, each rarity comes up less often than the one below it: Common (8 of 9 cards) > Rare > Super > Ultra > Secret/Ultimate. The real Ultimate Rare (about 1:12) was more common than the real Ultra Rare (1:24), so the game makes it the rarest instead. Compared with real packs, 10 LOB-era packs hold about 6.3 Super-or-better cards instead of 3.75, 3 Ultra-or-better instead of 1.25, and 1 Secret Rare instead of 0.42.

`pull_rates` in `assets/data/packs.json` holds the game rates. `pull_rates_source` and the table under "Real rates" below keep the real ones. `tools/test_pull_rates_dec20.py` checks the order and the rates.

## How the game uses them

A booster in the game has 9 cards: 1 rare slot, up to 3 Normal Monsters, and Commons. That stays the same for every pack.

A real set's pack has `pull_rates` in `assets/data/packs.json`, for example `{"Super Rare": 3, "Ultra Rare": 5, "Secret Rare": 10}`. Its rare slot works like this:

1. The game rolls the rarity first. Each listed rarity comes up in 1 of N packs. A Rare comes up in the rest.
2. Then it picks a card printed at that rarity in that set (`rarities` in `assets/data/packs.json`), with the usual card weights.

Some special cases:

- A card printed at two rarities in the set (for example Rare and Ultimate Rare) can come from either roll.
- A card the game moved into the rare list that was printed as a Common counts as a Rare.
- If none of a rarity's cards can drop (locked cards), the other rarities share its chance.

The code is `card_rarity.premium_weights` and `choose_premium`. `campaign_expansion.open_pack`, `pack_odds.inspect_pack` (the odds shown in the game) and `openBooster` in `multiplayer/cloudflare/draft-pool.mjs` (Draft) all use it.

The game's own packs (character packs, Custom packs, the Millennium Puzzle packs) do not use real pull rates and stay as they were.

## Ultra Rares of Master Duel (Dec 25)

Cards that are Ultra Rare in Master Duel have an artwork that moves, and the user found that runs gave them out "like water": 72% of the last era's packs held one. `card_rarity.pack_weights` now gives them the same small share of the draws of every pack (`ULTRA_RARE_SHARES`): it lowers rich packs and raises poor ones, so that about one in seven packs holds one, and shops stock them a quarter as often (`stock_weight`). `assets/data/ultra-rares.json` lists them.

## Real rates (used 1 to 1 in 0.2.65 only)

| Packs                                                                                  | Real pack                             | Rare slot | Super Rare | Ultra Rare | Secret Rare              | Ultimate Rare | Basis                                                                                                                                                                      |
| -------------------------------------------------------------------------------------- | ------------------------------------- | --------- | ---------- | ---------- | ------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EN-LOB, EN-MRD, EN-MRL, EN-PSV, EN-LON, EN-LOD, EN-PGD, EN-MFC, EN-DCR, EN-IOC, EN-AST | 9 cards: 8 Commons + 1 Rare or better | always    | 1:4        | 1:12       | 1:24                     | n/a           | Yugipedia, Core Booster pull-rate table                                                                                                                                    |
| EN-SOD, EN-RDS, EN-FET                                                                 | 9 cards: 8 Commons + 1 Rare or better | always    | 1:4        | 1:24       | n/a (none in these sets) | about 1:12    | SR: Core Booster table. UR: Yugipedia, Ultra Rare page, and a 2005 forum quote of the pack back. Ultimate Rare: player box reports (about 2 per 24-pack box), not official |
| JP-BE2, JP-EE2                                                                         | 12 cards + Tip Card                   | always    | 1:4        | 1:8        | n/a                      | n/a           | 2005 Japanese box analysis (fan data, not official). The author marked the EE2 numbers as a prediction                                                                     |
| EN-DB1, EN-DR1                                                                         | 12 cards + Tip Card                   | always    | 1:4        | 1:8        | n/a                      | n/a           | Not published. Taken from the Japanese twin series Beginner's / Expert Edition (inferred)                                                                                  |

A Rare fills the rest of the slot. For example, LOB-era packs have a Rare in 5 of 8.

Where sources disagree:

- **Super Rare:** Yugipedia's Core Booster table gives 1:4. The Fandom wiki gives 1:5, uncited. A 2005 forum post quotes the pack backs as 1:6.
- **Secret Rare:** Yugipedia's table gives 1:24. The Fandom wiki and Yugipedia's Secret Rare page say 1:31 for "older" sets, uncited.

The game uses Yugipedia's table for both.

In BE2/EE2, a real Super Rare comes on top of the Rare. The game has one rare slot, so a Super Rare takes the Rare's place.

## Not changed (real odds not documented)

| Packs                                                                                                  | Why                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JP-SM, JP-LN, JP-SC, JP-MA, JP-PH (OCG Series 2), JP-301 to JP-309 (Series 3), JP-BC, JP-DL1 to JP-DL5 | Real 5-card packs with no guaranteed Rare. Most real packs were 5 Commons. Yugipedia says these OCG rarity ratios "are currently not fully documented". Player recollections say about 3 Rares, 2 Super Rares and 1 Ultra Rare per 30-pack box, with no rate for Secret, Ultimate or Parallel. Copying that 1 to 1 would take the rare slot away from about 24 of 30 packs, so it needs the user's call. |
| EN-TP4                                                                                                 | Tournament Pack 4 is a 3-card pack. Its odds were not found.                                                                                                                                                                                                                                                                                                                                             |
| JP-PP7                                                                                                 | The real Premium Pack 7 has fixed contents (every pack is the whole 8-card set). The game's PP7 is a much larger collection, so there are no pack odds to copy.                                                                                                                                                                                                                                          |
| JP-LEC                                                                                                 | Not a booster. It has no pack odds.                                                                                                                                                                                                                                                                                                                                                                      |

## Sources

- Yugipedia (read through its MediaWiki API): Core Booster (pull-rate table), Ultra Rare, Super Rare, Secret Rare, Ultimate Rare, Ultra Parallel Rare, Premium Pack, Tournament Pack, and every set page above, e.g. https://yugipedia.com/wiki/Core_Booster and https://yugipedia.com/wiki/Legend_of_Blue_Eyes_White_Dragon
- Yu-Gi-Oh! Fandom wiki: https://yugioh.fandom.com/wiki/Booster_Pack
- 2005 forum thread with pack-back ratios and Ultimate Rare box counts: https://www.cogonline.net/threads/for-anyone-who-has-bought-a-box-of-boosters.40797/
- 2005 Japanese analysis of Series 4 and Beginner's / Expert Edition boxes: https://protan.michikusa.jp/c_pack.html
- Early OCG rarity history: https://psixoss.exblog.jp/24046439/
- OCG Series 2 box recollections: https://www.torecolo.jp/shop/t/t6164/
