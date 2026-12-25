class_name TempleArena
extends Arena
## An old temple at dusk: a stone table with carved zones between kings, jackals, sphinxes and obelisks. Bowls of fire
## light it, glyphs of light drift through the air, and the table cracks as the duelists lose Life Points.

const ART := "res://art/temple/%s.webp"
const MODEL := "res://art/temple/%s.glb"
const GLYPHS := preload("res://art/temple/glyphs.png")
const STONE := preload("res://shaders/temple_table.gdshader")
const STATUE := preload("res://shaders/statue.gdshader")
const DUSK := preload("res://shaders/dusk.gdshader")
const FLAME := preload("res://shaders/flame.gdshader")

const HAZE := Color(0.1, 0.07, 0.1)
const SKY_RADIUS := 100.0
const FLOOR_DEPTH := -1.3
const FLOOR_SIZE := 90.0
const FLOOR_TILE := 12.0 # how many units one picture of the floor covers
const CUT := 0.75 # of the table's corners
const TABLE_THICKNESS := 0.9

const WALLS := "ptol_struct"
## The picture of each model's first part; the others are walls.
const SKINS := {
	"pharaoh": "ptol_statues_male", "queen": "ptol_statues_female", "jackal": "ptol_statues_dog",
	"sphinx": "ptol_statues_sphynx", "obelisk": WALLS,
}
const BASALT := Color(0.3, 0.3, 0.36)
const SANDSTONE := Color(0.5, 0.4, 0.29)
## What stands on the left, and mirrored on the right: [model, place, turn to the middle, size, stone].
const STATUES := [
	["jackal", Vector3(-8.3, 0.1, -2.0), 0.75, 0.5, BASALT], ["pharaoh", Vector3(-9.6, 0, -5.8), 0.6, 0.62, SANDSTONE],
	["sphinx", Vector3(-4.1, 0.95, -7.4), 0.2, 0.45, SANDSTONE], ["queen", Vector3(-10.4, 0, 3.6), 1.2, 0.8, SANDSTONE],
	["obelisk", Vector3(-15.0, 0, -13.0), 0.0, 1.0, SANDSTONE], ["pharaoh", Vector3(-11.0, 0, -24.0), 0.35, 2.4, SANDSTONE],
	["obelisk", Vector3(-22.0, 0, -30.0), 0.0, 1.3, SANDSTONE],
]
const BOWLS := [Vector3(-7.0, 0, -6.3), Vector3(-8.4, 0, 1.4), Vector3(-4.6, 0, -18.0)]
const BOWL_HEIGHT := 1.5
const FLAME_SIZE := Vector2(1.0, 1.7)
const FIRE_COLOR := Color(1.0, 0.62, 0.32)
const FIRE_LIGHT := 1.5
const FIRE_RANGE := 9.0
const FLICKER := 0.14
const MOON_COLOR := Color(0.92, 0.92, 1.0)
const MOON_LIGHT := 0.95
const MOON_TURN := Vector3(-0.95, 0.6, 0)
const GLYPH_COLOR := Color(1.0, 0.72, 0.3, 0.55)
const EMBERS := 70
const GLYPH_COUNT := 26
const COOL_TIME := 2.5 # until a new crack no longer glows
const RESTING_HEAT := 0.12

var _stone := ShaderMaterial.new()
var _dusk: ShaderMaterial
var _fires: Array[OmniLight3D] = []
var _lost := [0.0, 0.0]
var _age := 0.0


func _init() -> void:
	zone_glass = 0.0


func _ready() -> void:
	_add_air()
	_add_lights()
	_add_floor()
	add_child(_table)
	_add_table()
	for statue: Array in STATUES:
		for side: float in [1.0, -1.0]:
			_add_statue(statue, side)
	for bowl: Vector3 in BOWLS:
		for side: float in [1.0, -1.0]:
			_add_bowl(bowl * Vector3(side, 1, 1))
	_add_drift(Effects.spark_mesh(0.05, Color(FIRE_COLOR, 0.8)), EMBERS, 9.0, Vector3(0, 2, -3), Vector3(12, 3, 11))
	_add_glyphs()


