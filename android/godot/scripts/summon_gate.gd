class_name SummonGate
extends TextureRect
## The scene of a Fusion, Ritual, Synchro, Xyz or Link Summon: the display opens into a gate (gate_*.gdshader), the
## materials fly into it and turn into light, and it bursts. A tap skips to the burst.

## The gate is soft light: half of the display's points in each direction draw it as well as all of them.
const SHARPNESS := 0.5
## A gate's shader, its colour, and how the materials fly in: how often they circle on their way.
const GATES := {
	Bursts.FUSION: [preload("res://shaders/gate_fusion.gdshader"), Color(0.8, 0.35, 1.0), 0.75],
	Bursts.RITUAL: [preload("res://shaders/gate_ritual.gdshader"), Color(0.35, 0.6, 1.0), 0.3],
	Bursts.SYNCHRO: [preload("res://shaders/gate_synchro.gdshader"), Color(0.3, 1.0, 0.55), 0.12],
	Bursts.XYZ: [preload("res://shaders/gate_xyz.gdshader"), Color(1.0, 0.75, 0.35), 0.6],
	Bursts.LINK: [preload("res://shaders/gate_link.gdshader"), Color(0.35, 0.7, 1.0), 0.0],
	Bursts.PENDULUM: [preload("res://shaders/gate_pendulum.gdshader"), Color(0.5, 1.0, 0.85), 0.0],
}
const CARD := preload("res://shaders/gate_card.gdshader")
const TIME := 1.7
const OPEN_TIME := 0.24
const FADE_TIME := 0.3
## A material's glow around it, as a share of its size.
const CARD_ROOM := 0.6
const CARD_HEIGHT := 0.46 # of the display's shorter side
const MOST_CARDS := 8
## How far the materials of a Fusion Summon are wound up as they meet.
const WIND := 14.0
## When the materials appear, start to fly, and are gone, as shares of the scene.
const APPEAR := 0.04
const FLY := 0.32
const GONE := 0.78
const START_RADIUS := Vector2(0.58, 0.4) # of the display, from its middle
## The scales of a Pendulum Summon stand in their columns of light.
const SCALE_COLUMN := 0.33 # from the middle, as a share of the longer side
const SCALE_NARROW := 0.34 # the same on an upright display, of its width
const SCALE_SIZE := 0.62 # of a material's
const NUMBER_SIZE := 0.14 # of the shorter side
const SCALE_COLORS := [Color(0.35, 0.65, 1.0), Color(1.0, 0.35, 0.38)]
const WARM_TIME := 0.3
const HAZE_SIZE := 512

static var _haze: NoiseTexture2D

## The letters of the scales' numbers.
var font: Font
var _look := ShaderMaterial.new()
var _world := SubViewport.new()
var _pane := ColorRect.new()
var _gate: Array
var _cards: Array[TextureRect] = []
var _numbers: Array[Label] = []
var _winds := false
var _skipped := false


## The kind of summon with a gate that a monster's type stands for, or 0.
static func kind_of(type: int) -> int:
	for kind: int in GATES:
		if type & kind and kind != Bursts.PENDULUM:
			return kind
	return 0


## The clouds that every gate is made of.
static func haze() -> NoiseTexture2D:
	if not _haze:
		var noise := FastNoiseLite.new()
		noise.frequency = 0.012
		_haze = NoiseTexture2D.new()
		_haze.width = HAZE_SIZE
		_haze.height = HAZE_SIZE
		_haze.seamless = true
		_haze.generate_mipmaps = true
		_haze.noise = noise
	return _haze


## Shows every gate once in a corner, too small to see, so that none has to be prepared in the midst of a summon.
static func warm_up(parent: Control) -> void:
	for kind: int in GATES:
		var gate := SummonGate.new(kind, 0, 0)
		gate.size = Vector2.ONE
		gate.mouse_filter = Control.MOUSE_FILTER_IGNORE
		parent.add_child(gate)
		gate.create_tween().tween_callback(gate.queue_free).set_delay(WARM_TIME)


func _init(kind: int, level: int, arrows: int) -> void:
	_gate = GATES[kind]
	_winds = kind == Bursts.FUSION
	_look.shader = _gate[0]
	_look.set_shader_parameter("haze", haze())
	if kind == Bursts.SYNCHRO:
		_look.set_shader_parameter("stars_shown", float(level))
	elif kind == Bursts.LINK:
		_look.set_shader_parameter("arrows", arrows)
	_pane.material = _look
	_world.transparent_bg = true
	_world.disable_3d = true
	_world.render_target_update_mode = SubViewport.UPDATE_WHEN_PARENT_VISIBLE
	_world.add_child(_pane)
	add_child(_world)
	expand_mode = EXPAND_IGNORE_SIZE
	texture = _world.get_texture()
	_draw_as(Vector2i.ONE * 2)


