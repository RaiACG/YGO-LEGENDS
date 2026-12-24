class_name Portrait
extends ColorRect
## A card's artwork in a metal frame (portrait.gdshader), kept up to date when its scan arrives late.

const FRAME := preload("res://shaders/portrait.gdshader")
const CHOOSE_TIME := 0.16

var _look := ShaderMaterial.new()
var _hud: Hud
var _code := 0
# A large portrait shows the sharpest picture there is; a grid of those would fill the memory.
var _large := false


func _init(hud: Hud, code: int, foot := 0.45, corner := 12.0, large := false) -> void:
	_large = large
	_hud = hud
	_look.shader = FRAME
	_look.set_shader_parameter("foot", foot)
	_look.set_shader_parameter("cut", corner)
	material = _look
	mouse_filter = MOUSE_FILTER_IGNORE
	hud.art.changed.connect(_on_art_changed)
	resized.connect(_fit)
	ready.connect(_fit)
	show_code(code)


func show_code(code: int) -> void:
	_code = code
	_look.set_shader_parameter("window", Hud.portrait_uniform(code) if _large else Hud.window_uniform(code))
	_look.set_shader_parameter("picture", _hud.art.portrait(code) if _large else _hud.art.texture(code))


func _on_art_changed(code: int) -> void:
	if code == _code:
		show_code(code)


func _fit() -> void:
	_look.set_shader_parameter("size", size)


## Lights the frame up in gold, or puts it out.
func choose(chosen: bool) -> void:
	var from: float = _look.get_shader_parameter("chosen") if _look.get_shader_parameter("chosen") != null else 0.0
	var set_light := func(light: float) -> void: _look.set_shader_parameter("chosen", light)
	create_tween().tween_method(set_light, from, 1.0 if chosen else 0.0, CHOOSE_TIME)
