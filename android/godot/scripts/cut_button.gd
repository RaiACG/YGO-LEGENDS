class_name CutButton
extends CutPanel
## A button in the shape of CutPanel. `pressed` fires when a tap ends on it.

signal pressed

var text := "":
	set(value):
		text = value
		queue_redraw()
var font_size := 16
var ink := Color(0.95, 0.98, 1.0)
var _down := false


func _init(label := "", rim_color := Color(0.35, 0.75, 1.0, 0.9)) -> void:
	super(rim_color, 9.0)
	text = label
	mouse_filter = MOUSE_FILTER_STOP


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			_down = true
		elif _down:
			_down = false
			if Rect2(Vector2.ZERO, size).has_point(event.position):
				pressed.emit()
		queue_redraw()
		accept_event()


func _draw() -> void:
	var normal := fill_end
	if _down:
		fill_end = rim.darkened(0.3)
	super()
	fill_end = normal
	var font := get_theme_default_font()
	var line := font.get_string_size(text, HORIZONTAL_ALIGNMENT_CENTER, -1, font_size)
	var base := (size.y + font.get_ascent(font_size) - font.get_descent(font_size)) / 2
	draw_string(font, Vector2((size.x - line.x) / 2, base), text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, ink)
