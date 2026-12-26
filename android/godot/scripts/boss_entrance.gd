class_name BossEntrance
extends Control
## A boss steps up before a duel of the roguelike (boss_stage.gdshader): their shape in the dark with their strongest
## monster over them, a bolt of lightning that shows both, then their name. A tap skips it.

signal finished

const STAGE := preload("res://shaders/boss_stage.gdshader")
const FIGURE := preload("res://shaders/boss_figure.gdshader")
const MIST := preload("res://art/sanctum/mist.webp")
const FLARE := Color(1.0, 0.24, 0.16)
const NAME_COLOR := Color(1.0, 0.9, 0.84)
## When things happen, in seconds.
const DAWN := 0.7
const STRIKE := 1.25
const FLASH_TIME := 0.55
const RING_TIME := 0.8
const NAME_AT := 1.5
const LAST_LINE_AT := 1.95
const LEAVE_AT := 3.7
const LEAVE_TIME := 0.35
const SLAM_TIME := 0.22
const WORD_TIME := 0.4
const SLAM_FROM := 2.6
## The boss: their height and middle as shares of the display, the slow step forward, the ghost the blow leaves.
const FIGURE_WIDE := 0.8
const FIGURE_TALL := 0.52
const HEART := Vector2(0.5, 0.47)
const FAR_BACK := 0.9
const STEP_FORWARD := 1.07
const GHOST_SCALE := 1.5
const GHOST_STRENGTH := 0.5
const GHOST_TIME := 0.7
## How far the blow throws the picture about, in points, and how often.
const JOLT := 14.0
const JOLTS := 7
const JOLT_TIME := 0.045
## The words: their middles as shares of the height, their sizes.
const NAME_PLACE := 0.8
const NAME_SIZES := Vector2(30, 76)
const NAME_FILL := 0.86
const LETTER := 0.78 # how wide a letter of the name is for its size
const LINE_SIZE := 20
const LINE_GAP := 0.66 # between the name's middle and the other lines, by the size of its letters
const RULE := Vector2(0.3, 2.0) # beside the heading: a share of the width, points
const RULE_GAP := 14.0

var _hud: Hud
var _sounds: Sounds
var _foe: Dictionary
var _look := ShaderMaterial.new()
var _figure_look := ShaderMaterial.new()
var _stage := ColorRect.new()
var _figure := TextureRect.new()
var _done := false


## `foe`: {title, subtitle, picture, champion}, the last a card's code or 0.
func _init(hud: Hud, sounds: Sounds, foe: Dictionary) -> void:
	_hud = hud
	_sounds = sounds
	_foe = foe
	_look.shader = STAGE
	_look.set_shader_parameter("mist", MIST)
	_look.set_shader_parameter("heart", HEART)
	_stage.material = _look
	_stage.mouse_filter = MOUSE_FILTER_IGNORE
	_figure_look.shader = FIGURE
	_figure.material = _figure_look
	_figure.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_figure.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_figure.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_stage)
	add_child(_figure)


func play(area: Rect2, view: Vector2) -> void:
	size = view
	# Larger than the display, so that a jolt shows no edge.
	_stage.position = -Vector2.ONE * JOLT
	_stage.size = view - 2 * _stage.position
	_look.set_shader_parameter("size", _stage.size)
	_place_figure(view)
	_show_champion(int(_foe.get("champion", 0)))
	_hud.art.changed.connect(_show_champion)
	PictureBook.fetch(_foe.get("picture", ""), _show_boss)
	_sounds.play("charge")
	_run(_look, "dread", 0.0, 1.0, DAWN)
	_figure.modulate.a = 0.0
	var tween := create_tween().set_parallel()
	tween.tween_property(_figure, "modulate:a", 1.0, DAWN).set_delay(DAWN / 2)
	tween.tween_property(_figure, "scale", Vector2.ONE * STEP_FORWARD, LEAVE_AT).from(Vector2.ONE * FAR_BACK) \
			.set_trans(Tween.TRANS_QUART).set_ease(Tween.EASE_OUT)
	tween.tween_callback(_strike).set_delay(STRIKE)
	_add_words(tween, area)
	tween.tween_property(self, "modulate", Color.BLACK, LEAVE_TIME).set_delay(LEAVE_AT)
	tween.chain().tween_callback(_finish)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		_finish()


func _finish() -> void:
	if not _done:
		_done = true
		finished.emit()


func _place_figure(view: Vector2) -> void:
	var tall := view.y > view.x
	_figure.size = Vector2.ONE * view.y * (FIGURE_TALL if tall else FIGURE_WIDE)
	_figure.position = view * HEART - _figure.size / 2
	_figure.pivot_offset = _figure.size * Vector2(0.5, 1)


func _show_boss(picture: Texture2D) -> void:
	_figure.texture = picture
	_figure_look.set_shader_parameter("foot", picture.get_image().get_used_rect().end.y / float(picture.get_height()))


