class_name FlyingWord
extends Control
## A word in large letters that tumble in as outlines, one after the other, fill with light and vanish the same way:
## CHAIN and RESOLVE.

const LETTER_DELAY := 0.035
const LAND_TIME := 0.2
const FILL_TIME := 0.1
const LEAVE_TIME := 0.12
const SCATTER := Vector2(0.5, 0.9) # how far a letter starts from its place, by its size
const TURN := 0.5
const START_SCALE := 1.5
const OUTLINE := 0.1 # of a letter, by its size
const SPACING := 0.02


## How long the word stands complete before it leaves is `rest`.
func play(hud: Hud, text: String, middle: Vector2, letters: int, color: Color, rest: float) -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	# Before the cards of the chain, which come to the front as they appear.
	z_index = 1
	var font := hud.headline
	var width := 0.0
	var starts: Array[float] = []
	for letter in text:
		starts.append(width)
		width += font.get_string_size(letter, HORIZONTAL_ALIGNMENT_LEFT, -1, letters).x + letters * SPACING
	var corner := middle - Vector2(width, font.get_height(letters)) / 2
	for i in text.length():
		var label := hud.text_label(text[i], letters, Color(1, 1, 1, 0))
		label.add_theme_font_override("font", font)
		label.add_theme_constant_override("outline_size", int(letters * OUTLINE))
		label.add_theme_color_override("font_outline_color", color)
		label.modulate.a = 0.0
		label.pivot_offset = Vector2(letters * 0.3, letters * 0.6)
		add_child(label)
		_fly(label, corner + Vector2(starts[i], 0), i, letters, rest + (text.length() - 1) * LETTER_DELAY)
	var end := create_tween()
	end.tween_interval(LAND_TIME + FILL_TIME + LEAVE_TIME + rest + 2 * text.length() * LETTER_DELAY)
	end.tween_callback(queue_free)


func _fly(label: Label, place: Vector2, i: int, letters: int, rest: float) -> void:
	# Every other letter comes from above, the rest from below.
	var side := 1.0 if i % 2 else -1.0
	label.position = place + Vector2(randf_range(0.0, SCATTER.x), side * SCATTER.y) * letters
	label.rotation = side * TURN
	label.scale = Vector2.ONE * START_SCALE
	var tween := label.create_tween()
	tween.tween_interval(i * LETTER_DELAY)
	tween.tween_property(label, "modulate:a", 1.0, LAND_TIME * 0.4)
	for step: Array in [["position", place], ["rotation", 0.0], ["scale", Vector2.ONE]]:
		tween.parallel().tween_property(label, step[0], step[1], LAND_TIME).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
	tween.tween_method(_fill.bind(label), 0.0, 1.0, FILL_TIME)
	tween.tween_interval(rest)
	tween.tween_method(_fill.bind(label), 1.0, 0.0, LEAVE_TIME)
	tween.parallel().tween_property(label, "modulate:a", 0.0, LEAVE_TIME).set_delay(LEAVE_TIME * 0.4)


func _fill(share: float, label: Label) -> void:
	label.add_theme_color_override("font_color", Color(1, 1, 1, share))
