extends SceneTree
## Films made-up moments of a duel on the real screen, to judge the animations in motion (.github/workflows/film-duel.yml).
## Start tools/godot/duel_host.mjs first, then:
##   godot --path android/godot --fixed-fps 60 --script tools/godot/film/film_duel.gd -- --out=FOLDER [--only=attack,summon] [--picture=max]
## With --fixed-fps every frame is one 60th of a second of the film, however long the computer takes to draw it.
## Each moment's frames go to FOLDER/<moment>-<number>.jpg; the log says how fast the computer drew the resting board.

const MOMENTS: Array[String] = [
	"minor", "summon", "fusion", "ritual", "synchro", "xyz", "link", "attack", "elements", "chain", "direct",
	"trap", "negated",
]
## The phone's inner screen, in points, and its pixels per point.
const SCREEN := Vector2i(951, 669)
const DETAIL := 2
const JPG_QUALITY := 0.92
const DECKS: Array[String] = ["blue-eyes", "dark-magician"]
## Frames drawn to measure the speed, and to let the board settle between two moments.
const MEASURED_FRAMES := 180
const REST := 0.5

## Places of the duel's messages (android/web/src/duel-link/duel-host.js).
const DECK_HAND := 2
const MONSTERS := 4
const SPELLS := 8
const GRAVEYARD := 16
const EXTRA_DECK := 64
const FACE_UP := 5
const FACE_DOWN := 10

## Card kinds and attributes, as the rules engine writes them.
const NORMAL_MONSTER := 17
const FUSION_MONSTER := 65
const RITUAL_MONSTER := 129
const SYNCHRO_MONSTER := 8193
const XYZ_MONSTER := 8388609
const LINK_MONSTER := 67108865
## Up, down to the left and down to the right.
const LINK_ARROWS := 133
const SPELL := 2
const TRAP := 4
const LIGHT := 16
const DARK := 32

const BLUE_EYES := 89631139
const ULTIMATE := 23995346
const DARK_MAGICIAN := 46986414
const CHAOS_MAX := 55410871
const STARDUST := 44508094
const UTOPIA := 84013237
const DECODE_TALKER := 1861629
const CALLED_BY_THE_GRAVE := 24224830
const RAIGEKI_BREAK := 4178474
const ASH_BLOSSOM := 14558127

var _phone := Window.new()
var _main: Node
var _board: Node
var _state: Dictionary
var _out := "film"
var _filming := false
## What the setting "Picture" is held at.
var _picture := "max"


func _initialize() -> void:
	var wanted := MOMENTS
	for argument in OS.get_cmdline_user_args():
		if argument.begins_with("--out="):
			_out = argument.trim_prefix("--out=")
		elif argument.begins_with("--only="):
			wanted.assign(argument.trim_prefix("--only=").split(","))
		elif argument.begins_with("--picture="):
			_picture = argument.trim_prefix("--picture=")
	DirAccess.make_dir_recursive_absolute(_out)
	_film_all.call_deferred(wanted)


func _film_all(moments: Array[String]) -> void:
	await _open_duel()
	await _measure()
	var first := _state.duplicate(true)
	for moment in moments:
		_state = first.duplicate(true)
		_board.sync(_state)
		await _wait(REST)
		_filming = true
		_save_frames(moment)
		await call("_" + moment)
		await _wait(REST)
		_filming = false
		await process_frame
	print("FILM done")
	quit()


func _open_duel() -> void:
	_main = load("res://main.tscn").instantiate()
	# A window within the window: the system would cut one that is larger than the display.
	root.gui_embed_subwindows = true
	_phone.borderless = true
	_phone.size = SCREEN * DETAIL
	_phone.content_scale_factor = DETAIL
	root.add_child(_phone)
	_phone.add_child(_main)
	while _main._loading:
		await process_frame
	_win_toss()
	await _main.start(DECKS[0], DECKS[1])
	while _main.question().is_empty():
		await process_frame
	_main._hud.clear_tools()
	_main._pace.hold(_picture)
	_main._set_speed()
	_board = _main._board
	_state = _board.state.duplicate(true)
	_state.sides[0].monsters[1] = _monster(BLUE_EYES, 3000, LIGHT)
	_state.sides[0].monsters[3] = _monster(BLUE_EYES, 3000, LIGHT)
	_state.sides[1].monsters[2] = _monster(DARK_MAGICIAN, 2500, DARK)
	var shown: Array[int] = [
		BLUE_EYES, ULTIMATE, DARK_MAGICIAN, CHAOS_MAX, STARDUST, UTOPIA, DECODE_TALKER, CALLED_BY_THE_GRAVE,
		RAIGEKI_BREAK, ASH_BLOSSOM,
	]
	for code in shown:
		_board.art.texture(code)
		while not _board.art.is_ready(code):
			await process_frame


