# Asset and data sources

Existing artwork is used. Anubis’s background removal and square portrait crop were prepared with an image-editing tool at the user’s request. Yu-Gi-Oh! artwork, characters and music belong to their respective rights holders. This folder is for a private experimental fan project.

- Existing browser-version cached assets were reused.
- Card images and booster packaging: YGOPRODeck, https://ygoprodeck.com/api-guide/ . Some booster packaging URLs come from the YGOJSON set metadata.
- English/Japanese card and set metadata: YGOJSON, https://github.com/iconmaster5326/YGOJSON . Four incomplete Japanese set tables are supplemented from YGOPRODeck set checklists.
- Character portraits: Konami Duel Links official character assets, https://www.konami.com/yugioh/duel_links/en/ .
- Artifact icons are crops of existing card illustrations.
- Opponent card quantities: World Championship Tournament 2004 opponent FAQ, https://gamefaqs.gamespot.com/gba/919562-yu-gi-oh-world-championship-tournament-2004/faqs/28716 . Factual card/count records are stored in assets/data/opponents.json with per-deck provenance. Typographical errors and historic card names are normalized; Joey's 41 listed cards are retained despite the guide's 40-card heading. Early opponents after the practice duel use those records directly.
- Music: Yu-Gi-Oh! Forbidden Memories (1999), Title and Preliminaries tracks, from the game soundtrack archive at https://downloads.khinsider.com/game-soundtracks/album/yu-gi-oh-forbidden-memories-1999-gamerip . Files are cached in assets/music and copied to the native client's BGM folders. Original bundled BGM is preserved under runtime/sound/original-bgm.
- Native UI, icon, textures and sound effects: EDOPro, https://github.com/edo9300/edopro . Existing upstream notices, including runtime/textures/CREDITS.md.txt and licenses, are retained. Modified source is included in edopro-source.

- Shop background: the anime interior frame supplied directly by the user (shop-background.png), used unchanged as the scene background.

- Character selection background: the Seal of Orichalcos image supplied directly by the user (character-select-background.png). Locked portraits are grayscaled only at render time.

- Advanced opponent deck quantities: World Championship 2005 (7 Trials to Glory) FAQ, https://gamefaqs.gamespot.com/gba/925904-yu-gi-oh-7-trials-to-glory-world-championship-tournament/faqs/46689 . Six factual card/count lists with source provenance are stored in assets/data/expert-opponents.json; listed quantities are preserved, including documented deck oddities.

Additional original-series character portraits: Aigami, Sera, Scud and Ryou from the official Konami Duel Links gallery (`https://www.konami.com/yugioh/duel_links/en/series/images/character/dsod06.png`, `dsod07.png`, `dsod09.png`, `dsod15.png`). Dartz: `https://www.pngfind.com/pngs/m/675-6751212_villains-wiki-yu-gi-oh-duel-monsters-dartz.png`; Rafael: `https://image.pngaaa.com/212/2801212-middle.png`. Menu artwork and all token variants reuse card database artwork (YGOPRODeck). Copyright remains with the original owners. No AI-generated images.

Transparent replacement portraits: Dartz original download https://www.pngfind.com/pngs/b/675-6751212_duel-disk-png.png ; Rafael https://static.zerochan.net/Rafael.full.2503090.png (https://www.zerochan.net/2503090). Original alpha channels retained, no generated imagery.
Opponent difficulty adaptations: assets/data/opponent-tiers.json retains each NPC list source. Optional champion: Masatoshi Togawa 2004 main and Fusion Deck, Jason Grabher-Meyer event report, http://kperovic.com/metagame/yugiohb707.html?ArticleId=288 . Modern EDOPro scripts/errata apply.

September 2026 replacements: PaniK and Shadi portraits from official yugioh.com character profiles (uploads1.yugioh.com/character/145/detail/detail/panik-lrg.png; uploads4.yugioh.com/character/15/detail/detail/shadi-l.png). Anubis movie still: https://i.pinimg.com/originals/d4/f9/ed/d4f9ed042c13355da60349248c9efb69.png . Copyright Konami / respective movie rights holders.

October 2026 tier-exclusive opponents: 23 portraits prepared from existing anime stills and monster card artwork, with imagegen background removal and square framing. Per-portrait source URLs are recorded in `opponents/sources.json`. Copyright remains with the original Yu-Gi-Oh! rights holders.

