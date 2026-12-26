class_name FlyingNumber
extends Label
## Life Points that change: the number slams onto the loser's side of the table, then flies into their plate.

const LETTERS := 0.15 # of the field's shorter side
const HALF_WIDTH := 1.5 # of a letter, for five characters
const OUTLINE := 0.2 # of a letter
const LEAN := -0.07
const SLAM_SCALE := 2.6
const SLAM_TIME := 0.14
const REST := 0.3
const FLY_TIME := 0.2
const FLY_SCALE := 0.35
## From the slam until it has reached the plate.
const TIME := SLAM_TIME + REST + FLY_TIME


func _init(amount: int, letters: int, color: Color) -> void:
	text = "%+d" % amount
	mouse_filter = MOUSE_FILTER_IGNORE
	add_theme_font_override("font", LifePlate.NUMBERS)
	add_theme_font_size_override("font_size", letters)
	add_theme_color_override("font_color", color)
	add_theme_color_override("font_outline_color", color.darkened(0.88))
	add_theme_constant_override("outline_size", int(letters * OUTLINE))
	rotation = LEAN


## `arrived` is called as it reaches the plate.
func play(from: Vector2, plate: Vector2, arrived: Callable) -> void:
	reset_size()
	pivot_offset = size / 2
	position = from - size / 2
	scale = Vector2.ONE * SLAM_SCALE
	modulate.a = 0.0
	var tween := create_tween()
	tween.tween_property(self, "scale", Vector2.ONE, SLAM_TIME).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
	tween.parallel().tween_property(self, "modulate:a", 1.0, SLAM_TIME * 0.5)
	tween.tween_interval(REST)
	tween.tween_property(self, "position", plate - size / 2, FLY_TIME).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)
	tween.parallel().tween_property(self, "scale", Vector2.ONE * FLY_SCALE, FLY_TIME).set_ease(Tween.EASE_IN)
	tween.tween_callback(arrived)
	tween.tween_callback(queue_free)
