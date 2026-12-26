class_name ChainScene
extends TextureRect
## The scene of a chain: its cards hang before the table, joined by steel chains and numbered. It has a small world of
## its own, so nothing on the table gets in front of it.

const FOV := 40.0
const DISTANCE := 10.0
const NUMBER_COLOR := Color(0.35, 0.95, 1.0)
const POWER := Color(1.0, 0.6, 0.2)
const SHADE := Color(0.0, 0.01, 0.04, 0.5)
## Where the newest card and those before it hang: [place as a share of the display, height as a share of it, turn].
const WIDE := [
	[Vector2(0.36, 0.53), 0.6, 0.12], [Vector2(0.72, 0.37), 0.42, -0.1],
	[Vector2(0.55, 0.15), 0.28, 0.08], [Vector2(0.17, 0.2), 0.26, -0.08],
]
const TALL := [
	[Vector2(0.4, 0.66), 0.38, 0.1], [Vector2(0.7, 0.29), 0.25, -0.1],
	[Vector2(0.24, 0.22), 0.2, 0.08], [Vector2(0.52, 0.1), 0.16, -0.08],
]
const ENTER_TIME := 0.24
const CHAIN_DELAY := 0.2
const LOOK_TIME := 0.85
const RESOLVE_TIME := 0.42
const FADE_TIME := 0.16
## A negated card hangs alone in the middle, is cut through, turns grey and breaks.
const NEGATED := [Vector2(0.5, 0.5), 0.56, 0.06]
const NEGATED_COLOR := Color(1.0, 0.3, 0.36)
const NEGATED_GREY := 0.55
const CUT_TURN := -0.7
const CUT_TIME := 0.24
const BREAK_TIME := 0.5
## The sparks that tear away from the newest card: their picture's size, as a multiple of the card's.
const FRAME := preload("res://shaders/power_frame.gdshader")
const FRAME_SCALE := Vector2(1.7, 1.5)
const FRAME_TIME := 0.55
const CORNER := Vector2(0.44, 0.45) # where a chain holds a card, as a share of its size from the middle
## The two turns of a chain around a corner: how much of the card's two edges each cuts off, in world units.
const WRAPS: Array[Vector2] = [Vector2(0.95, 0.62), Vector2(0.58, 0.95)]
const BEHIND := -0.16 # a chain starts and ends behind its card
const WRAP_BULGE := 0.34
const WRAP_STEP := 0.09 # the second turn lies on the first
const SAG := 0.16
const FACE := 0.05
## The width of a card whose chains are as thick as those between the cards, and the thinnest they get.
const FULL_SIZE := 2.8
const THINNEST := 0.55
const GLOW_DEPTH := 0.12
const WRAPPED_CORNERS: Array[Vector2] = [Vector2(-1, 1), Vector2(1, -1)]

var sounds: Sounds
var _art: CardArt
var _font: Font
var _world := SubViewport.new()
var _camera := Camera3D.new()
var _effects := Effects.new()
var _shade := ColorRect.new()
var _links: Array[Dictionary] = []
# The cards of the whole chain, also of links that have taken effect.
var _codes: Array[int] = []
var _cards: Array[Card3D] = []
var _chains: Array[SteelChain] = []
var _fade: Tween


func _init(art: CardArt, font: Font) -> void:
	_art = art
	_font = font
	expand_mode = EXPAND_IGNORE_SIZE
	texture = _world.get_texture()
	visible = false
	mouse_filter = MOUSE_FILTER_IGNORE
	_shade.color = SHADE
	_shade.show_behind_parent = true
	_shade.mouse_filter = MOUSE_FILTER_IGNORE
	_world.own_world_3d = true
	_world.transparent_bg = true
	_world.msaa_3d = Viewport.MSAA_4X
	_world.render_target_update_mode = SubViewport.UPDATE_WHEN_PARENT_VISIBLE
	_camera.fov = FOV
	_camera.position.z = DISTANCE
	_world.add_child(_camera)
	_world.add_child(_effects)
	add_child(_world)


