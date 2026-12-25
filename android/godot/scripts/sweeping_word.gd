class_name SweepingWord
extends Label
## Words larger than life that shoot across the display, slow down in its middle and shoot out again: DIRECT ATTACK.

const LETTERS := 0.13 # of the display's width
const FILL := 0.84 # the most of that width that the words take
const REFERENCE := 100
const PLACE := 0.52 # of their middle, as a share of its height
const COME_TIME := 0.14
const DRIFT_TIME := 0.42
const GO_TIME := 0.14
const DRIFT := 0.05 # of the display's width
const OUTLINE := 0.1 # of a letter


## `side`: 1 when they come from the right, -1 from the left.
func play(hud: Hud, words: String, color: Color, side: float) -> void:
	var view := get_parent_control().size
	var wide := hud.headline.get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, REFERENCE).x / REFERENCE
	var letters := int(view.x * minf(LETTERS, FILL / wide))
	text = words
	mouse_filter = MOUSE_FILTER_IGNORE
	add_theme_font_override("font", hud.headline)
	add_theme_font_size_override("font_size", letters)
	add_theme_constant_override("outline_size", int(letters * OUTLINE))
	add_theme_color_override("font_outline_color", color)
	reset_size()
	var middle := (view.x - size.x) / 2
	position = Vector2(middle + side * view.x, view.y * PLACE - size.y / 2)
	var tween := create_tween()
	for step: Array in [[DRIFT, COME_TIME], [-DRIFT, DRIFT_TIME], [-1.0, GO_TIME]]:
		tween.tween_property(self, "position:x", middle + side * view.x * step[0], step[1])
	tween.tween_callback(queue_free)
