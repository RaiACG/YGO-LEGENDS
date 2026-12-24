class_name LifePlate
extends CutPanel
## A duelist's name and Life Points. The number rolls to its new value and the bar drains behind it.

const FULL := 8000.0

var title := ""
var mirrored := false
var _shown := FULL
var _trail := FULL
var _tween: Tween


func _init(name_text: String, color: Color, right: bool) -> void:
	super(Color(color, 0.95), 14.0)
	title = name_text
	mirrored = right
	mouse_filter = MOUSE_FILTER_IGNORE


func set_life(value: float, time := 0.7) -> void:
	if is_equal_approx(value, _shown):
		return
	if _tween:
		_tween.kill()
	_tween = create_tween().set_parallel()
	_tween.tween_method(_roll, _shown, value, time)
	_tween.tween_method(func(v: float) -> void: _trail = v, _trail, value, time * 1.6).set_delay(0.25)


func _roll(value: float) -> void:
	_shown = value


func _process(_delta: float) -> void:
	if _tween and _tween.is_running():
		queue_redraw()


func _bar(share: float, color: Color) -> void:
	var width := (size.x - 24) * clampf(share, 0, 1)
	var left := size.x - 12 - width if mirrored else 12.0
	draw_rect(Rect2(left, size.y - 11, width, 5), color)


func _draw() -> void:
	super()
	var font := get_theme_default_font()
	var align := HORIZONTAL_ALIGNMENT_RIGHT if mirrored else HORIZONTAL_ALIGNMENT_LEFT
	draw_string(font, Vector2(12, 17), title, align, size.x - 24, 12, Color(rim.lightened(0.5), 0.95))
	draw_string(font, Vector2(12, size.y - 17), str(roundi(_shown)), align, size.x - 24, 27, Color.WHITE)
	_bar(1.0, Color(1, 1, 1, 0.1))
	_bar(_trail / FULL, Color(1.0, 0.85, 0.4, 0.9))
	_bar(_shown / FULL, rim)
