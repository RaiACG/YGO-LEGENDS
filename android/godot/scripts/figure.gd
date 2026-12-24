class_name Figure
extends MeshInstance3D
## A monster that stands over its card on the field (figure.gdshader) and always faces the player.

const LOOK := preload("res://shaders/figure.gdshader")
const HEIGHT := 2.05
## The share of its height by which its middle stands above the card's.
const STAND := 0.4
const RISE_TIME := 0.35
const GUARD_SCALE := 0.86

var code := 0
var _card: Card3D
var _look := ShaderMaterial.new()
var _scale := 1.0


func _init(card: Card3D) -> void:
	_card = card
	code = card.code
	top_level = true
	mesh = QuadMesh.new()
	material_override = _look
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_look.shader = LOOK
	_look.set_shader_parameter("picture", CardArt.figure(code))
	_look.set_shader_parameter("phase", randf() * TAU)


func _ready() -> void:
	_process(0.0)
	var rise := func(share: float) -> void: _look.set_shader_parameter("shown", share)
	create_tween().tween_method(rise, 0.0, 1.0, RISE_TIME)


func guard(defending: bool) -> void:
	_scale = GUARD_SCALE if defending else 1.0
	_look.set_shader_parameter("guard", float(defending))


func _process(_delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	visible = _card.is_visible_in_tree()
	global_basis = camera.global_basis.scaled_local(Vector3.ONE * HEIGHT * _scale)
	global_position = _card.global_position + camera.global_basis.y * HEIGHT * _scale * STAND
	# Monsters nearer to the player stand before those behind them.
	sorting_offset = _card.global_position.z