# Its scan may arrive while the boss stands there already.
func _show_champion(code: int) -> void:
	if code == 0 or code != int(_foe.get("champion", 0)):
		return
	_look.set_shader_parameter("monster", _hud.art.portrait(code))
	_look.set_shader_parameter("window", Hud.portrait_uniform(code))
	_look.set_shader_parameter("has_monster", 1.0)


func _run(look: ShaderMaterial, value: String, from: float, to: float, time: float) -> void:
	create_tween().tween_method(func(now: float) -> void: look.set_shader_parameter(value, now), from, to, time) \
			.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)


# The bolt: light on everything, a wave, a ghost of the boss that flies apart, and the picture jumps.
func _strike() -> void:
	_sounds.play("dark_hit")
	_sounds.play("crack")
	for look: ShaderMaterial in [_look, _figure_look]:
		_run(look, "flash", 1.0, 0.0, FLASH_TIME)
		_run(look, "lit", 0.0, 1.0, FLASH_TIME)
	_run(_look, "ring", 0.0, 1.0, RING_TIME)
	var ghost: TextureRect = _figure.duplicate()
	ghost.material = _figure_look.duplicate()
	ghost.material.set_shader_parameter("flash", 0.0)
	ghost.material.set_shader_parameter("lit", 1.0)
	ghost.modulate = Color(FLARE, GHOST_STRENGTH)
	add_child(ghost)
	move_child(ghost, _figure.get_index())
	var tween := ghost.create_tween().set_parallel().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tween.tween_property(ghost, "scale", Vector2.ONE * GHOST_SCALE, GHOST_TIME)
	tween.tween_property(ghost, "modulate:a", 0.0, GHOST_TIME)
	tween.chain().tween_callback(ghost.queue_free)
	_jolt()


func _jolt() -> void:
	var tween := create_tween()
	for i in JOLTS:
		var strength := JOLT * (1.0 - float(i) / JOLTS)
		tween.tween_property(self, "position", Vector2.from_angle(randf() * TAU) * strength, JOLT_TIME)
	tween.tween_property(self, "position", Vector2.ZERO, JOLT_TIME)


func _add_words(tween: Tween, area: Rect2) -> void:
	var words: String = str(_foe.title).to_upper()
	var letters := clampf(area.size.x * NAME_FILL / (words.length() * LETTER), NAME_SIZES.x, NAME_SIZES.y)
	var middle := Vector2(area.get_center().x, size.y * NAME_PLACE)
	var title := _add_line(words, int(letters), NAME_COLOR, middle)
	title.add_theme_font_override("font", Hud.grand_font())
	_centre(title, middle)
	title.modulate.a = 0.0
	tween.tween_property(title, "scale", Vector2.ONE, SLAM_TIME).from(Vector2.ONE * SLAM_FROM).set_delay(NAME_AT) \
			.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tween.tween_property(title, "modulate:a", 1.0, SLAM_TIME).set_delay(NAME_AT)
	tween.tween_callback(func() -> void:
		_sounds.play("word")
		_jolt()).set_delay(NAME_AT + SLAM_TIME)
	var gap := Vector2(0, letters * LINE_GAP + LINE_SIZE / 2.0)
	var heading := _add_line("BOSS DUEL", LINE_SIZE, FLARE.lightened(0.25), middle - gap)
	heading.add_theme_font_override("font", _hud.headline)
	_centre(heading, middle - gap)
	_fade_in(tween, heading, NAME_AT)
	_add_rules(tween, heading, area.size.x)
	_fade_in(tween, _add_line(_foe.subtitle, LINE_SIZE, Color.WHITE, middle + gap), LAST_LINE_AT)


# Two lines that grow out of the heading to both sides.
func _add_rules(tween: Tween, heading: Label, width: float) -> void:
	for way: float in [-1.0, 1.0]:
		var rule := ColorRect.new()
		rule.color = FLARE
		rule.mouse_filter = MOUSE_FILTER_IGNORE
		rule.size = Vector2(width * RULE.x - heading.size.x / 2, RULE.y)
		var start := heading.position + heading.size / 2 + Vector2(way * (heading.size.x / 2 + RULE_GAP), 0)
		rule.position = start - Vector2(rule.size.x if way < 0 else 0.0, 0)
		rule.pivot_offset.x = rule.size.x if way < 0 else 0.0
		rule.scale.x = 0.0
		add_child(rule)
		tween.tween_property(rule, "scale:x", 1.0, WORD_TIME).set_delay(NAME_AT + SLAM_TIME) \
				.set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)


func _add_line(text: String, letters: int, color: Color, middle: Vector2) -> Label:
	var label := _hud.text_label(text, letters, color)
	label.add_theme_constant_override("outline_size", int(letters * 0.3))
	label.add_theme_color_override("font_outline_color", Color(0.05, 0, 0.02, 0.9))
	add_child(label)
	_centre(label, middle)
	return label


func _centre(label: Label, middle: Vector2) -> void:
	label.reset_size()
	label.position = middle - label.size / 2
	label.pivot_offset = label.size / 2


func _fade_in(tween: Tween, label: Label, delay: float) -> void:
	label.modulate.a = 0.0
	tween.tween_property(label, "modulate:a", 1.0, WORD_TIME).set_delay(delay)
