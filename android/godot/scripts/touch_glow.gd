class_name TouchGlow
extends Control
## A small burst of light under the finger, everywhere in the game.

const TIME := 0.4
const RADIUS := 30.0
const RAYS := 6
const COLOR := Color(0.6, 0.88, 1.0)

var _touches: Array[Dictionary] = []


func _ready() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	set_anchors_preset(PRESET_FULL_RECT)


func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		_touches.append({"at": event.position, "age": 0.0})


func _process(delta: float) -> void:
	if _touches.is_empty():
		return
	for touch in _touches:
		touch.age += delta / Engine.time_scale / TIME
	_touches = _touches.filter(func(touch: Dictionary) -> bool: return touch.age < 1.0)
	queue_redraw()


func _draw() -> void:
	for touch in _touches:
		var grown := 1.0 - pow(1.0 - touch.age, 3.0)
		var color := Color(COLOR, (1.0 - touch.age) * 0.9)
		draw_arc(touch.at, RADIUS * grown, 0, TAU, 32, color, 2.0 * (1.0 - touch.age) + 0.5, true)
		for i in RAYS:
			var way := Vector2.from_angle(i * TAU / RAYS + 0.4)
			draw_line(touch.at + way * RADIUS * grown * 0.9, touch.at + way * RADIUS * grown * 1.35, color, 1.5, true)
