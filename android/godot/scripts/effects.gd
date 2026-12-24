class_name Effects
extends Node3D
## Short-lived light on the field: shock rings, light columns, sparks and attack trails.

const RING := preload("res://shaders/ring.gdshader")
const BEAM := preload("res://shaders/beam.gdshader")


## A small additive quad that always faces the camera, for particles.
static func spark_mesh(size: float, color: Color) -> QuadMesh:
	var mesh := QuadMesh.new()
	mesh.size = Vector2.ONE * size
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	material.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	material.vertex_color_use_as_albedo = true
	material.albedo_color = color
	material.albedo_texture = _soft_dot()
	mesh.material = material
	return mesh


static var _dot: GradientTexture2D


static func _soft_dot() -> GradientTexture2D:
	if not _dot:
		_dot = GradientTexture2D.new()
		_dot.fill = GradientTexture2D.FILL_RADIAL
		_dot.fill_from = Vector2(0.5, 0.5)
		_dot.fill_to = Vector2(1.0, 0.5)
		_dot.gradient = Gradient.new()
		_dot.gradient.colors = PackedColorArray([Color.WHITE, Color(1, 1, 1, 0)])
	return _dot


func _shader_quad(shader: Shader, size: Vector2, color: Color, time: float) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	var mesh := QuadMesh.new()
	mesh.size = size
	var material := ShaderMaterial.new()
	material.shader = shader
	material.set_shader_parameter("tint", color)
	node.mesh = mesh
	node.material_override = material
	add_child(node)
	var tween := node.create_tween()
	tween.tween_method(func(age: float) -> void: material.set_shader_parameter("age", age), 0.0, 1.0, time)
	tween.tween_callback(node.queue_free)
	return node


func ring(at: Vector3, size: float, color: Color, time := 0.6) -> void:
	var node := _shader_quad(RING, Vector2.ONE * size, color, time)
	node.position = at + Vector3.UP * 0.05
	node.rotation.x = -PI / 2


## Two crossed columns, so the beam has body from any side.
func beam(at: Vector3, width: float, height: float, color: Color, time := 0.8) -> void:
	for turn: float in [0.0, PI / 2]:
		var node := _shader_quad(BEAM, Vector2(width, height), color, time)
		node.position = at + Vector3.UP * height / 2
		node.rotation.y = turn


func sparks(at: Vector3, color: Color, count := 40, speed := 5.0, size := 0.12) -> void:
	var burst := GPUParticles3D.new()
	burst.one_shot = true
	burst.explosiveness = 0.95
	burst.amount = count
	burst.lifetime = 0.8
	var motion := ParticleProcessMaterial.new()
	motion.direction = Vector3.UP
	motion.spread = 85.0
	motion.initial_velocity_min = speed * 0.3
	motion.initial_velocity_max = speed
	motion.gravity = Vector3(0, -7, 0)
	motion.damping_min = 1.0
	motion.damping_max = 3.0
	motion.scale_min = 0.4
	motion.scale_max = 1.4
	var fade := Gradient.new()
	fade.colors = PackedColorArray([Color.WHITE, color, Color(color, 0)])
	fade.offsets = PackedFloat32Array([0.0, 0.3, 1.0])
	var ramp := GradientTexture1D.new()
	ramp.gradient = fade
	motion.color_ramp = ramp
	burst.process_material = motion
	burst.draw_pass_1 = spark_mesh(size, Color.WHITE)
	burst.position = at
	add_child(burst)
	burst.emitting = true
	burst.finished.connect(burst.queue_free)
