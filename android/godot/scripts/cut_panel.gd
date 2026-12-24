class_name CutPanel
extends Control
## A pane of smoked glass in a metal frame with two cut corners (glass_panel.gdshader), the shape every panel and
## button of the game shares. The glass is a sheet of its own behind the panel, so text on the panel stays plain.

const GLASS := preload("res://shaders/glass_panel.gdshader")

var fill := Color(0.03, 0.045, 0.085, 0.92):
	set(value):
		fill = value
		_paint("fill", value)
var fill_end := Color(0.05, 0.08, 0.15, 0.92):
	set(value):
		fill_end = value
		_paint("fill_end", value)
var rim := Color(0.35, 0.75, 1.0, 0.75):
	set(value):
		rim = value
		_paint("rim", value)
var _glass := ColorRect.new()
var _look := ShaderMaterial.new()


func _init(rim_color := Color(0.35, 0.75, 1.0, 0.75), corner := 10.0) -> void:
	_look.shader = GLASS
	_look.set_shader_parameter("cut", corner)
	_look.set_shader_parameter("phase", randf())
	_glass.material = _look
	_glass.show_behind_parent = true
	_glass.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_glass)
	# A size given before the panel is on screen sends no signal of its own.
	ready.connect(_fit)
	resized.connect(_fit)
	rim = rim_color
	fill = fill
	fill_end = fill_end


## Cuts a picture that begins at `place` on a panel to the panel's shape. look: a material that includes
## framed.gdshaderinc.
static func frame(look: ShaderMaterial, place: Vector2, panel: Vector2, corner := 10.0) -> void:
	look.set_shader_parameter("frame", panel)
	look.set_shader_parameter("frame_place", place)
	look.set_shader_parameter("frame_cut", corner)


func _paint(part: String, color: Color) -> void:
	_look.set_shader_parameter(part, color)


func _fit() -> void:
	_glass.size = size
	_look.set_shader_parameter("size", size)
