class_name Veil
extends MeshInstance3D
## Darkness between the table and a card that is held up in front of it. A child of the camera.

const SHADE := Color(0.01, 0.01, 0.05)
const DARKNESS := 0.6
const FALL_TIME := 0.16
const LIFT_TIME := 0.45
## Wide enough to cover any display from any depth over the table.
const SIZE := 60.0

var _look := StandardMaterial3D.new()
var _tween: Tween


func _init() -> void:
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * SIZE
	mesh = quad
	_look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_look.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_look.disable_fog = true
	_look.albedo_color = Color(SHADE, 0.0)
	material_override = _look
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	visible = false


## Darkens everything farther from the camera than `depth`.
func fall(depth: float) -> void:
	position.z = -depth
	visible = true
	_fade_to(DARKNESS, FALL_TIME)


func lift() -> void:
	if visible:
		_fade_to(0.0, LIFT_TIME).tween_callback(hide)


func _fade_to(alpha: float, time: float) -> Tween:
	if _tween:
		_tween.kill()
	_tween = create_tween()
	_tween.tween_property(_look, "albedo_color:a", alpha, time)
	return _tween
