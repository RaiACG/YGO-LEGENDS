class_name ScreenFx
extends CanvasLayer
## What a blow does to the whole picture (impact.gdshader): a ripple, cracked glass, a red edge, drawn speed lines, a
## moment in ink. Off while nothing
## happens, as it costs a copy of the screen.

const IMPACT := preload("res://shaders/impact.gdshader")
# Under the panels and buttons, which must hold still.
const LAYER := 0
const WAVE_TIME := 0.55
const CRACK_TIME := 0.9
const PAIN_TIME := 0.8

var _pane := ColorRect.new()
var _look := ShaderMaterial.new()
var _active := 0


func _ready() -> void:
	layer = LAYER
	_look.shader = IMPACT
	_pane.material = _look
	_pane.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_pane.set_anchors_preset(Control.PRESET_FULL_RECT)
	_pane.visible = false
	add_child(_pane)


# Runs one of the shader's values from one number to another.
func _run(parameter: String, from: float, to: float, time: float) -> void:
	_active += 1
	_pane.visible = true
	_look.set_shader_parameter("size", _pane.size)
	var tween := create_tween()
	tween.tween_method(func(v: float) -> void: _look.set_shader_parameter(parameter, v), from, to, time) \
			.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	tween.tween_callback(func() -> void:
		_active -= 1
		_pane.visible = _active > 0)


## A ripple from a point on the display.
func wave(at: Vector2, strength := 1.0) -> void:
	_look.set_shader_parameter("centre", at / _pane.size)
	_look.set_shader_parameter("strength", strength)
	_run("wave", 0.0, 1.0, WAVE_TIME)


## The display cracks like glass around a point and heals.
func crack(at: Vector2) -> void:
	wave(at, 1.4)
	_run("crack", 1.0, 0.0, CRACK_TIME)


## Speed lines close in on a point on the display, stay for `time` and vanish.
func rush(at: Vector2, time: float) -> void:
	_look.set_shader_parameter("rush_centre", at / _pane.size)
	_run("rush", 1.0, 0.0, time)


## The picture turns into a drawing of two colours around a point, until `dry`.
func ink(at: Vector2, color: Color) -> void:
	_active += 1
	_pane.visible = true
	_look.set_shader_parameter("size", _pane.size)
	_look.set_shader_parameter("rush_centre", at / _pane.size)
	_look.set_shader_parameter("ink_color", color)
	_look.set_shader_parameter("ink", 1.0)


func dry() -> void:
	_look.set_shader_parameter("ink", 0.0)
	_active -= 1
	_pane.visible = _active > 0


func pain(amount: float) -> void:
	_run("pain", amount, 0.0, PAIN_TIME)
