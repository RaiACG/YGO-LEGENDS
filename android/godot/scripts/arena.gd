class_name Arena
extends Node3D
## The hall the duel stands in: a dark cathedral with stained-glass windows, pillars, light shafts and dust.

const FLOOR := preload("res://shaders/floor.gdshader")
const MAT := preload("res://shaders/mat.gdshader")
const WINDOW := preload("res://shaders/window.gdshader")
const SHAFT := preload("res://shaders/light_shaft.gdshader")
const BAYS := 6
const BAY_LENGTH := 6.5
const HALF_WIDTH := 13.0
const WALL_HEIGHT := 17.0
const FAR_END := -27.0
const NEAR_COLOR := Color(0.25, 0.6, 1.0)
const FAR_COLOR := Color(1.0, 0.28, 0.3)

var _environment: Environment
var _windows: Array[ShaderMaterial] = []
var _floor: ShaderMaterial
var _mats: Array[ShaderMaterial] = []
var _glare := 0.0


func _ready() -> void:
	_add_environment()
	_add_lights()
	_add_floor()
	var stone := StandardMaterial3D.new()
	stone.albedo_color = Color(0.07, 0.08, 0.12)
	stone.roughness = 0.75
	for bay in BAYS:
		var z := FAR_END + BAY_LENGTH * (bay + 0.5)
		for side: float in [-1.0, 1.0]:
			_add_window(Vector3(side * HALF_WIDTH, 8.0, z), -side * PI / 2, Vector2(3.6, 13.0), bay + side * 9)
			_add_pillar(Vector3(side * (HALF_WIDTH - 0.8), 0, z - BAY_LENGTH / 2), stone)
			_add_shaft(Vector3(side * (HALF_WIDTH - 3.5), 5.6, z), side, bay)
		for side: float in [-1.0, 1.0]:
			_add_box(Vector3(side * (HALF_WIDTH + 0.4), WALL_HEIGHT / 2, z), Vector3(0.3, WALL_HEIGHT, BAY_LENGTH), stone)
	_add_box(Vector3(0, WALL_HEIGHT / 2, FAR_END - 0.4), Vector3(HALF_WIDTH * 2, WALL_HEIGHT * 1.4, 0.3), stone)
	_add_window(Vector3(0, 9.5, FAR_END), 0, Vector2(9.0, 17.0), 40.0)
	for side: float in [-1.0, 1.0]:
		_add_window(Vector3(side * 8.0, 7.5, FAR_END), 0, Vector2(4.0, 12.0), 41.0 + side)
	_add_dust()


func _add_environment() -> void:
	_environment = Environment.new()
	_environment.background_mode = Environment.BG_COLOR
	_environment.background_color = Color(0.008, 0.012, 0.028)
	_environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_environment.ambient_light_color = Color(0.45, 0.55, 0.8)
	_environment.ambient_light_energy = 0.55
	_environment.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	_environment.glow_enabled = true
	_environment.glow_intensity = 0.55
	_environment.glow_bloom = 0.04
	_environment.glow_hdr_threshold = 1.0
	var node := WorldEnvironment.new()
	node.environment = _environment
	add_child(node)


func _add_lights() -> void:
	var key := DirectionalLight3D.new()
	key.rotation_degrees = Vector3(-62, 28, 0)
	key.light_color = Color(1.0, 0.95, 0.86)
	key.light_energy = 0.9
	key.shadow_enabled = true
	key.directional_shadow_max_distance = 30.0
	add_child(key)
	for lamp: Array in [[Vector3(0, 3.5, 8.5), NEAR_COLOR], [Vector3(0, 4.5, -9), FAR_COLOR]]:
		var light := OmniLight3D.new()
		light.position = lamp[0]
		light.light_color = lamp[1]
		light.light_energy = 2.2
		light.omni_range = 13.0
		add_child(light)


func _add_floor() -> void:
	var plane := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = Vector2(HALF_WIDTH * 2, 60)
	var material := ShaderMaterial.new()
	material.shader = FLOOR
	plane.mesh = mesh
	plane.material_override = material
	add_child(plane)
	_floor = material
	for player in 2:
		_add_mat(player)


