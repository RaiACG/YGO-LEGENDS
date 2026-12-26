class_name ChainMark
extends Node3D
## The number of a chain's link, as a coin of light over the card that made it. It bursts when that link takes effect.

const COLOR := Color(0.35, 0.95, 1.0)
const DISC := preload("res://shaders/chain_mark.gdshader")
const SIZE := 1.05
const HEIGHT := 0.35
## Nearer to the camera than this, as over a hand, it is smaller, so that it looks the same size everywhere.
const FULL_DEPTH := 14.0
const LETTERS := 120
const APPEAR_TIME := 0.24


func _init(number: int, font: Font) -> void:
	var disc := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * SIZE
	disc.mesh = quad
	var look := ShaderMaterial.new()
	look.shader = DISC
	look.set_shader_parameter("tint", COLOR)
	look.render_priority = 1
	disc.material_override = look
	add_child(disc)
	var label := Label3D.new()
	label.text = str(number)
	label.font = font
	label.font_size = LETTERS
	label.outline_size = 0
	label.pixel_size = 0.0042
	label.no_depth_test = true
	label.render_priority = 2
	label.position.z = 0.02
	add_child(label)


## Appears over `at`, turned to the camera.
func show_at(at: Vector3, camera: DuelCamera) -> void:
	global_transform = Transform3D(camera.global_basis.orthonormalized(), at + Vector3.UP * HEIGHT)
	scale = Vector3.ONE * 0.01
	var full := Vector3.ONE * minf(camera.depth_of(at) / FULL_DEPTH, 1.0)
	create_tween().tween_property(self, "scale", full, APPEAR_TIME).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func burst(effects: Effects) -> void:
	effects.flash(global_position, "star_09", SIZE * 2.6, Board.GOLD, 0.35)
	effects.sparks(global_position, Board.GOLD, 24, 4.0)
	queue_free()
