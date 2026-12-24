class_name MenuTile
extends ColorRect
## A large menu button: a bright pane with a title, a line below it and a monster that steps out over its upper edge
## (tile.gdshader). Its entry comes from the list in home.gd.

signal pressed

const TILE := preload("res://shaders/tile.gdshader")
const PRESS_TIME := 0.12
const TITLE_SHARE := 0.34
const MAX_TITLE := 46.0
const MAX_SUBTITLE := 14.0
## How wide a small letter is for its size.
const TITLE_LETTER := 0.62
const SMALL_LETTER := 0.56
## The share of the pane that belongs to the words.
const WORDS := 0.85
## The slant of tile.gdshader, by the tile's height.
const SLANT := 0.18
const INDENT := 20.0

var _title: Label
var _subtitle: Label
var _look := ShaderMaterial.new()
var _headroom := 0.0
# The longest title and line that must fit, so that tiles of one size have letters of one size.
var _longest := Vector2.ZERO


func _init(hud: Hud, entry: Array, headroom: float, longest: Vector2) -> void:
	_longest = longest
	_headroom = headroom
	var tint: Color = entry[4]
	_look.shader = TILE
	_look.set_shader_parameter("picture", CardArt.hero(entry[2]))
	_look.set_shader_parameter("stance", entry[3])
	_look.set_shader_parameter("tint", tint)
	_look.set_shader_parameter("locked", 0.0 if entry[5] else 1.0)
	_look.set_shader_parameter("phase", float(entry[2] % 7))
	_look.set_shader_parameter("headroom", headroom)
	material = _look
	_title = hud.text_label(entry[0], 30)
	_subtitle = hud.text_label(entry[1], 13, tint.lightened(0.7))
	_title.add_theme_font_override("font", hud.headline)
	for text: Label in [_title, _subtitle]:
		text.add_theme_constant_override("outline_size", 6)
		text.add_theme_color_override("font_outline_color", Color(0.01, 0.02, 0.05, 0.8))
		add_child(text)
	# A size given before the tile is on screen sends no signal of its own.
	ready.connect(_place)
	resized.connect(_place)


func _place() -> void:
	_look.set_shader_parameter("size", size)
	var pane := size.y - _headroom
	var lean := SLANT * pane
	var room := (size.x - lean - 2 * INDENT) * WORDS
	var fitting := room / (_longest.x * TITLE_LETTER)
	var letters := minf(clampf(pane * TITLE_SHARE, 17.0, MAX_TITLE), fitting)
	_title.add_theme_font_size_override("font_size", int(letters))
	var small := room / (_longest.y * SMALL_LETTER)
	_subtitle.add_theme_font_size_override("font_size", int(minf(small, MAX_SUBTITLE)))
	_title.reset_size()
	_subtitle.reset_size()
	var top := (pane - _title.size.y - _subtitle.size.y) / 2
	# The lines follow the leaning edge.
	_title.position = Vector2(INDENT + lean * (1 - (top + _title.size.y / 2) / pane), top + _headroom)
	top += _title.size.y - 4
	_subtitle.position = Vector2(INDENT + lean * (1 - (top + _subtitle.size.y / 2) / pane), top + _headroom)


func _gui_input(event: InputEvent) -> void:
	if not event is InputEventMouseButton or event.button_index != MOUSE_BUTTON_LEFT:
		return
	pivot_offset = size / 2
	var tween := create_tween().set_parallel()
	tween.tween_property(self, "scale", Vector2.ONE * (0.975 if event.pressed else 1.0), PRESS_TIME)
	tween.tween_method(_light, 0.0 if event.pressed else 1.0, 1.0 if event.pressed else 0.0, PRESS_TIME)
	if not event.pressed and Rect2(Vector2.ZERO, size).has_point(event.position):
		pressed.emit()


func _light(amount: float) -> void:
	_look.set_shader_parameter("pressed", amount)
