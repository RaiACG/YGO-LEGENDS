class_name Showcase
extends Node3D
## What stands behind the menus: a deck's monster before its own scene (key_art.gdshader), or one card of the gallery as
## a foil card that follows a finger and the tilt of the phone.

const KEY_ART := preload("res://shaders/key_art.gdshader")
const STAY := 9.0
const CHANGE_TIME := 0.9
const SWAY := 0.3
const BOB := 0.03
const DEPTH := 6.0
const ART_DEPTH := 11.0
## Tilting the phone and dragging a finger turn the card.
const TILT := 0.5
const TILT_FOLLOW := 5.0
const DRAG := 0.012
const DRAG_RETURN := 1.4
const GRAVITY := 9.8
const FOIL := 1.0

var _art: CardArt
var _camera: Camera3D
var _spot := Rect2()
var _card_area := Rect2()
var _card: Card3D
var _picture := MeshInstance3D.new()
var _look := ShaderMaterial.new()
# What takes turns: card numbers, or files of the player's own pictures.
var _turns: Array = []
var _shown := 0
var _age := 0.0
var _tilt := Vector2.ZERO
var _held := Vector2.ZERO # how the phone is usually held
var _drag := Vector2.ZERO
var _change: Tween


func _init(art: CardArt) -> void:
	_art = art
	_card = Card3D.new(art)
	_card.visible = false
	add_child(_card)
	var mesh := QuadMesh.new()
	_picture.mesh = mesh
	_look.shader = KEY_ART
	_picture.material_override = _look
	_picture.sorting_offset = -100.0
	_picture.visible = false
	add_child(_picture)


func _ready() -> void:
	var timer := Timer.new()
	timer.timeout.connect(_next)
	add_child(timer)
	timer.start(STAY)


## Where a single card has room and, on the display, the monster of the key art stands.
func stand(camera: Camera3D, card_area: Rect2, spot: Rect2) -> void:
	_camera = camera
	_card_area = card_area
	_spot = spot


## The monsters of these cards in turn, beginning with the first; cards without a large artwork are left out.
func show_art(codes: Array) -> void:
	_card.visible = false
	var heroes: Array[int] = []
	heroes.assign(codes.filter(func(code: float) -> bool: return CardArt.has_hero(int(code))))
	if heroes:
		_take_turns(heroes, false)


## The player's own pictures in turn. They fill the display.
func show_pictures(files: Array[String]) -> void:
	_card.visible = false
	_take_turns(files, true)


func _take_turns(turns: Array, whole: bool) -> void:
	if turns == _turns:
		_picture.visible = true
		return
	_turns = turns
	_shown = 0
	# A file takes a moment to read; until then the old picture must not show.
	_picture.visible = false
	_with_picture(func(texture: Texture2D) -> void:
		_look.set_shader_parameter("whole", whole)
		_settle(texture)
		_picture.visible = true)


# Gives `take` the picture whose turn it is, unless something else is shown by then.
func _with_picture(take: Callable) -> void:
	var turns := _turns
	var turn: Variant = _turns[_shown]
	var take_in_time := func(texture: Texture2D) -> void:
		if turns == _turns and turn == _turns[_shown] and not _card.visible:
			take.call(texture)
	if turn is String:
		PictureBook.fetch(turn, take_in_time)
	else:
		take_in_time.call(CardArt.hero(turn))


func show_card(code: int) -> void:
	_picture.visible = false
	_card.visible = true
	_card.show_code(code)
	_card.foil(FOIL)
	_drag = Vector2.ZERO


func put_away() -> void:
	_card.visible = false
	_picture.visible = false


# Ends a change: the monster shown is the only one.
func _settle(texture: Texture2D) -> void:
	if _change:
		_change.kill()
	_look.set_shader_parameter("picture", texture)
	_look.set_shader_parameter("change", 0.0)


func _next() -> void:
	if not _picture.visible or _turns.size() < 2:
		return
	_shown = (_shown + 1) % _turns.size()
	_with_picture(_change_to)


func _change_to(texture: Texture2D) -> void:
	_look.set_shader_parameter("next", texture)
	_change = create_tween()
	_change.tween_method(func(v: float) -> void: _look.set_shader_parameter("change", v), 0.0, 1.0, CHANGE_TIME)
	_change.tween_callback(_settle.bind(texture))


func _process(delta: float) -> void:
	if not _camera or not (_card.visible or _picture.visible):
		return
	_age += delta
	_read_tilt(delta)
	if _picture.visible:
		var view := get_viewport().get_visible_rect().size
		_place(_picture, Rect2(Vector2.ZERO, view), ART_DEPTH, view.y)
		(_picture.mesh as QuadMesh).size = Vector2(view.aspect(), 1.0)
		var middle := _spot.get_center() / view.y
		_look.set_shader_parameter("aspect", view.aspect())
		_look.set_shader_parameter("spot", Vector3(middle.x, middle.y, _spot.size.y / view.y))
		_look.set_shader_parameter("lean", _tilt + Vector2(sin(_age * 0.21), cos(_age * 0.17)) * 0.3)
	else:
		_place(_card, _card_area, DEPTH, minf(_card_area.size.y, _card_area.size.x * Places.CARD.y) / Places.CARD.y)
		var turn := Vector3(
				sin(_age * 0.6) * 0.05 + _tilt.y + _drag.y, sin(_age * 0.55) * SWAY + _tilt.x + _drag.x, 0)
		_card.basis = _card.basis * Basis.from_euler(turn)
		_card.position += _camera.global_basis.y * sin(_age * 0.9) * BOB


# Puts a node before the camera at a place on the display; one unit of it becomes `points` high.
func _place(node: Node3D, area: Rect2, depth: float, points: float) -> void:
	var view := get_viewport().get_visible_rect().size
	var unit := 2.0 * depth * tan(deg_to_rad(_camera.fov) / 2) / view.y
	node.global_basis = _camera.global_basis.scaled_local(Vector3.ONE * points * unit)
	node.global_position = _camera.project_position(area.get_center(), depth)


# Follows how far the phone leans from the way it is held; without a sensor nothing happens.
func _read_tilt(delta: float) -> void:
	var gravity := Input.get_gravity() / GRAVITY
	var lean := Vector2(gravity.x, gravity.y)
	_held = _held.lerp(lean, minf(delta * 0.4, 1.0))
	_tilt = _tilt.lerp((lean - _held) * TILT, minf(delta * TILT_FOLLOW, 1.0))
	_drag = _drag.lerp(Vector2.ZERO, minf(delta * DRAG_RETURN, 1.0))


func _unhandled_input(event: InputEvent) -> void:
	if _card.visible and event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
		_drag += event.relative * DRAG
