class_name Arena
extends Node3D
## Where the duel takes place: the table floats in deep space over a great dial, before a star that turning rings
## circle, among crystals and drifting dust.

const NEBULA := preload("res://shaders/nebula.gdshader")
const STAR := preload("res://shaders/star.gdshader")
const BAND := preload("res://shaders/band.gdshader")
const DIAL := preload("res://shaders/dial.gdshader")
const CRYSTAL := preload("res://shaders/crystal.gdshader")
const UNDERGLOW := preload("res://shaders/underglow.gdshader")
const MAT := preload("res://shaders/mat.gdshader")
const NEAR_COLOR := Color(0.25, 0.6, 1.0)
const FAR_COLOR := Color(1.0, 0.28, 0.3)
const SPACE_RADIUS := 100.0
const CLOUD_DETAIL := 64
const STAR_SPOT := Vector3(0, 8.5, -42)
const STAR_SIZE := 58.0
## The rings around the star: [radius, width, lean, turns a second].
const BANDS := [
	[10.5, 1.0, Vector3(1.25, 0.0, 0.3), 0.012], [14.0, 1.3, Vector3(1.0, 0.0, -0.55), -0.009],
	[18.5, 1.6, Vector3(1.38, 0.0, 0.12), 0.006],
]
const DIAL_DEPTH := -9.0
const DIAL_SIZE := 46.0
const GLOW_SIZE := Vector2(21.0, 17.0)
const CRYSTALS := 22
const FLARE_FADE := 1.4
const TABLE_CALM := 0.85

var _nebula: ShaderMaterial
var _star: ShaderMaterial
var _dial: ShaderMaterial
var _bands: Array[MeshInstance3D] = []
var _mats: Array[ShaderMaterial] = []
var _table := Node3D.new()
var _glare := 0.0
# Space is darker during a duel, so that the cards stand out.
var _calm := 1.0


func _ready() -> void:
	_add_environment()
	_add_space()
	_add_bands()
	_add_crystals()
	_add_dust()
	add_child(_table)
	_add_underglow()
	for player in 2:
		_add_mat(player)


func _add_environment() -> void:
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color(0.004, 0.007, 0.022)
	environment.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	environment.glow_enabled = true
	environment.glow_intensity = 0.6
	environment.glow_bloom = 0.04
	environment.glow_hdr_threshold = 1.0
	var node := WorldEnvironment.new()
	node.environment = environment
	add_child(node)


func _add_mesh(parent: Node3D, mesh: Mesh, shader: Shader, at := Vector3.ZERO) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	var material := ShaderMaterial.new()
	material.shader = shader
	node.mesh = mesh
	node.material_override = material
	node.position = at
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(node)
	return node


static func _quad(size: Vector2) -> QuadMesh:
	var mesh := QuadMesh.new()
	mesh.size = size
	return mesh


func _add_space() -> void:
	var noise := FastNoiseLite.new()
	noise.frequency = 0.045
	noise.fractal_octaves = 4
	var clouds := NoiseTexture3D.new()
	clouds.width = CLOUD_DETAIL
	clouds.height = CLOUD_DETAIL
	clouds.depth = CLOUD_DETAIL
	clouds.seamless = true
	clouds.noise = noise
	var sphere := SphereMesh.new()
	sphere.radius = SPACE_RADIUS
	sphere.height = SPACE_RADIUS * 2
	_nebula = _add_mesh(self, sphere, NEBULA).material_override
	_nebula.set_shader_parameter("clouds", clouds)
	_nebula.render_priority = -10
	_star = _add_mesh(self, _quad(Vector2.ONE * STAR_SIZE), STAR, STAR_SPOT).material_override
	var dial := _add_mesh(self, _quad(Vector2.ONE * DIAL_SIZE), DIAL, Vector3(0, DIAL_DEPTH, 0))
	dial.rotation.x = -PI / 2
	_dial = dial.material_override
	_dial.render_priority = -5


func _add_bands() -> void:
	for band: Array in BANDS:
		var mesh := CylinderMesh.new()
		mesh.top_radius = band[0]
		mesh.bottom_radius = band[0]
		mesh.height = band[1]
		mesh.cap_top = false
		mesh.cap_bottom = false
		mesh.radial_segments = 160
		mesh.rings = 0
		var node := _add_mesh(self, mesh, BAND, STAR_SPOT)
		node.rotation = band[2]
		_bands.append(node)


