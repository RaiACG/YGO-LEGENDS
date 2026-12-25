class_name AimLine
extends MeshInstance3D
## The line of light that points from an attacking monster to its target. It stays until the blow falls or the attack is
## stopped, so that it is clear what a response is asked for.

const SHADER := preload("res://shaders/aim.gdshader")
const WIDTH := 0.62
const HEIGHT := Vector3.UP * 0.35
const SHOOT_TIME := 0.2
const FADE_TIME := 0.15

var _look := ShaderMaterial.new()


func _init(from: Vector3, to: Vector3, color: Color, toward_camera: Vector3) -> void:
	var way := to - from
	var quad := QuadMesh.new()
	quad.size = Vector2(way.length(), WIDTH)
	mesh = quad
	_look.shader = SHADER
	_look.set_shader_parameter("tint", color)
	_look.set_shader_parameter("span", way.length() / WIDTH)
	material_override = _look
	basis = Effects.ribbon(way.normalized(), toward_camera)
	position = (from + to) / 2 + HEIGHT


func _ready() -> void:
	_run("reach", 0.0, 1.0, SHOOT_TIME)


func fade() -> void:
	_run("seen", 1.0, 0.0, FADE_TIME).tween_callback(queue_free)


func _run(parameter: String, from: float, to: float, time: float) -> Tween:
	var tween := create_tween()
	tween.tween_method(func(v: float) -> void: _look.set_shader_parameter(parameter, v), from, to, time)
	return tween