func _add_air() -> void:
	var environment := _add_environment(HAZE)
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.6, 0.56, 0.6)
	environment.ambient_light_energy = 0.5
	environment.fog_enabled = true
	environment.fog_light_color = HAZE
	environment.fog_mode = Environment.FOG_MODE_DEPTH
	environment.fog_depth_begin = 20.0
	environment.fog_depth_end = 70.0
	var sphere := SphereMesh.new()
	sphere.radius = SKY_RADIUS
	sphere.height = SKY_RADIUS * 2
	_dusk = _add_mesh(self, sphere, DUSK).material_override
	_dusk.render_priority = -10


func _add_lights() -> void:
	var moon := DirectionalLight3D.new()
	moon.light_color = MOON_COLOR
	moon.light_energy = MOON_LIGHT
	moon.rotation = MOON_TURN
	moon.shadow_enabled = true
	moon.shadow_blur = 1.6
	moon.directional_shadow_max_distance = 45.0
	add_child(moon)


func _picture(name_text: String) -> Texture2D:
	return load(ART % name_text)


func _add_floor() -> void:
	var look := StandardMaterial3D.new()
	look.albedo_texture = _picture("floor")
	look.normal_enabled = true
	look.normal_texture = _picture("floor_normal")
	look.ao_enabled = true
	look.ao_texture = _picture("floor_surface")
	look.ao_light_affect = 0.6
	look.roughness_texture = look.ao_texture
	look.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	look.uv1_scale = Vector3.ONE * FLOOR_SIZE / FLOOR_TILE
	look.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	var ground := MeshInstance3D.new()
	ground.mesh = _quad(Vector2.ONE * FLOOR_SIZE)
	ground.material_override = look
	ground.rotation.x = -PI / 2
	ground.position.y = FLOOR_DEPTH
	add_child(ground)


func _add_table() -> void:
	_stone.shader = STONE
	for part: String in ["table", "table_normal", "table_surface", "table_cracks"]:
		_stone.set_shader_parameter(part, _picture(part))
	_stone.set_shader_parameter("near_color", NEAR_COLOR)
	_stone.set_shader_parameter("far_color", FAR_COLOR)
	var slab := MeshInstance3D.new()
	slab.mesh = _slab_mesh()
	slab.material_override = _stone
	_table.add_child(slab)


## The table: a face with cut corners, whose texture coordinates span the whole picture, and its sides.
static func _slab_mesh() -> ArrayMesh:
	var half := Places.MAT
	var rim: Array[Vector2] = [
		Vector2(half.x - CUT, -half.y), Vector2(half.x, CUT - half.y), Vector2(half.x, half.y - CUT),
		Vector2(half.x - CUT, half.y), Vector2(CUT - half.x, half.y), Vector2(-half.x, half.y - CUT),
		Vector2(-half.x, CUT - half.y), Vector2(CUT - half.x, -half.y),
	]
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var add := func(at: Vector2, height: float, normal: Vector3) -> void:
		tool.set_normal(normal)
		tool.set_uv(at / half / 2 + Vector2.ONE / 2)
		tool.add_vertex(Vector3(at.x, height, at.y))
	for i in rim.size():
		var from := rim[i]
		var to := rim[(i + 1) % rim.size()]
		for corner: Vector2 in [Vector2.ZERO, from, to]:
			add.call(corner, 0.0, Vector3.UP)
		var out := (to - from).orthogonal().normalized()
		if out.dot(from) < 0:
			out = -out
		var normal := Vector3(out.x, 0, out.y)
		for corner: Array in [[from, 0], [from, 1], [to, 0], [to, 0], [from, 1], [to, 1]]:
			add.call(corner[0], -TABLE_THICKNESS * corner[1], normal)
	tool.generate_tangents()
	return tool.commit()


