class_name MenuTile
extends ColorRect
## A large menu button: a card's artwork under glass (tile.gdshader) with a title and a line below it.

signal pressed

const TILE := preload("res://shaders/tile.gdshader")
const PRESS_TIME := 0.12
const TITLE_SHARE := 0.3
const MAX_TITLE := 40.0
const MAX_SUBTITLE := 14.0
## How wide a small letter is for its size.
const SMALL_LETTER := 0.56
## The slant of tile.gdshader, by the tile's height.
const SLANT := 0.24
const INDENT := 20.0

var _title: Label
var _subtitle: Label
var _look := ShaderMaterial.new()
var _hud: Hud
var _code := 0


func _init(hud: Hud, title: String, subtitle: String, code: int, tint: Color, locked := false) -> void:
	_hud = hud
	_code = code
	_look.shader = TILE
	_look.set_shader_parameter("tint", tint)
	_look.set_shader_parameter("locked", 1.0 if locked else 0.0)
	_look.set_shader_parameter("phase", float(code % 7))
	var window := Hud.ART_WINDOW
	_look.set_shader_parameter("window", Vector4(window.position.x, window.position.y, window.size.x, window.size.y))
	material = _look
	_title = hud.text_label(title, 30)
	_subtitle = hud.text_label(subtitle, 13, tint.lightened(0.45))
	_title.add_theme_font_override("font", hud.headline)
	for text: Label in [_title, _subtitle]:
		text.add_theme_constant_override("outline_size", 6)
		text.add_theme_color_override("font_outline_color", Color(0.01, 0.02, 0.05, 0.8))
		add_child(text)
	resized.connect(_place)


func _ready() -> void:
	_show_picture(_code)
	_hud.art.changed.connect(_show_picture)


func _show_picture(code: int) -> void:
	if code == _code:
		_look.set_shader_parameter("picture", _hud.art.texture(code))


func _place() -> void:
	_look.set_shader_parameter("size", size)
	var lean := SLANT * size.y
	var room := size.x - lean - 2 * INDENT
	var fitting := room / (_title.text.length() * Screens.LETTER)
	var letters := minf(clampf(size.y * TITLE_SHARE, 17.0, MAX_TITLE), fitting)
	_title.add_theme_font_size_override("font_size", int(letters))
	var small := room / (_subtitle.text.length() * SMALL_LETTER)
	_subtitle.add_theme_font_size_override("font_size", int(minf(small, MAX_SUBTITLE)))
	_title.reset_size()
	_subtitle.reset_size()
	var top := (size.y - _title.size.y - _subtitle.size.y) / 2
	# The lines follow the leaning edge.
	_title.position = Vector2(INDENT + lean * (1 - (top + _title.size.y / 2) / size.y), top)
	top += _title.size.y - 2
	_subtitle.position = Vector2(INDENT + lean * (1 - (top + _subtitle.size.y / 2) / size.y), top)


func _gui_input(event: InputEvent) -> void:
	if not event is InputEventMouseButton or event.button_index != MOUSE_BUTTON_LEFT:
		return
	pivot_offset = size / 2
	var tween := create_tween().set_parallel()
	tween.tween_property(self, "scale", Vector2.ONE * (0.97 if event.pressed else 1.0), PRESS_TIME)
	tween.tween_method(_light, 0.0 if event.pressed else 1.0, 1.0 if event.pressed else 0.0, PRESS_TIME)
	if not event.pressed and Rect2(Vector2.ZERO, size).has_point(event.position):
		pressed.emit()


func _light(amount: float) -> void:
	_look.set_shader_parameter("pressed", amount)
