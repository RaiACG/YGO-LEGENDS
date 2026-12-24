# The Godot duel screen

A test app: the duel table drawn by Godot 4.7, while the game's own rules engine and CPU
(`android/web/src/duel-link/duel-host.js`) run behind it. Both talk JSON over a local connection on the same device; the messages
are listed at the top of `duel-host.js`. The look is inspired by Master Duel and YGO Omega, with original artwork, shaders
and sounds. Its size and controls are made for iPhone Duo, inside and outside.

Try it on a computer: open this folder in Godot 4.7, press Play, and start the rules engine from the project root:

    node tools/godot/duel_host.mjs

`--safe=left,top,right,bottom` after `--` on Godot's command line tries out a display's margins.

Cards whose artwork breaks out of its frame (Over-Frame) come with the app: `art/overframe/<card id>.jpg`, from
`tools/godot/overframe_cards.py`.

The iPhone app: `.github/workflows/ios-ipa.yml` with "duel_screen" on. It runs `tools/godot/ios/fetch_godot.sh`,
`tools/godot/pack_app.sh` and, on a Mac, `tools/godot/ios/build_app.sh`; there a hidden web view
(`tools/godot/ios/DuelEngine.mm`) runs the rules engine. `--autoplay` after `--` makes the app play by itself, for tests.

| Script                                           | What it does                                                                     |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| `main.gd`                                        | Connects everything; turns taps into answers                                     |
| `link.gd`                                        | The connection to the rules engine                                               |
| `board.gd`                                       | Cards on the table; plays what happened, then matches the engine's board         |
| `screens.gd`                                     | Main menu, deck choice, the decks face to face, gallery, settings, pause, result |
| `showcase.gd`, `menu_tile.gd`                    | The menu's turning foil card; its large tiles                                    |
| `settings.gd`                                    | What the player set, kept on the device                                          |
| `hud.gd`                                         | Life Points, phases, card panel, questions, summon cut-ins                       |
| `duel_camera.gd`                                 | Frames the field on any display; hand cards; shake                               |
| `arena.gd`, `effects.gd`                         | Space around the table and the mats; seals, phantoms, shards and sparks          |
| `screen_fx.gd`, `touch_glow.gd`                  | Ripples, cracks and pain over the picture; light under the finger                |
| `cut_panel.gd`, `cut_button.gd`, `life_plate.gd` | Frosted glass panels, buttons and Life Point plates                              |
| `card_3d.gd`, `card_art.gd`                      | A card; its high-definition picture, downloaded once                             |
| `places.gd`                                      | Zones, positions and the engine's location codes                                 |
| `sounds.gd`, `autoplay.gd`                       | Sound effects; plays by itself                                                   |
