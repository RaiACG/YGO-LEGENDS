class_name DuelCamera
extends Camera3D
## The view over the table. It frames the whole field between the two hands on any display, moves in
## on what the director shows (director.gd) and shakes on impact.

## It has moved, after everything else of this frame.
signal moved

const FIELD_OF_VIEW := 38.0
const PITCH_WIDE := 50.0
const PITCH_TALL := 76.0
const FIT_STEPS := 24
const HAND_DEPTH := 6.0
const HAND_LEAN := 0.05
const SHAKE_FADE := 2.6
## How far the hands move to leave the view, in card heights.
const HAND_AWAY := 2.2
## How much closer still it comes on an upright display, where the table is small.
const CLOSER_WHEN_TALL := 0.12
## The opening hand, held up: its distance, heights as shares of the view's, widths as shares of its room.
const DEAL_DEPTH := 5.5
const DEAL_ROOM := 0.84
const DEAL_HEIGHT := 0.38
const DEAL_LEAST := 2.6 # cards that must fit side by side
const DEAL_GAP := 1.05
const DEAL_RISE := 0.03
const DEAL_BEND := 0.03
const DEAL_LEAN := 0.05
const MENU_SPOT := Vector3(0, 3.4, 11.5)
const MENU_VIEW := Vector3(0, 6.4, -27)
const MENU_DRIFT := Vector3(0.5, 0.25, 0)
const SWOOP_TIME := 1.5

var safe := Rect2()
var hand_height := 120.0
## Where the CPU's hand is shown, whole.
var far_hand_area := Rect2()
var lifted := -1
## Whether the hands have left the view.
var hands_away := false
var _home := Transform3D()
# Where the camera is before it shakes, and the pitch it rests at.
var _view := Transform3D()
var _pitch := 0.0
var _flight: Tween
var _is_away := false
var _shake := 0.0
# In the main menu the camera looks at the star and drifts.
var _in_menu := false
var _age := 0.0


## How far in front of the camera a point is.
func depth_of(point: Vector3) -> float:
	return (point - position).dot(-basis.z.normalized())


func _notification(what: int) -> void:
	if what == NOTIFICATION_TRANSFORM_CHANGED:
		if attributes:
			attributes.dof_blur_far_distance = Lavish.blur_from(self)
		moved.emit()


## Whether the distance behind the table is soft; the menus' picture is sharp all over.
func look_through(soft: bool) -> void:
	attributes = Lavish.eye(self) if soft else null


func _ready() -> void:
	set_notify_transform(true)
	fov = FIELD_OF_VIEW
	near = 0.1
	far = 120.0


## Frames the field inside `area` (screen points).
func fit(area: Rect2, size: Vector2) -> void:
	_pitch = deg_to_rad(PITCH_TALL if size.y > size.x else PITCH_WIDE)
	basis = Basis(Vector3.RIGHT, -_pitch)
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
	if _is_away:
		transform = _view
		return
	# A flight still under way would end where the field was seen on the display's former size, for good.
	if _flight:
		_flight.kill()
	_view = _home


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
	if hands_away:
		middle.y += height * HAND_AWAY * (1.0 if near_side else -1.0)
	var depth := HAND_DEPTH - index * 0.02
	var view := get_viewport().get_visible_rect().size
	var unit := 2.0 * depth * tan(deg_to_rad(FIELD_OF_VIEW) / 2) / view.y
	var size := height * unit / Places.CARD.y
	var local := Vector3((middle.x - view.x / 2) * unit, (view.y / 2 - middle.y) * unit, -depth)
	var turn := Basis(Vector3.BACK, -offset * HAND_LEAN * (1.0 if near_side else -1.0))
	if not near_side:
		turn = turn * Basis(Vector3.BACK, PI)
	if not face_up:
		turn = turn * Basis(Vector3.UP, PI)
	return _home * Transform3D(turn.scaled_local(Vector3.ONE * size), local)


## Where a card of the opening hand is held up: in a wide fan in the middle of the view.
func deal_place(index: int, count: int) -> Transform3D:
	var view := get_viewport().get_visible_rect().size
	var tall := 2.0 * DEAL_DEPTH * tan(deg_to_rad(FIELD_OF_VIEW) / 2)
	var room := tall * view.x / view.y * DEAL_ROOM
	# Side by side, or overlapping when the display is narrow.
	var height := minf(tall * DEAL_HEIGHT, room / DEAL_LEAST * Places.CARD.y / Places.CARD.x)
	var width := height * Places.CARD.x / Places.CARD.y
	var step := minf(width * DEAL_GAP, (room - width) / maxf(count - 1, 1))
	var offset := index - (count - 1) / 2.0
	var spot := Vector3(offset * step, DEAL_RISE * tall - absf(offset) * height * DEAL_BEND, -DEAL_DEPTH + index * 0.02)
	var turn := Basis(Vector3.BACK, -offset * DEAL_LEAN)
	return _home * Transform3D(turn.scaled_local(Vector3.ONE * height / Places.CARD.y), spot)


## Looks at the star and its rings, for the main menu.
func enter_menu() -> void:
	_in_menu = true
	_is_away = false
	hands_away = false
	if _flight:
		_flight.kill()
	_look_at_star()


## Flies from the main menu's view down to the table.
func swoop() -> void:
	_in_menu = false
	_view = transform
	_is_away = true
	rest(SWOOP_TIME)


## Moves in on a place: `closer` and `lower` are shares of the way there and of the pitch, `turn` goes around it.
func focus(at: Vector3, closer: float, lower: float, turn: float, time: float) -> void:
	var sight := Basis(Vector3.UP, turn) * Basis(Vector3.RIGHT, -_pitch * (1.0 - lower))
	if _pitch > deg_to_rad(PITCH_WIDE):
		closer += CLOSER_WHEN_TALL
	var distance := _home.origin.distance_to(at) * (1.0 - closer)
	_is_away = true
	_fly(Transform3D(sight, at + sight.z * distance), time)


## Goes back to where the whole field is seen.
func rest(time: float) -> void:
	if not _is_away:
		return
	_is_away = false
	_fly(_home, time)


func _fly(to: Transform3D, time: float) -> void:
	if _flight:
		_flight.kill()
	var from := _view
	_flight = create_tween()
	var see := func(share: float) -> void:
		_view = from.interpolate_with(to, share)
		transform = _view
	_flight.tween_method(see, 0.0, 1.0, time).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)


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
	transform = _view.translated_local(jolt)


## The corners of a card or zone on screen, for taps.
func outline(place: Transform3D, size: Vector2) -> PackedVector2Array:
	var points := PackedVector2Array()
	for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
		points.append(unproject_position(place * Vector3(corner.x * size.x / 2, corner.y * size.y / 2, 0)))
	return points
