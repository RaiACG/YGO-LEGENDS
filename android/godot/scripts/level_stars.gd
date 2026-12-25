class_name LevelStars
extends Control
## The level of a summoned ace: its stars light up one after the other. An Xyz Monster's rank has dark stars.

const STEP := 0.045
const POP := 0.16
const GAP := 0.22 # between two stars, by a star's size
const POINTS := 5
const INNER := 0.46 # of a star's inner corners, by its outer ones
const LEVEL := [Color(1.0, 0.62, 0.1), Color(1.0, 0.95, 0.55)] # the coin and its star
const RANK := [Color(0.07, 0.06, 0.12), Color(1.0, 0.84, 0.4)]

var _count := 0
var _star := 0.0
var _colors: Array = LEVEL
var _time := 0.0


func _init(count: int, star: float, rank: bool) -> void:
	_count = count
	_star = star
	_colors = RANK if rank else LEVEL
	mouse_filter = MOUSE_FILTER_IGNORE
	size = Vector2(star * (count + GAP * (count - 1)), star)


## Lights the stars up after `delay`.
func play(delay: float) -> void:
	var length := STEP * _count + POP
	create_tween().tween_method(_set_time, 0.0, length, length).set_delay(delay)


func _set_time(time: float) -> void:
	_time = time
	queue_redraw()


func _draw() -> void:
	for i in _count:
		var share := clampf((_time - i * STEP) / POP, 0.0, 1.0)
		if share <= 0.0:
			continue
		var at := Vector2(_star * (0.5 + i * (1.0 + GAP)), _star / 2)
		# Each flares up white and settles.
		var fresh := 1.0 - share
		var half := _star / 2 * (1.0 + fresh * 0.9)
		draw_circle(at, half * 1.08, Color(_colors[1], share), true, -1.0, true)
		draw_circle(at, half * 0.94, Color((_colors[0] as Color).lerp(Color.WHITE, fresh), share), true, -1.0, true)
		draw_colored_polygon(_star_shape(at, half * 0.78), Color((_colors[1] as Color).lerp(Color.WHITE, fresh), share))


func _star_shape(at: Vector2, half: float) -> PackedVector2Array:
	var corners := PackedVector2Array()
	for i in POINTS * 2:
		corners.append(at + Vector2.UP.rotated(i * PI / POINTS) * half * (INNER if i % 2 else 1.0))
	return corners
