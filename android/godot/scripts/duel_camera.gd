class_name DuelCamera
extends Camera3D
## The view over the table. It frames the whole field between the two hands on any display, and shakes on impact.

const FIELD_OF_VIEW := 38.0
const PITCH_WIDE := 50.0
const PITCH_TALL := 76.0
const FIT_STEPS := 24
const HAND_DEPTH := 6.0
const HAND_LEAN := 0.05
const SHAKE_FADE := 2.6
const MENU_SPOT := Vector3(0, 3.4, 11.5)
const MENU_VIEW := Vector3(0, 6.4, -27)
const MENU_DRIFT := Vector3(0.5, 0.25, 0)
const SWOOP_TIME := 1.5

var safe := Rect2()
var hand_height := 120.0
## Where the CPU's hand is shown, whole.
var far_hand_area := Rect2()
var lifted := -1
var _home := Transform3D()
var _shake := 0.0
# In the main menu the camera looks at the star and drifts.
var _in_menu := false
var _age := 0.0


func _ready() -> void:
	fov = FIELD_OF_VIEW
	near = 0.1
	far = 120.0


## Frames the field inside `area` (screen points).
func fit(area: Rect2, size: Vector2) -> void:
	var pitch := deg_to_rad(PITCH_TALL if size.y > size.x else PITCH_WIDE)
	basis = Basis(Vector3.RIGHT, -pitch)
	var distance := 18.0
	position = basis.z * distance
	for i in FIT_STEPS:
		var bounds := _field_bounds()
		var per_unit := size.y / (2.0 * distance * tan(deg_to_rad(fov) / 2))
		var miss := bounds.get_center() - area.get_center()
		position += (basis.x * miss.x - basis.y * miss.y) / per_unit
		var ratio := maxf(bounds.size.x / area.size.x, bounds.size.y / area.size.y)
		position += basis.z * distance * (ratio - 1.0) * 0.8
		distance *= 1.0 + (ratio - 1.0) * 0.8
	_home = transform


func _field_bounds() -> Rect2:
	var first := true
	var bounds := Rect2()
	for x: float in [-Places.MAT.x, Places.MAT.x]:
		for z: float in [-Places.MAT.y, Places.MAT.y]:
			var point := unproject_position(Vector3(x, 0, z))
			if first:
				bounds = Rect2(point, Vector2.ZERO)
				first = false
			bounds = bounds.expand(point)
	return bounds


## Where a hand card floats: in front of the camera, fanned along the bottom (the CPU's along the top).
func hand_place(player: int, index: int, count: int, face_up: bool) -> Transform3D:
	var near_side := player == 0
	var height := hand_height if near_side else far_hand_area.size.y
	var width := height / Places.CARD.y
	var room := safe.size.x * 0.62 if near_side else far_hand_area.size.x
	var step := minf(width * 1.06, (room - width) / maxf(count - 1, 1))
	var offset := index - (count - 1) / 2.0
	var middle := Vector2(safe.get_center().x + offset * step, safe.end.y - height * 0.5)
	if not near_side:
		middle = far_hand_area.get_center() + Vector2(offset * step, 0)
	else:
		middle.y += absf(offset) * height * 0.012
		if index == lifted:
			middle.y -= height * 0.22
	var depth := HAND_DEPTH - index * 0.02
	var view := get_viewport().get_visible_rect().size
	var unit := 2.0 * depth * tan(deg_to_rad(fov) / 2) / view.y
	var size := height * unit / Places.CARD.y
	var local := Vector3((middle.x - view.x / 2) * unit, (view.y / 2 - middle.y) * unit, -depth)
	var turn := Basis(Vector3.BACK, -offset * HAND_LEAN * (1.0 if near_side else -1.0))
	if not near_side:
		turn = turn * Basis(Vector3.BACK, PI)
	if not face_up:
		turn = turn * Basis(Vector3.UP, PI)
	return _home * Transform3D(turn.scaled_local(Vector3.ONE * size), local)


## Looks at the star and its rings, for the main menu.
func enter_menu() -> void:
	_in_menu = true
	_look_at_star()


## Flies from the main menu's view down to the table.
func swoop() -> void:
	_in_menu = false
	var from := transform
	create_tween().tween_method(func(t: float) -> void: transform = from.interpolate_with(_home, t), 0.0, 1.0, SWOOP_TIME) \
			.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)


func _look_at_star() -> void:
	var drift := MENU_DRIFT * Vector3(sin(_age * 0.17), sin(_age * 0.23), 0)
	look_at_from_position(MENU_SPOT + drift, MENU_VIEW)


func shake(strength: float) -> void:
	_shake = maxf(_shake, strength)


func _process(delta: float) -> void:
	if _in_menu:
		_age += delta
		_look_at_star()
		return
	if _shake <= 0.0:
		return
	_shake = maxf(_shake - delta * SHAKE_FADE * maxf(_shake, 0.05), 0.0)
	if _shake < 0.004:
		_shake = 0.0
	var jolt := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * _shake
	transform = _home.translated_local(jolt)


## The corners of a card or zone on screen, for taps.
func outline(place: Transform3D, size: Vector2) -> PackedVector2Array:
	var points := PackedVector2Array()
	for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
		points.append(unproject_position(place * Vector3(corner.x * size.x / 2, corner.y * size.y / 2, 0)))
	return points
