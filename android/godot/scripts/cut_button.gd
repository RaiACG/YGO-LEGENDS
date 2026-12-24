class_name CutButton
extends CutPanel
## A button in the shape of CutPanel. `pressed` fires when a tap ends on it.

signal pressed

const CORNER := 9.0
const PRESS_TIME := 0.09
const PRESSED_SCALE := 0.94
const LIGHT_INK := Color(0.95, 0.98, 1.0)
const DARK_INK := Color(0.17, 0.08, 0.01)
const PIP := Vector2(9, 3)

var text := "":
	set(value):
		text = value
		queue_redraw()
var font_size := 16
## Another typeface than the theme's, if any.
var face: Font
## A main button: polished metal with dark letters.
var primary := false:
	set(value):
		primary = value
		_look.set_shader_parameter("solid", float(value))
		ink = DARK_INK if value else LIGHT_INK
var ink := LIGHT_INK
## A row of small lights below the text, the first `lit` of them on (the turn's phases).
var pips := 0
var lit := 0:
	set(value):
		lit = value
		queue_redraw()
var _down := false


func _init(label := "", rim_color := Color(0.35, 0.75, 1.0, 0.9)) -> void:
	super(rim_color, CORNER)
	text = label
	mouse_filter = MOUSE_FILTER_STOP


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		var held := _down
		_down = event.pressed
		_react()
		if held and not _down and Rect2(Vector2.ZERO, size).has_point(event.position):
			pressed.emit()
		accept_event()


func _react() -> void:
	pivot_offset = size / 2
	_paint("fill_end", rim.darkened(0.25) if _down else fill_end)
	create_tween().tween_property(self, "scale", Vector2.ONE * (PRESSED_SCALE if _down else 1.0), PRESS_TIME)


func _draw() -> void:
	var font := face if face else get_theme_default_font()
	var line := font.get_string_size(text, HORIZONTAL_ALIGNMENT_CENTER, -1, font_size)
	var base := (size.y + font.get_ascent(font_size) - font.get_descent(font_size)) / 2 - (PIP.y if pips else 0.0)
	var at := Vector2((size.x - line.x) / 2, base)
	if primary:
		# The letters look pressed into the metal.
		draw_string(font, at + Vector2(0, 1.2), text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, Color(1, 0.95, 0.75, 0.7))
	draw_string(font, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, ink)
	for i in pips:
		var left := size.x / 2 + (i - pips / 2.0) * (PIP.x + 3)
		draw_rect(Rect2(Vector2(left, size.y - 10), PIP), rim if i < lit else Color(1, 1, 1, 0.16))