func _win_toss() -> void:
	while not _main._choosing:
		await process_frame
	_main._hud.answered.emit([0])


# How fast this computer draws the resting board: a fixed frame rate does not make it wait between frames.
func _measure() -> void:
	_board.sync(_state)
	await _wait(REST)
	var start := Time.get_ticks_usec()
	for i in MEASURED_FRAMES:
		await RenderingServer.frame_post_draw
	var seconds := (Time.get_ticks_usec() - start) / 1e6
	var graphics := RenderingServer.get_video_adapter_name()
	print("FILM graphics: %s, %s" % [graphics, RenderingServer.get_current_rendering_driver_name()])
	print("FILM size: %s, frames a second: %.1f" % [_phone.size, MEASURED_FRAMES / seconds])


func _save_frames(moment: String) -> void:
	var number := 0
	while _filming:
		await RenderingServer.frame_post_draw
		_phone.get_texture().get_image().save_jpg("%s/%s-%04d.jpg" % [_out, moment, number], JPG_QUALITY)
		number += 1
	print("FILM %s: %d frames" % [moment, number])


func _wait(seconds: float) -> void:
	await create_timer(seconds).timeout


func _play(events: Array) -> void:
	await _board.play({"events": events, "state": _state})


func _monster(code: int, attack: int, attribute: int) -> Dictionary:
	return {
		"code": code, "pos": 1, "name": "", "atk": attack, "def": 2000, "level": 8, "type": NORMAL_MONSTER,
		"attribute": attribute, "counters": 0, "materials": []
	}


func _at(player: int, place: int, number: int, pos := 1) -> Dictionary:
	return {"p": player, "l": place, "s": number, "pos": pos}


# A monster of the player's enters the field's middle zone.
func _enter(code: int, title: String, type: int, attack: int, from: Dictionary) -> Array:
	var to := _at(0, MONSTERS, 2)
	_state.sides[0].monsters[2] = _monster(code, attack, LIGHT)
	return [
		{"k": "move", "code": code, "from": from, "to": to},
		{
			"k": "summon", "code": code, "name": title, "type": type, "attribute": LIGHT, "attack": float(attack),
			"level": 8.0, "arrows": float(LINK_ARROWS if type == LINK_MONSTER else 0),
			"how": "normal" if type == NORMAL_MONSTER else "special", "at": to
		},
	]


func _summon() -> void:
	var hand := _at(0, DECK_HAND, 1, FACE_DOWN)
	await _play(_enter(BLUE_EYES, "Blue-Eyes White Dragon", NORMAL_MONSTER, 3000, hand))


# A monster that is too weak for a scene of its own.
func _minor() -> void:
	var hand := _at(0, DECK_HAND, 1, FACE_DOWN)
	await _play(_enter(DARK_MAGICIAN, "Dark Magician", NORMAL_MONSTER, 1800, hand))


func _fusion() -> void:
	await _give_up_for(_enter(ULTIMATE, "Blue-Eyes Ultimate Dragon", FUSION_MONSTER, 4500, _extra_deck()))


func _ritual() -> void:
	var hand := _at(0, DECK_HAND, 1, FACE_DOWN)
	await _give_up_for(_enter(CHAOS_MAX, "Blue-Eyes Chaos MAX Dragon", RITUAL_MONSTER, 4000, hand))


func _synchro() -> void:
	await _give_up_for(_enter(STARDUST, "Stardust Dragon", SYNCHRO_MONSTER, 2500, _extra_deck()))


func _xyz() -> void:
	await _give_up_for(_enter(UTOPIA, "Number 39: Utopia", XYZ_MONSTER, 2500, _extra_deck()))


func _link() -> void:
	await _give_up_for(_enter(DECODE_TALKER, "Decode Talker", LINK_MONSTER, 2300, _extra_deck()))