func _add_mat(player: int) -> void:
	var size := Vector2(Places.HALF_WIDTH * 2 + 0.8, Places.HALF_DEPTH + 0.12)
	var slab := MeshInstance3D.new()
	var mesh := QuadMesh.new()
	mesh.size = size
	var material := ShaderMaterial.new()
	material.shader = MAT
	material.set_shader_parameter("size", size)
	material.set_shader_parameter("tint", NEAR_COLOR if player == 0 else FAR_COLOR)
	# Under the zones, which are glass too.
	material.render_priority = -2
	slab.mesh = mesh
	slab.material_override = material
	slab.position = Vector3(0, 0.003, size.y / 2 * (1 if player == 0 else -1))
	slab.rotation = Vector3(-PI / 2, 0 if player == 0 else PI, 0)
	add_child(slab)
	_mats.append(material)


## Lights up the half of the player whose turn it is.
func show_turn(player: int) -> void:
	for i in _mats.size():
		_mats[i].set_shader_parameter("active", 1.0 if i == player else 0.0)


func _add_window(at: Vector3, turn: float, size: Vector2, seed_value: float) -> void:
	var pane := MeshInstance3D.new()
	var mesh := QuadMesh.new()
	mesh.size = size
	var material := ShaderMaterial.new()
	material.shader = WINDOW
	material.set_shader_parameter("seed", seed_value)
	material.set_shader_parameter("cells", Vector2(size.x * 2.0, size.y * 1.6))
	pane.mesh = mesh
	pane.material_override = material
	pane.position = at
	pane.rotation.y = turn
	add_child(pane)
	_windows.append(material)


func _add_pillar(at: Vector3, stone: Material) -> void:
	var pillar := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = 0.55
	mesh.bottom_radius = 0.7
	mesh.height = WALL_HEIGHT
	mesh.radial_segments = 16
	pillar.mesh = mesh
	pillar.material_override = stone
	pillar.position = at + Vector3.UP * WALL_HEIGHT / 2
	add_child(pillar)
	_add_box(at + Vector3.UP * 0.3, Vector3(1.9, 0.6, 1.9), stone)


func _add_box(at: Vector3, size: Vector3, material: Material) -> void:
	var box := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	box.mesh = mesh
	box.material_override = material
	box.position = at
	add_child(box)


func _add_shaft(at: Vector3, side: float, bay: int) -> void:
	var shaft := MeshInstance3D.new()
	var mesh := QuadMesh.new()
	mesh.size = Vector2(3.2, 14)
	var material := ShaderMaterial.new()
	material.shader = SHAFT
	var tint := NEAR_COLOR.lerp(Color(1.0, 0.8, 0.5), float(bay % 3) / 2.0)
	material.set_shader_parameter("tint", Color(tint, 0.1))
	shaft.mesh = mesh
	shaft.material_override = material
	shaft.position = at
	shaft.rotation = Vector3(0, 0, side * -0.6)
	add_child(shaft)


func _add_dust() -> void:
	var dust := GPUParticles3D.new()
	dust.amount = 140
	dust.lifetime = 12.0
	dust.preprocess = 12.0
	var motion := ParticleProcessMaterial.new()
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	motion.emission_box_extents = Vector3(11, 4, 14)
	motion.gravity = Vector3.ZERO
	motion.initial_velocity_min = 0.05
	motion.initial_velocity_max = 0.25
	motion.direction = Vector3.UP
	motion.spread = 90.0
	motion.scale_min = 0.4
	motion.scale_max = 1.3
	dust.process_material = motion
	dust.draw_pass_1 = Effects.spark_mesh(0.045, Color(0.9, 0.85, 0.65, 0.55))
	dust.position = Vector3(0, 4, -4)
	add_child(dust)


## The windows flare up when something big happens, then settle.
func flare(amount: float) -> void:
	_glare = maxf(_glare, amount)


func _process(delta: float) -> void:
	if _glare <= 0.0:
		return
	_glare = maxf(_glare - delta * 1.4, 0.0)
	for window in _windows:
		window.set_shader_parameter("strength", 1.0 + _glare * 1.6)
	_floor.set_shader_parameter("glare", _glare)
