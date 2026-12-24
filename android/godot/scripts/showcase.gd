class_name Showcase
extends Node3D
## The main menu's centrepiece: a card whose artwork breaks its frame hovers before the star, sways, and spins to the next.

const FIRST := 30397786 # Blue-Eyes White Dragon, the White Phantom Beast
const STAY := 7.0
const SPIN_TIME := 0.9
const SWAY := 0.38
const BOB := 0.03
const DEPTH := 6.0
const FILL := 0.86
## Tilting the phone and dragging a finger turn the card.
const TILT := 0.5
const TILT_FOLLOW := 5.0
const DRAG := 0.012
const DRAG_RETURN := 2.0
const GRAVITY := 9.8
const FOIL := 1.0

var _card: Card3D
var _effects: Effects
var _codes: Array[int] = []
var _shown := 0
var _age := 0.0
var _spin := 0.0
var _tilt := Vector2.ZERO
var _held := Vector2.ZERO # how the phone is usually held
var _drag := 0.0
var _camera: Camera3D
var _area := Rect2()


func _init(art: CardArt, effects: Effects) -> void:
	_effects = effects
	_codes.assign(art.overframe_codes())
	# The dragon first, then any order.
	_codes.shuffle()
	_codes.erase(FIRST)
	_codes.push_front(FIRST)
	_card = Card3D.new(art)
	add_child(_card)
	_card.show_code(FIRST)


func _process(delta: float) -> void:
	if not visible or not _camera:
		return
	_age += delta
	_follow_camera()
	_read_tilt(delta)
	_card.position.y = sin(_age * 0.9) * BOB
	_card.rotation = Vector3(sin(_age * 0.6) * 0.05 + _tilt.y, sin(_age * 0.55) * SWAY + _spin + _tilt.x + _drag, 0)


# Follows how far the phone leans from the way it is held; without a sensor nothing happens.
func _read_tilt(delta: float) -> void:
	var gravity := Input.get_gravity() / GRAVITY
	var lean := Vector2(gravity.x, gravity.y)
	_held = _held.lerp(lean, minf(delta * 0.4, 1.0))
	_tilt = _tilt.lerp((lean - _held) * TILT, minf(delta * TILT_FOLLOW, 1.0))
	_drag = lerpf(_drag, 0.0, minf(delta * DRAG_RETURN, 1.0))


func _unhandled_input(event: InputEvent) -> void:
	if visible and event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
		_drag = clampf(_drag + event.relative.x * DRAG, -PI, PI)


func _ready() -> void:
	_card.foil(FOIL)
	var timer := Timer.new()
	timer.timeout.connect(_next)
	add_child(timer)
	timer.start(STAY)


## Puts the card in front of `camera`, filling `area` (screen points).
func stand(camera: Camera3D, area: Rect2) -> void:
	_camera = camera
	_area = area


func _follow_camera() -> void:
	var view := get_viewport().get_visible_rect().size
	var unit := 2.0 * DEPTH * tan(deg_to_rad(_camera.fov) / 2) / view.y
	var height := minf(_area.size.y, _area.size.x * Places.CARD.y) * FILL * unit
	global_basis = _camera.global_basis.scaled_local(Vector3.ONE * height / Places.CARD.y)
	global_position = _camera.project_position(_area.get_center(), DEPTH)


func _next() -> void:
	if not visible:
		return
	_shown = (_shown + 1) % _codes.size()
	var tween := create_tween()
	tween.tween_property(self, "_spin", PI, SPIN_TIME / 2).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)
	# Its back faces the player now.
	tween.tween_callback(func() -> void:
		_card.show_code(_codes[_shown])
		_card.foil(FOIL))
	tween.tween_callback(func() -> void: _effects.sparks(global_position, Color(0.6, 0.8, 1.0), 60, 5.0))
	tween.tween_property(self, "_spin", TAU, SPIN_TIME / 2).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tween.tween_callback(func() -> void: _spin = 0.0)