func _extra_deck() -> Dictionary:
	return _at(0, EXTRA_DECK, 0, FACE_DOWN)


# Both monsters of the player's are the materials of the one that enters.
func _give_up_for(entrance: Array) -> void:
	var events := []
	for zone: int in [1, 3]:
		_state.sides[0].monsters[zone] = null
		events.append(_to_graveyard(0, zone, BLUE_EYES, "material"))
	await _play(events + entrance)


func _to_graveyard(player: int, zone: int, code: int, why: String) -> Dictionary:
	var from := _at(player, MONSTERS, zone)
	return {"k": "move", "code": code, "from": from, "to": _at(player, GRAVEYARD, 0, FACE_UP), "why": why}


func _attack() -> void:
	var from := _at(0, MONSTERS, 1)
	var to := _at(1, MONSTERS, 2)
	await _play([{"k": "attack", "from": from, "to": to}])
	_state.sides[1].monsters[2] = null
	await _play([
		{"k": "battle", "from": from, "to": to.merged({"lost": true})},
		{"k": "damage", "p": 1, "amount": 500.0},
		_to_graveyard(1, 2, DARK_MAGICIAN, "destroyed"),
	])


# One blow of middling strength from a monster of each attribute; the target withstands it.
func _elements() -> void:
	var from := _at(0, MONSTERS, 1)
	var to := _at(1, MONSTERS, 2)
	for attribute: int in Strikes.COLORS:
		_state.sides[0].monsters[1] = _monster(BLUE_EYES, 2000, attribute)
		_board.sync(_state)
		await _play([{"k": "attack", "from": from, "to": to}, {"k": "battle", "from": from, "to": to}])
		await _wait(REST)


func _direct() -> void:
	_state.sides[1].monsters[2] = null
	_board.sync(_state)
	var from := _at(0, MONSTERS, 1)
	await _play([
		{"k": "attack", "from": from, "to": null},
		{"k": "battle", "from": from, "to": null},
		{"k": "damage", "p": 1, "amount": 3000.0},
	])


func _chain() -> void:
	_lay_spell(CALLED_BY_THE_GRAVE, SPELL)
	await _play([_chain_link(1, CALLED_BY_THE_GRAVE, "Called by the Grave", SPELL, _at(0, SPELLS, 2, FACE_UP))])
	await _play([_chain_link(2, DARK_MAGICIAN, "Dark Magician", NORMAL_MONSTER, _at(1, MONSTERS, 2))])
	await _play([{"k": "resolve"}, {"k": "resolve"}, {"k": "chain-end"}])


# A Trap picks a monster and destroys it.
func _trap() -> void:
	_lay_spell(RAIGEKI_BREAK, TRAP)
	var victim := _at(1, MONSTERS, 2)
	await _play([_chain_link(1, RAIGEKI_BREAK, "Raigeki Break", TRAP, _at(0, SPELLS, 2, FACE_UP))])
	await _play([{"k": "target", "cards": [victim]}])
	_state.sides[1].monsters[2] = null
	await _play([
		{"k": "resolve", "size": 1.0}, _to_graveyard(1, 2, DARK_MAGICIAN, "destroyed"), {"k": "chain-end"},
	])


# The opponent stops a Spell from their hand.
func _negated() -> void:
	_lay_spell(CALLED_BY_THE_GRAVE, SPELL)
	await _play([_chain_link(1, CALLED_BY_THE_GRAVE, "Called by the Grave", SPELL, _at(0, SPELLS, 2, FACE_UP))])
	await _play([_chain_link(2, ASH_BLOSSOM, "Ash Blossom & Joyous Spring", NORMAL_MONSTER, _at(1, DECK_HAND, 0))])
	await _play([
		{"k": "resolve", "size": 2.0}, {"k": "resolve", "size": 1.0}, {"k": "negated", "size": 1.0}, {"k": "chain-end"},
	])


func _lay_spell(code: int, type: int) -> void:
	_state.sides[0].spells[2] = _monster(code, 0, 0).merged({"type": type, "pos": FACE_UP}, true)
	_board.sync(_state)


func _chain_link(size: int, code: int, title: String, type: int, at: Dictionary) -> Dictionary:
	return {
		"k": "chain", "code": code, "name": title, "size": float(size), "type": type, "attribute": LIGHT, "at": at,
		"effect": ""
	}
