# The Godot duel screen

A test app: the duel table drawn by Godot 4.7, while the game's own rules engine and CPU
(`android/web/src/duel-link/duel-host.js`) run behind it. Both talk JSON over a local connection on the same device; the messages
are listed at the top of `duel-host.js`. The look is inspired by Master Duel and YGO Omega, with original artwork, shaders
and sounds. Its size and controls are made for iPhone Duo, inside and outside.

Try it on a computer: open this folder in Godot 4.7, press Play, and start the rules engine from the project root:

    node tools/godot/duel_host.mjs

`--safe=left,top,right,bottom` after `--` on Godot's command line tries out a display's margins.

Cards whose artwork breaks out of its frame (Over-Frame) come with the app: `art/overframe/<card id>.jpg`, from
`tools/godot/overframe_cards.py`. So do
cards whose scan shows an artwork altered outside Japan: `art/original/<card id>.jpg`, from `tools/original_artworks.py`.

The iPhone app: `.github/workflows/ios-ipa.yml` with "duel_screen" on. It runs `tools/godot/ios/fetch_godot.sh`,
`tools/godot/pack_app.sh` and, on a Mac, `tools/godot/ios/build_app.sh`; there a hidden web view
(`tools/godot/ios/DuelEngine.mm`) runs the rules engine. `--autoplay` after `--` makes the app play by itself, for tests.

`.github/workflows/film-duel.yml` films made-up moments of a duel (`tools/godot/film/film_duel.gd`) on a Mac with a graphics
chip, to judge the animations in motion. It runs when either file changes, and its videos are the release `film-N`.

| Script                                             | What it does                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------------- |
| `main.gd`                                          | Connects everything; turns taps into answers                                    |
| `link.gd`                                          | The connection to the rules engine                                              |
| `board.gd`                                         | Cards on the table; plays what happened, then matches the engine's board        |
| `screens.gd`                                       | Title, the decks face to face, gallery, settings, pause, result                 |
| `home.gd`, `menu_tile.gd`                          | The main menu; its tiles, whose monsters step out of them                       |
| `deck_picker.gd`, `portrait.gd`                    | Choosing a deck or an opponent; a framed artwork                                |
| `free_duel.gd`                                     | The page of a free duel: the player's deck against the opponent's               |
| `deck_builder.gd`, `choice_sheet.gd`               | Building a deck from every card of the game; choosing a filter                  |
| `deck_book.gd`                                     | The decks the player built, kept on the device                                  |
| `showcase.gd`                                      | The large monster behind the menus; the gallery's turning foil card             |
| `profile.gd`                                       | The deck in use, duels won and lost, the player's level                         |
| `settings.gd`                                      | What the player set, kept on the device                                         |
| `hud.gd`                                           | Life Points, phases, card panel, questions                                      |
| `summon_gate.gd`, `monster_reveal.gd`              | The full-screen scenes of a summon: its gate, then the monster                  |
| `level_stars.gd`                                   | The stars that count a summoned ace's level                                     |
| `material_sum.gd`                                  | Counts along while materials must add up to a Level                             |
| `phase_banner.gd`, `flying_word.gd`                | The bands of turns and phases; CHAIN and RESOLVE letter by letter               |
| `director.gd`                                      | Stages great moments: camera, hands, quiet, the stop of a blow                  |
| `duel_camera.gd`                                   | Frames the field on any display; moves in; hand cards; shake                    |
| `arena.gd`, `space_arena.gd`, `sanctum_arena.gd`   | What every arena can do; deep space; the Celestial Sanctum above the clouds     |
| `sanctum_shapes.gd`                                | The Sanctum's solid shapes: slabs, mouldings, towers                            |
| `effects.gd`, `bursts.gd`, `strikes.gd`            | Shared effects; how each kind of card arrives; how each attribute attacks       |
| `impacts.gd`                                       | The heavy effects with a body: explosions, walls, rock, debris, light           |
| `chain_scene.gd`, `steel_chain.gd`                 | The cards of a chain, bound by steel                                            |
| `boss_entrance.gd`                                 | A boss of the roguelike steps out of the dark before the duel                   |
| `coin_toss.gd`, `outcome.gd`                       | A duel's start and end: the coin that decides who begins, YOU WIN! and YOU LOSE |
| `aim_line.gd`, `sweeping_word.gd`, `final_blow.gd` | An attack: its line to the target, DIRECT ATTACK, the last blow's ribbons       |
| `flying_number.gd`                                 | Life Points that slam onto the table and fly into their plate                   |
| `chain_mark.gd`                                    | The number of a chain's link over its card on the table                         |
| `living_card.gd`                                   | A card whose monster steps out of its frame                                     |
| `screen_fx.gd`, `touch_glow.gd`                    | Ripples, cracks, speed lines and ink over all; light under the finger           |
| `cut_panel.gd`, `cut_button.gd`, `life_plate.gd`   | Glass panels, buttons and Life Point plates                                     |
| `icon_button.gd`                                   | Small buttons with a drawn symbol                                               |
| `card_3d.gd`, `card_art.gd`                        | A card; its high-definition picture, downloaded once                            |
| `figure.gd`                                        | The monster that stands over its card                                           |
| `places.gd`                                        | Zones, positions and the engine's location codes                                |
| `sounds.gd`, `autoplay.gd`                         | Sound effects and ambience; plays by itself                                     |
| `task_row.gd`                                      | One goal of a roguelike page, with its reward and progress                      |
| `look_editor.gd`                                   | The page that cuts the player's own duelist out of a picture                    |
| `own_look.gd`                                      | The player's own picture for their duelist of the roguelike                     |
| `own_music.gd`, `music_page.gd`                    | The player's own songs in place of the game's music, and the page to add them   |
| `loudness.gd`                                      | Matches the player's own songs to the loudness of the game's music              |
| `music.gd`, `pace.gd`                              | The music and its tense layer; detail given up for fluid duels                  |
| `card_choice.gd`                                   | All cards of one choice on a sheet: materials, Tributes, what they are for      |
| `card_sheet.gd`                                    | The player's Extra Deck, to look through at any time of a duel                  |
| `relic_bar.gd`, `relic_sheet.gd`                   | The relics of a run's duel                                                      |
| `veil.gd`                                          | The darkness behind a card that is held up over the table                       |
| `lavish.gd`                                        | What the picture setting "Max" adds: lit air, more particles, a soft distance   |
| `target_lock.gd`                                   | Which cards an effect picks: a line to each, brackets around it                 |