## Opens at `from`, a point on the display, draws in the materials' pictures and returns when it bursts; then it fades by
## itself, over whatever stands behind it.
func play(from: Vector2, pictures: Array[Texture2D], scales := []) -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	var view := get_parent_control().size
	_draw_as(Vector2i(get_window().size * SHARPNESS))
	_look.set_shader_parameter("size", view)
	_look.set_shader_parameter("centre", from / view)
	for picture: Texture2D in pictures.slice(0, MOST_CARDS):
		_add_card(picture, view)
	for i in scales.size():
		_add_number(i, int(scales[i]))
	var tween := create_tween()
	tween.tween_method(_set_age, 0.0, 1.0, TIME)
	tween.parallel().tween_method(
			func(share: float) -> void: _look.set_shader_parameter("open", share), 0.0, 1.0, OPEN_TIME)
	# While the gate covers it, the table need not be drawn.
	tween.parallel().tween_callback(_rest_table.bind(true)).set_delay(OPEN_TIME)
	while tween.is_valid() and tween.is_running() and not _skipped:
		await get_tree().process_frame
	tween.kill()
	_rest_table(false)
	_set_age(1.0)
	mouse_filter = MOUSE_FILTER_IGNORE
	var fade := create_tween()
	fade.tween_property(self, "modulate:a", 0.0, FADE_TIME)
	fade.tween_callback(queue_free)


# Sets how many points the gate is drawn with.
func _draw_as(points: Vector2i) -> void:
	_world.size = points
	_pane.size = points


func _rest_table(rests: bool) -> void:
	get_viewport().disable_3d = rests


func _exit_tree() -> void:
	_rest_table(false)


func _add_card(picture: Texture2D, view: Vector2) -> void:
	var card := TextureRect.new()
	var height := minf(view.x, view.y) * CARD_HEIGHT / CARD_ROOM
	card.texture = picture
	card.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	card.size = Vector2(height * Places.CARD.x / Places.CARD.y, height)
	card.pivot_offset = card.size / 2
	card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var look := ShaderMaterial.new()
	look.shader = CARD
	look.set_shader_parameter("tint", _gate[1])
	look.set_shader_parameter("room", Vector2.ONE * CARD_ROOM)
	card.material = look
	add_child(card)
	_cards.append(card)


# The number of a scale under its card.
func _add_number(side: int, scale_number: int) -> void:
	var view := get_parent_control().size
	var number := Label.new()
	number.text = str(scale_number)
	number.add_theme_font_override("font", font)
	number.add_theme_font_size_override("font_size", int(minf(view.x, view.y) * NUMBER_SIZE))
	number.add_theme_color_override("font_outline_color", SCALE_COLORS[side].darkened(0.6))
	number.add_theme_constant_override("outline_size", int(minf(view.x, view.y) * NUMBER_SIZE * 0.2))
	number.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	number.mouse_filter = MOUSE_FILTER_IGNORE
	number.size.x = _cards[side].size.x
	add_child(number)
	_numbers.append(number)


# A scale hangs in its column and its number below it.
func _place_scale(side: int, age: float) -> void:
	var card := _cards[side]
	var column := size.x * (SCALE_COLUMN if size.x > size.y else SCALE_NARROW) * (-1.0 if side == 0 else 1.0)
	var there := smoothstep(APPEAR, APPEAR + 0.14, age)
	var middle := Vector2(size.x / 2 + column, size.y * (0.44 + 0.08 * (1.0 - there)))
	card.position = middle - card.size / 2
	card.scale = Vector2.ONE * SCALE_SIZE
	card.modulate.a = there * smoothstep(1.0, 0.9, age)
	card.material.set_shader_parameter("tint", SCALE_COLORS[side])
	var number := _numbers[side]
	number.position = middle + Vector2(-number.size.x / 2, card.size.y * CARD_ROOM * SCALE_SIZE / 2 + 4)
	number.modulate.a = card.modulate.a


func _set_age(age: float) -> void:
	_look.set_shader_parameter("age", age)
	for i in _cards.size():
		if _numbers:
			_place_scale(i, age)
		else:
			_place_card(i, age)


# Each material hangs at its place around the middle, then winds into it, smaller and brighter all the way.
func _place_card(number: int, age: float) -> void:
	var card := _cards[number]
	var share := number / float(_cards.size())
	var there := smoothstep(APPEAR, APPEAR + 0.14, age)
	var flown := clampf((age - FLY - share * 0.08) / (GONE - FLY - 0.08), 0.0, 1.0)
	flown *= flown
	# Two stand beside each other, more of them in a circle.
	var turn: float = PI + TAU * share + _gate[2] * TAU * flown + 0.12 * age
	var away := START_RADIUS * size * 0.62 * (1.0 - flown) * lerpf(1.7, 1.0, there)
	card.position = size / 2 + Vector2(cos(turn), sin(turn)) * away - card.size / 2
	card.scale = Vector2.ONE * lerpf(1.0, 0.06, flown) * lerpf(0.86, 1.0, 1.0 / maxf(_cards.size() - 1, 1))
	# It leans as it is drawn in.
	card.rotation = (sin(turn * 2.0) * 0.12 + _gate[2] * 5.0 * flown)
	card.modulate.a = there * smoothstep(1.0, 0.92, flown)
	card.material.set_shader_parameter("light", smoothstep(0.02, 0.6, flown))
	if _winds:
		card.material.set_shader_parameter("wind", WIND * flown)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		_skipped = true
	accept_event()