End-of-run share card textures (`ui/run-card-stone.jpg`, `ui/run-card-cracks.jpg`): cropped and relit from Poly Haven "Grey Plaster 02" by Rob Tuytel (https://polyhaven.com/a/grey_plaster_02) and "Cracked Concrete" (https://polyhaven.com/a/cracked_concrete), both CC0.

Share card fallback font (`fonts/BebasNeue-Regular.ttf`, used where Impact is missing, e.g. Android): Bebas Neue 2.000, Copyright 2019 The Bebas Neue Project Authors (https://github.com/dharmatype/Bebas-Neue), licensed under the SIL Open Font License 1.1 (https://scripts.sil.org/OFL). The file is unmodified and carries the notice in its name table.

Controller button icons (`pad/`, Nov 2026): Kenney "Input Prompts" 1.5A, https://kenney.nl/assets/input-prompts , CC0. Twenty Xbox Series and PlayStation vector icons copied unchanged; the pack licence is kept as `pad/LICENSE-kenney-input-prompts.txt`. The four trigger icons (`xbox-lt`, `xbox-rt`, `ps-lt`, `ps-rt`, Dec 2026) are not from the pack: they were drawn for this game in the same look.

Pixel Art look font (`fonts/DotGothic16-Regular.ttf`, Nov 2026): DotGothic16 by Fontworks Inc., Copyright 2020 The DotGothic16 Project Authors (https://github.com/fontworks-fonts/DotGothic16), from Google Fonts (https://github.com/google/fonts/tree/main/ofl/dotgothic16), unmodified. Licensed under the SIL Open Font License 1.1; the licence is kept unchanged as `fonts/DotGothic16-OFL.txt`. The Pixel Art look draws everything else (stepped frames, shadows, pixelated art and icons) in CSS and at run time; no other assets were added.

Arabic interface and card-text fonts (`fonts/NotoSansArabic-*.woff2`, `fonts/NotoNaskhArabic-*.woff2`, 2026): Noto Sans Arabic and Noto Naskh Arabic by the Noto Project Authors, from Google Fonts (https://github.com/google/fonts/tree/main/ofl/notosansarabic and https://github.com/google/fonts/tree/main/ofl/notonaskharabic). Licensed under the SIL Open Font License 1.1; the licences are kept as `fonts/NotoSansArabic-OFL.txt` and `fonts/NotoNaskhArabic-OFL.txt`.

Arabic language (Dec 2026): contributed by yahyaayman111 (https://github.com/yahyaayman111, pull request #6). Arabic card names and effect text (2026): translated from the public Arab-Duelists card pages, https://arab-duelists.com/ . Only the translated text is used; the card scans remain the project's English prints and are not replaced. Card names, characters and artwork remain the property of their respective rights holders.

Easy run card flowers (`ui/flower-cherry-blossom.svg`, `ui/flower-blossom.svg`, Dec 2026): "Cherry blossom" and "Blossom" Color SVGs from Microsoft Fluent Emoji (https://github.com/microsoft/fluentui-emoji), MIT License, Copyright (c) Microsoft Corporation. Copied unchanged; the licence is kept as `ui/FLUENT-EMOJI-LICENSE.txt`.

Godot client (`android/godot/art`, Dec 2026): `heroes/` holds the artworks of the decks' main monsters, cropped from the card scans above, enlarged with Real-ESRGAN (https://github.com/xinntao/Real-ESRGAN, BSD 3-Clause) and outlined with IS-Net (https://github.com/xuebinqin/DIS and https://github.com/SkyTNT/anime-segmentation, Apache 2.0); `figures/` holds the outlined monsters that move in their cards, made the same way, mostly without enlarging (30397786 is traced by hand), and `behind/` the backgrounds continued behind them (`tools/godot/card_layers.py`). The artworks remain the property of their rights holders. `particles/`: twelve pictures copied unchanged from Kenney's Particle Pack 1.1 (https://kenney.nl/assets/particle-pack), CC0; its licence is kept beside them. Fonts: Cinzel and Saira Semi Condensed, SIL Open Font License 1.1, with their licences beside them.

Opponents' deck plans (`android/web/src/ai/pilots/`): converted to JavaScript from YGO Omega's AI scripts by Duelists Unite, https://gitlab.com/duelists-unite/YGOAIScripts , MIT licence (`android/web/src/ai/pilots/LICENSE`).

Booster pictures, December 2026: the existing pictures, enlarged with Real-ESRGAN (https://github.com/xinntao/Real-ESRGAN).

Veiled Court arena (`android/godot/art/court/`): "Gothic Statue", "Lion Head", "Rock Moss Set 01", "Fern 02", "Seaworn Stone Tiles", "Aerial Grass Rock", "Marble Rock 01" and the sky "Citrus Orchard (Pure Sky)" from Poly Haven (https://polyhaven.com), CC0 1.0, fetched and graded by `tools/godot/court_assets.py`. The table is the game's own (`tools/godot/court_table.py`), with the veins of "Marble Rock 01".

Sounds of the duel's animations (`android/godot/sound/*.ogg`): mixed by `tools/godot/mix_sounds.py` from recordings that their packages state to be CC0 1.0: game-sound-effects 0.2.5 (sounds by Kenney, https://kenney.nl , and authors on OpenGameArt and Freesound) and @fastmotion/sfx 0.7.0 (SFX Kit by Wyzowl).

Ambience of the arenas (`android/godot/sound/ambience_*.ogg`): composed by `tools/godot/compose_ambience.py`, the game's own.

Music of the Godot app (`android/godot/sound/music_*.ogg`): the game's own, composed in `tools/godot/music_scores.py` and played by `tools/godot/compose_music.py` with the sound font MuseScore_General by S. Christian Collins (MIT licence, parts CC0), based on Fluid (R3) by Frank Wen.