func _add_statue(statue: Array, side: float) -> void:
	var model: Node3D = load(MODEL % statue[0]).instantiate()
	model.position = statue[1] * Vector3(side, 1, 1) + Vector3.UP * FLOOR_DEPTH
	model.rotation.y = statue[2] * side
	model.scale = Vector3.ONE * statue[3]
	var body: MeshInstance3D = model.find_children("*", "MeshInstance3D")[0]
	for part in body.mesh.get_surface_count():
		var skin: String = SKINS[statue[0]] if part == 0 else WALLS
		var look := ShaderMaterial.new()
		look.shader = STATUE
		look.set_shader_parameter("skin", _picture(skin))
		look.set_shader_parameter("relief", _picture(skin + "_normal"))
		look.set_shader_parameter("shade", _picture(statue[0] + "_shade"))
		look.set_shader_parameter("stone", statue[4])
		body.set_surface_override_material(part, look)
	add_child(model)


func _add_bowl(at: Vector3) -> void:
	var bronze := StandardMaterial3D.new()
	bronze.albedo_color = Color(0.32, 0.2, 0.1)
	bronze.metallic = 0.7
	bronze.roughness = 0.45
	# A foot, a shaft and the bowl: [radius below, radius above, from, to].
	for piece: Array in [[0.34, 0.12, 0.0, 0.16], [0.09, 0.07, 0.16, 1.15], [0.12, 0.5, 1.15, BOWL_HEIGHT]]:
		var mesh := CylinderMesh.new()
		mesh.bottom_radius = piece[0]
		mesh.top_radius = piece[1]
		mesh.height = piece[3] - piece[2]
		var part := MeshInstance3D.new()
		part.mesh = mesh
		part.material_override = bronze
		part.position = at + Vector3.UP * (FLOOR_DEPTH + (piece[2] + piece[3]) / 2)
		add_child(part)
	var fire := at + Vector3.UP * (FLOOR_DEPTH + BOWL_HEIGHT)
	var flame := _add_mesh(self, _quad(FLAME_SIZE), FLAME, fire + Vector3.UP * FLAME_SIZE.y * 0.42)
	flame.material_override.set_shader_parameter("phase", randf() * 10.0)
	var light := OmniLight3D.new()
	light.light_color = FIRE_COLOR
	light.omni_range = FIRE_RANGE
	light.position = fire + Vector3.UP * 0.7
	add_child(light)
	_fires.append(light)


func _add_glyphs() -> void:
	var look := StandardMaterial3D.new()
	look.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	look.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	look.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	look.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	look.particles_anim_h_frames = 4
	look.vertex_color_use_as_albedo = true
	look.albedo_color = GLYPH_COLOR
	look.albedo_texture = GLYPHS
	var mesh := _quad(Vector2.ONE * 0.6)
	mesh.material = look
	var motion := _add_drift(mesh, GLYPH_COUNT, 11.0, Vector3(0, 1.6, -7), Vector3(13, 2.5, 8))
	motion.anim_offset_max = 1.0
	var fade := Gradient.new()
	fade.set_color(0, Color.TRANSPARENT)
	fade.set_color(1, Color.TRANSPARENT)
	fade.add_point(0.3, Color.WHITE)
	fade.add_point(0.7, Color.WHITE)
	var ramp := GradientTexture1D.new()
	ramp.gradient = fade
	motion.color_ramp = ramp


func show_turn(player: int) -> void:
	_stone.set_shader_parameter("active", Vector2(1 - player, player))


func wound(player: int, lost: float) -> bool:
	var deeper: bool = lost > _lost[player]
	# Cracks do not close within a duel: only a new one begins with a whole table.
	if deeper or lost == 0.0:
		_lost[player] = lost
		_stone.set_shader_parameter("damage", Vector2(_lost[0], _lost[1]))
	if deeper:
		create_tween().tween_method(_heat, 1.0, RESTING_HEAT, COOL_TIME).set_ease(Tween.EASE_IN)
	return deeper


func _heat(value: float) -> void:
	_stone.set_shader_parameter("heat", value)


func _process(delta: float) -> void:
	super(delta)
	_age += delta
	for i in _fires.size():
		var unrest := sin(_age * 11.0 + i * 2.1) * 0.6 + sin(_age * 23.0 + i * 4.7) * 0.4
		_fires[i].light_energy = FIRE_LIGHT * (1.0 + FLICKER * unrest + _glare)


func _light(strength: float) -> void:
	_dusk.set_shader_parameter("strength", 1.0 + strength)
	_stone.set_shader_parameter("flare", strength)
