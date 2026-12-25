class_name FinalBlow
extends Control
## Ribbons that run along both sides of the display while an attack is under way that would end the duel.

const WORDS := "FINAL BLOW!   "
const WIDTH := 0.055 # of the display's longer side
const LETTERS := 0.62 # of a ribbon's width
const PACE := 130.0 # how far they run in a second
const EDGE := 3.0
const INK := Color(0.05, 0.02, 0.04)
const COME_TIME := 0.18
const GO_TIME := 0.22

var _font: Font
var _color: Color
var _run := 0.0
# How far the ribbons have come in: 0 to 1.
var _shown := 0.0


func _init(font: Font, color: Color) -> void:
	_font = font
	_color = color
	mouse_filter = MOUSE_FILTER_IGNORE


func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	create_tween().tween_property(self, "_shown", 1.0, COME_TIME).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)


func leave() -> void:
	var tween := create_tween()
	tween.tween_property(self, "_shown", 0.0, GO_TIME).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
	tween.tween_callback(queue_free)


func _process(delta: float) -> void:
	_run += PACE * delta
	queue_redraw()


func _draw() -> void:
	var wide := maxf(size.x, size.y) * WIDTH
	_draw_ribbon(wide * (_shown - 0.5), PI / 2, wide)
	_draw_ribbon(size.x - wide * (_shown - 0.5), -PI / 2, wide)


# A ribbon around the upright line at `x`, whose words run along `turn`.
func _draw_ribbon(x: float, turn: float, wide: float) -> void:
	draw_set_transform(Vector2(x, size.y / 2), turn)
	var half := size.y / 2
	draw_rect(Rect2(-half, -wide / 2, size.y, wide), _color)
	for side: float in [-1.0, 1.0]:
		draw_rect(Rect2(-half, side * (wide / 2 - EDGE * 1.5) - EDGE / 2, size.y, EDGE), INK)
	var letters := int(wide * LETTERS)
	var step := _font.get_string_size(WORDS, HORIZONTAL_ALIGNMENT_LEFT, -1, letters).x
	var at := -half - fposmod(_run, step)
	while at < half:
		draw_string(_font, Vector2(at, letters * 0.36), WORDS, HORIZONTAL_ALIGNMENT_LEFT, -1, letters, INK)
		at += step