func _add_crystals() -> void:
	var mesh := SphereMesh.new()
	# So few sides make a sphere a cut stone.
	mesh.radial_segments = 6
	mesh.rings = 1
	mesh.radius = 0.32
	mesh.height = 1.9
	for i in CRYSTALS:
		var side := -1.0 if i % 2 else 1.0
		var at := Vector3(side * randf_range(8.5, 19.0), randf_range(-5.0, 9.0), randf_range(-24.0, 5.0))
		var stone := _add_mesh(self, mesh, CRYSTAL, at)
		stone.scale = Vector3.ONE * randf_range(0.5, 2.2)
		stone.rotation = Vector3(randf_range(-0.4, 0.4), 0, randf_range(-0.4, 0.4))
		var look: ShaderMaterial = stone.material_override
		look.set_shader_parameter("phase", randf() * TAU)
		look.set_shader_parameter("tint", NEAR_COLOR.lerp(Color(0.72, 0.42, 1.0), randf()))


func _add_dust() -> void:
	var dust := GPUParticles3D.new()
	dust.amount = 160
	dust.lifetime = 12.0
	dust.preprocess = 12.0
	var motion := ParticleProcessMaterial.new()
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	motion.emission_box_extents = Vector3(12, 5, 15)
	motion.gravity = Vector3.ZERO
	motion.initial_velocity_min = 0.05
	motion.initial_velocity_max = 0.3
	motion.direction = Vector3.UP
	motion.spread = 90.0
	motion.scale_min = 0.4
	motion.scale_max = 1.3
	dust.process_material = motion
	dust.draw_pass_1 = Effects.spark_mesh(0.045, Color(0.6, 0.82, 1.0, 0.6))
	dust.position = Vector3(0, 3, -4)
	add_child(dust)


func _add_underglow() -> void:
	var glow := _add_mesh(_table, _quad(GLOW_SIZE), UNDERGLOW, Vector3(0, -0.4, 0))
	glow.rotation.x = -PI / 2
	var table := Vector2(Places.HALF_WIDTH + 0.2, Places.HALF_DEPTH) * 2
	glow.material_override.set_shader_parameter("table", table / GLOW_SIZE)
	glow.material_override.render_priority = -4


func _add_mat(player: int) -> void:
	var size := Vector2(Places.HALF_WIDTH * 2 + 0.8, Places.HALF_DEPTH + 0.12)
	var slab := _add_mesh(_table, _quad(size), MAT, Vector3(0, 0.003, size.y / 2 * (1 if player == 0 else -1)))
	slab.rotation = Vector3(-PI / 2, 0 if player == 0 else PI, 0)
	var look: ShaderMaterial = slab.material_override
	look.set_shader_parameter("size", size)
	look.set_shader_parameter("tint", NEAR_COLOR if player == 0 else FAR_COLOR)
	# Under the zones, which are glass too.
	look.render_priority = -2
	_mats.append(look)


## The table with its mats; the main menu shows the arena without it.
func show_table(shown: bool) -> void:
	_table.visible = shown
	_calm = TABLE_CALM if shown else 1.0
	_light(0.0)


## Lights up the half of the player whose turn it is.
func show_turn(player: int) -> void:
	for i in _mats.size():
		_mats[i].set_shader_parameter("active", 1.0 if i == player else 0.0)


## The star and everything it lights flare up when something big happens, then settle.
func flare(amount: float) -> void:
	_glare = maxf(_glare, amount)


func _process(delta: float) -> void:
	for i in BANDS.size():
		_bands[i].rotate_object_local(Vector3.UP, BANDS[i][3] * TAU * delta)
	if _glare <= 0.0:
		return
	_glare = maxf(_glare - delta * FLARE_FADE, 0.0)
	_light(_glare)


func _light(glare: float) -> void:
	_nebula.set_shader_parameter("strength", _calm + glare * 1.3)
	_star.set_shader_parameter("strength", 1.0 + glare)
	_dial.set_shader_parameter("strength", _calm + glare * 2.5)