func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_shade.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	add_child(_shade, false, INTERNAL_MODE_FRONT)


## Notes a link; the first one starts a new chain.
func add(code: int, number: int) -> void:
	_links.resize(number - 1)
	_links.append({"code": code})
	_codes.resize(number - 1)
	_codes.append(code)


func count() -> int:
	return _links.size()


## Shows the newest link as it is chained to those before it.
func play() -> void:
	_open()
	var newest := _cards[0]
	var rest := newest.transform
	newest.transform = Transform3D(rest.basis.rotated(Vector3.UP, PI * 0.8), rest.origin + Vector3(0, -1.5, 5.0))
	newest.travel(rest, ENTER_TIME)
	sounds.play("chain_shoot")
	await _wait(ENTER_TIME)
	newest.flash(0.3)
	_power_up(newest)
	_effects.sparks(rest.origin + Vector3.BACK * 0.3, POWER, 60, 7.0, 0.09)
	_effects.lightning(rest.origin + Vector3.BACK * 0.4, 3.4, POWER, 4)
	for i in range(_cards.size() - 1, 0, -1):
		_join(i, i == 1)
	await _wait(LOOK_TIME)
	await _close()


## The newest link takes effect: it lights up and the chain that holds it bursts.
func resolve() -> void:
	if _links.is_empty():
		return
	if _links.size() > 1:
		_open()
		for i in range(_cards.size() - 1, 0, -1):
			_join(i, false)
		await _wait(FADE_TIME)
		var at := _cards[0].position
		_cards[0].flash(0.22)
		_power_up(_cards[0])
		_chains[-1].burst()
		sounds.play("chain_burst", randf_range(0.95, 1.05))
		_effects.sparks(at + Vector3.BACK * 0.4, POWER, 80, 8.0, 0.1)
		_effects.flash(at + Vector3.BACK * 0.4, "star_09", 5.0, POWER, 0.4)
		await _wait(RESOLVE_TIME)
		await _close()
	_links.pop_back()


## Link `number` is stopped: its card is cut through and breaks.
func negate(number: int) -> void:
	if number < 1 or number > _codes.size():
		return
	_show_world()
	_hang(_codes[number - 1], number, NEGATED, 0)
	var card := _cards[0]
	var at := card.position + Vector3.BACK * 0.5
	var width := card.basis.y.length() * Places.CARD.y
	card.glow(NEGATED_COLOR)
	await _wait(FADE_TIME)
	sounds.play("clash", 1.2)
	_effects.slash(at, width * 1.7, NEGATED_COLOR, CUT_TURN)
	card.dim(NEGATED_GREY)
	_effects.sparks(at, NEGATED_COLOR, 40, 7.0, 0.08)
	await _wait(CUT_TIME)
	sounds.play("break", 0.85)
	_effects.shatter(card.transform, card.picture(), NEGATED_COLOR)
	_effects.flash(at, "star_09", width, NEGATED_COLOR, 0.35)
	card.visible = false
	await _wait(BREAK_TIME)
	await _close()


# Sparks tear away from a card's edges.
func _power_up(card: Card3D) -> void:
	var frame := _effects.shader_quad(FRAME, Places.CARD * FRAME_SCALE, POWER, FRAME_TIME)
	frame.material_override.set_shader_parameter("inner", Vector2.ONE / FRAME_SCALE)
	frame.transform = card.transform.translated_local(Vector3.BACK * GLOW_DEPTH)


func _wait(time: float) -> void:
	await get_tree().create_timer(time).timeout


# Hangs up the newest cards of the chain.
func _open() -> void:
	_show_world()
	var places: Array = WIDE if size.x > size.y else TALL
	for i in mini(_links.size(), places.size()):
		_hang(_links[-1 - i].code, _links.size() - i, places[i], i)


