class_name Outcome
extends Control
## How a duel ended: the winner's artwork like a page of a manga (outcome.gdshader), over it YOU WIN! or YOU LOSE and what
## the duel came to. The ways on stand below, in `room_for_ways`.

const SHADER := preload("res://shaders/outcome.gdshader")
const WORDS := {0: "YOU WIN!", 1: "YOU LOSE"}
const DRAW := "DRAW"
const WIN_COLOR := Color(1.0, 0.72, 0.2)
const LOSE_COLOR := Color(0.95, 0.16, 0.24)
const DRAW_COLOR := Color(0.35, 0.65, 1.0)
const OPEN_TIME := 0.35
const LETTER_TIME := 0.055
const SLAM_TIME := 0.2
const SLAM_FROM := 2.6
const LEAN := -0.07
## The words' room: a share of the display, from its left or, on an upright one, from its middle down.
const WIDE := 0.6
const WIDE_TOP := 0.17
const TALL_TOP := 0.53
const MAX_LETTERS := 104.0
const LETTER := 0.56 # the width of one by its size
const OUTLINE := 0.16
const FACTS_SIZE := 17
const FACTS_ROOM := 30.0

## Where the buttons may stand.
var room_for_ways := Rect2()
var _hud: Hud
var _look := ShaderMaterial.new()
var _letters: Array[Label] = []
var _facts: Label


## `winner`: 0 the player, 1 the CPU, else nobody. `fighter`: whose artwork is shown, {} for none. `facts`: a line below.
func _init(hud: Hud, safe: Rect2, view: Vector2, winner: int, fighter: Dictionary, facts: String) -> void:
	_hud = hud
	size = view
	mouse_filter = MOUSE_FILTER_IGNORE
	var color: Color = {0: WIN_COLOR, 1: LOSE_COLOR}.get(winner, DRAW_COLOR)
	_look.shader = SHADER
	_look.set_shader_parameter("tint", color)
	_look.set_shader_parameter("size", view)
	_look.set_shader_parameter("open", 1.0)
	_look.set_shader_parameter("lost", float(winner == 1))
	_show_fighter(fighter)
	var page := ColorRect.new()
	page.size = view
	page.material = _look
	# Taps must not reach the table below.
	page.mouse_filter = MOUSE_FILTER_STOP
	add_child(page)
	var tall := view.y > view.x
	var width := safe.size.x * (1.0 if tall else WIDE)
	var words: String = WORDS.get(winner, DRAW)
	var letters := minf(width / (words.length() * LETTER), MAX_LETTERS)
	var top := safe.position.y + safe.size.y * (TALL_TOP if tall else WIDE_TOP)
	var place := Rect2(safe.position.x, top, width, letters * 1.15)
	_add_words(words, color, letters, place)
	_add_facts(facts, color, place)
	var below := place.end.y + FACTS_ROOM + FACTS_SIZE
	room_for_ways = Rect2(place.position.x, below, width, safe.end.y - below)


## Lets everything come in; what does not play is there at once.
func play() -> void:
	create_tween().tween_property(_look, "shader_parameter/open", 1.0, OPEN_TIME).from(0.0) \
			.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	for i in _letters.size():
		_slam(_letters[i], OPEN_TIME * 0.6 + i * LETTER_TIME)
	_facts.modulate.a = 0.0
	_facts.create_tween().tween_property(_facts, "modulate:a", 1.0, SLAM_TIME) \
			.set_delay(OPEN_TIME + _letters.size() * LETTER_TIME + SLAM_TIME)


func _slam(letter: Label, delay: float) -> void:
	letter.modulate.a = 0.0
	letter.scale = Vector2.ONE * SLAM_FROM
	var tween := letter.create_tween().set_parallel()
	tween.tween_property(letter, "modulate:a", 1.0, SLAM_TIME * 0.5).set_delay(delay)
	tween.tween_property(letter, "scale", Vector2.ONE, SLAM_TIME).set_delay(delay).set_ease(Tween.EASE_IN) \
			.set_trans(Tween.TRANS_CUBIC)


func _show_fighter(fighter: Dictionary) -> void:
	if fighter.has("picture"):
		_look.set_shader_parameter("cut", 1.0)
		PictureBook.fetch(fighter.picture, func(picture: Texture2D) -> void: _look.set_shader_parameter("picture", picture))
	elif fighter:
		_look.set_shader_parameter("picture", _hud.art.portrait(int(fighter.ace)))
		_look.set_shader_parameter("window", Hud.portrait_uniform(int(fighter.ace)))
	else:
		_look.set_shader_parameter("cut", 1.0)


func _add_words(words: String, color: Color, letters: float, place: Rect2) -> void:
	var line := Control.new()
	line.position = place.position
	line.pivot_offset = place.size / 2
	line.rotation = LEAN
	line.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(line)
	var width := _hud.headline.get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, int(letters)).x
	var at := (place.size.x - width) / 2
	for character in words:
		var letter := _hud.text_label(character, int(letters))
		letter.add_theme_font_override("font", _hud.headline)
		letter.add_theme_constant_override("outline_size", int(letters * OUTLINE))
		letter.add_theme_color_override("font_outline_color", color.darkened(0.25))
		letter.position = Vector2(at, 0)
		letter.pivot_offset = Vector2(letters * 0.3, letters * 0.6)
		line.add_child(letter)
		_letters.append(letter)
		at += _hud.headline.get_string_size(character, HORIZONTAL_ALIGNMENT_LEFT, -1, int(letters)).x


func _add_facts(facts: String, color: Color, place: Rect2) -> void:
	_facts = _hud.text_label(facts, FACTS_SIZE, color.lightened(0.65))
	_facts.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_facts.position = Vector2(place.position.x, place.end.y + FACTS_ROOM * 0.4)
	_facts.size = Vector2(place.size.x, FACTS_ROOM)
	add_child(_facts)