func _show_world() -> void:
	_clear()
	if _fade:
		_fade.kill()
	visible = true
	# As sharp as the display itself, whose points hold several pixels each.
	_world.size = size * get_window().content_scale_factor
	move_to_front()
	modulate.a = 0.0
	_fade = create_tween()
	_fade.tween_property(self, "modulate:a", 1.0, FADE_TIME)
	_camera.make_current()


func _hang(code: int, number: int, place: Array, back: int) -> void:
	var view := 2.0 * DISTANCE * tan(deg_to_rad(FOV) / 2)
	var share: Vector2 = place[0] - Vector2.ONE / 2
	var card := Card3D.new(_art, false)
	_world.add_child(card)
	card.show_code(code)
	card.glow(NUMBER_COLOR if back else POWER)
	card.sink_glow(GLOW_DEPTH)
	card.basis = Basis.from_euler(Vector3(0, place[2] * 1.6, place[2])).scaled(Vector3.ONE * view * place[1] / Places.CARD.y)
	card.position = Vector3(share.x * view * size.x / size.y, -share.y * view, -0.5 * back)
	var label := Label3D.new()
	label.text = str(number)
	label.font = _font
	label.font_size = 160
	label.outline_size = 24
	label.pixel_size = 0.0034
	label.modulate = Color.WHITE
	label.outline_modulate = NUMBER_COLOR
	label.no_depth_test = true
	label.render_priority = 2
	label.outline_render_priority = 1
	label.position = Vector3(-Places.CARD.x * 0.42, -Places.CARD.y * 0.42, 0.1)
	card.add_child(label)
	_cards.append(card)
	for corner in WRAPPED_CORNERS:
		_wrap(card, corner)


# The chain from the card `older` to the next newer one; `shot`: it shoots out before our eyes.
func _join(older: int, shot: bool) -> void:
	var from := _cards[older]
	var to := _cards[older - 1]
	var chain := SteelChain.new(_hold(from, to), _hold(to, from), Vector3.DOWN * SAG, POWER)
	_world.add_child(chain)
	_chains.append(chain)
	if shot:
		chain.shoot()


# A chain wound twice around one corner of a card.
func _wrap(card: Card3D, corner: Vector2) -> void:
	# In a node of its own size: on a small card the links are only a little thinner than on a large one.
	var holder := Node3D.new()
	var thick := clampf(card.scale.x / FULL_SIZE, THINNEST, 1.0) / card.scale.x
	holder.scale = Vector3.ONE * thick
	card.add_child(holder)
	var half := Places.CARD / 2 / thick
	var edge := half * corner
	for i in WRAPS.size():
		var from := Vector3(edge.x - corner.x * WRAPS[i].x, edge.y + corner.y * SteelChain.WIRE, BEHIND)
		var to := Vector3(edge.x + corner.x * SteelChain.WIRE, edge.y - corner.y * WRAPS[i].y, BEHIND)
		var chain := SteelChain.new(from, to, Vector3.BACK * (WRAP_BULGE + i * WRAP_STEP), POWER)
		holder.add_child(chain)
		chain.shade(FACE, half)


# The corner of a card that is nearest to another card.
func _hold(card: Card3D, other: Card3D) -> Vector3:
	var way := other.position - card.position
	var corner := CORNER * Places.CARD * Vector2(signf(way.x), signf(way.y))
	return card.transform * Vector3(corner.x, corner.y, 0) + Vector3.FORWARD * SteelChain.BEND


func _close() -> void:
	_fade = create_tween()
	_fade.tween_property(self, "modulate:a", 0.0, FADE_TIME)
	await _fade.finished
	visible = false
	_clear()


func _clear() -> void:
	# Without a type: a chain that burst has removed itself, and a typed loop would stop at it.
	for node in _cards + _chains:
		if is_instance_valid(node):
			node.queue_free()
	_cards.clear()
	_chains.clear()
