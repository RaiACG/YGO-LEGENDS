class_name CourtArena
extends Arena
## The Veiled Court: a marble table on the overgrown terrace of a ruined temple above the clouds, in the evening. Veiled
## queens and lions of stone stand around it, blue flames light it, and it cracks as Life Points are lost. What happens on it runs through its gold as
## a wave of light, the flames burn in its colour, and they stay red once a duelist is close to defeat.

const ART := "res://art/court/%s.webp"
const MODEL := "res://art/court/%s.gltf"
const STONE := preload("res://shaders/court_table.gdshader")
const TERRACE := preload("res://shaders/terrace.gdshader")
const FLAME := preload("res://shaders/flame.gdshader")
const SHAFT := preload("res://shaders/shaft.gdshader")
const MIST := preload("res://shaders/mist.gdshader")

const GOLD := Color(0.96, 0.62, 0.26)
const AZURE := Color(0.2, 0.62, 1.0)
const DAWN := Color(1.0, 0.8, 0.6)
const HAZE := Color(0.1, 0.16, 0.36)
const LEAVES := Color(0.6, 0.72, 0.62)

const GROUND := -1.3
const TERRACE_RADIUS := 15.0
const CUT := 0.75 # of the table's corners
const TABLE_THICKNESS := 0.9
## What stands on the left, mirrored on the right: [place, turn to the middle, height].
const QUEENS := [[Vector3(-4.5, 0.5, -6.7), 0.3, 2.3]]
const LIONS := [[Vector3(-7.9, 0.6, -3.3), 0.75, 1.5], [Vector3(-8.6, 0.6, 3.6), 1.2, 1.5]]
const PLINTH_RADIUS := 0.4 # of a statue's height
## [place of the foot, height]; a low one is broken.
const COLUMNS := [
	[Vector3(-10.6, 0, -9.4), 6.5], [Vector3(-3.8, 0, -12.2), 6.5], [Vector3(-12.4, 0, -1.0), 2.4],
	[Vector3(-11.6, 0, 7.6), 5.0],
]
const COLUMN_RADIUS := 0.62
const FLUTES := 20
const FLUTE_DEPTH := 0.13
const FLAMES := [Vector3(-6.7, 0, -5.9), Vector3(-8.1, 0, 0.4), Vector3(-2.4, 0, -9.0)]
const FLAME_HEIGHT := 1.5
const FLAME_SIZE := Vector2(1.1, 1.9)
const FLAME_LIGHT := 2.4
const FLAME_RANGE := 6.5
const FLICKER := 0.1
## Scattered over the terrace outside the table: how many, their sizes and between which radii.
const SCATTER_SEED := 7
const ROCKS := [26, 0.35, 1.05, 10.0, 15.2]
const FERNS := [54, 0.9, 1.9, 8.8, 14.4]
const ROCK_SINKS := 0.25 # of its height
const CLIFFS := 20
const CLIFF_SIZE := 2.6
const ISLES := 14
const PETALS := 70
const SHAFTS := 5
## The wave through the gold: how far it runs, how long, and from which strength on the flames join in.
const WAVE_REACH := 15.0
const WAVE_TIME := 1.5
const FLAMES_JOIN := 0.6
const FLAME_FADE := 1.6
## The share of a player's Life Points whose loss turns the flames red.
const DANGER := 0.75
const DANGER_COLOR := Color(1.0, 0.16, 0.1)
const COOL_TIME := 2.5 # until a new crack no longer glows
const RESTING_HEAT := 0.14
const SUN := Vector3(-0.85, 2.5, 0) # from behind on the right, so that the mouldings shine
const SUN_GLOSS := 0.3 # its mirror image would hide the zones it falls on
const SKY_TURN := 0.6

var _stone := ShaderMaterial.new()
var _ground: ShaderMaterial
var _lights: Array[OmniLight3D] = []
var _flames: Array[ShaderMaterial] = []
# The flames' colour between two moments, and how much of a moment's colour they still have.
var _calm_color := AZURE
var _moment_color := AZURE
var _moment := 0.0
var _wave: Tween
var _isles: Array[Node3D] = []
var _lost := [0.0, 0.0]
var _age := 0.0


func _init() -> void:
	zone_glass = 0.0
	ambience = "ambience_court"


func _ready() -> void:
	# The same terrace every time.
	seed(SCATTER_SEED)
	_add_sky()
	_add_sun()
	_add_terrace()
	add_child(_table)
	_add_table()
	for side: float in [1.0, -1.0]:
		for queen: Array in QUEENS:
			_add_statue("queen", queen, side)
		for lion: Array in LIONS:
			_add_statue("lion", lion, side)
		for column: Array in COLUMNS:
			_add_column(column[0] * Vector3(side, 1, 1) + Vector3.UP * GROUND, column[1])
		for flame: Vector3 in FLAMES:
			_add_flame(flame * Vector3(side, 1, 1) + Vector3.UP * GROUND)
	_scatter("rocks", ROCKS, _surface("rocks"))
	_scatter("fern", FERNS, _leaves())
	_add_cliffs()
	_add_shafts()
	randomize()
	var petals := Effects.spark_mesh(0.06, Color(GOLD, 0.7))
	_add_drift(petals, PETALS, 10.0, Vector3(0, 2, -3), Vector3(13, 3, 11))


func _add_sky() -> void:
	_add_environment(Color.BLACK)
	var sky := Sky.new()
	var look := PanoramaSkyMaterial.new()
	look.panorama = _picture("sky")
	sky.sky_material = look
	sky.radiance_size = Sky.RADIANCE_SIZE_256
	sky.process_mode = Sky.PROCESS_MODE_QUALITY
	environment.sky = sky
	environment.background_mode = Environment.BG_SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 1.0
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	environment.sky_rotation = Vector3(0, SKY_TURN, 0)
	# What lies far below sinks into the evening's haze.
	environment.fog_enabled = true
	environment.fog_light_color = HAZE
	environment.fog_density = 0.0
	environment.fog_height = GROUND - 1.0
	environment.fog_height_density = 0.12
	environment.fog_sky_affect = 0.0
	# Contact shadows and reflections need the full renderer; pace.gd turns them on and off.
	environment.ssao_radius = 0.9
	environment.ssao_intensity = 2.4
	environment.ssr_max_steps = 48


func _add_sun() -> void:
	var sun := DirectionalLight3D.new()
	sun.light_color = DAWN
	sun.light_energy = 1.7
	sun.rotation = SUN
	sun.light_specular = SUN_GLOSS
	sun.shadow_enabled = true
	sun.shadow_blur = 1.2
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 32.0
	add_child(sun)


func _picture(name_text: String) -> Texture2D:
	return load(ART % name_text)


## A scanned surface with its relief and its shade. `span`: laid over the shape from all sides, once every so many units.
func _surface(name_text: String, span := 0.0, color := Color.WHITE) -> StandardMaterial3D:
	var look := StandardMaterial3D.new()
	look.albedo_texture = _picture(name_text)
	look.albedo_color = color
	look.normal_enabled = true
	look.normal_texture = _picture(name_text + "_normal")
	var parts := _picture(name_text + "_surface")
	look.ao_enabled = true
	look.ao_texture = parts
	look.ao_light_affect = 0.5
	look.roughness_texture = parts
	look.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	look.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	if span:
		look.uv1_triplanar = true
		look.uv1_world_triplanar = true
		look.uv1_scale = Vector3.ONE / span
	return look


func _leaves() -> StandardMaterial3D:
	var look := _surface("fern", 0.0, LEAVES)
	look.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	look.cull_mode = BaseMaterial3D.CULL_DISABLED
	look.backlight_enabled = true
	look.backlight = Color(0.12, 0.2, 0.08)
	return look


func _gold() -> StandardMaterial3D:
	var look := _surface("marble", 1.3, GOLD)
	look.albedo_texture = null
	look.metallic = 0.9
	look.roughness = 0.6
	return look


func _add_solid(parent: Node3D, mesh: Mesh, look: Material, at: Vector3) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.material_override = look
	node.position = at
	parent.add_child(node)
	return node


static func _drum(below: float, above: float, height: float, sides := 64) -> CylinderMesh:
	var mesh := CylinderMesh.new()
	mesh.bottom_radius = below
	mesh.top_radius = above
	mesh.height = height
	mesh.radial_segments = sides
	return mesh


func _add_terrace() -> void:
	var floor_mesh := _quad(Vector2.ONE * TERRACE_RADIUS * 2)
	floor_mesh.subdivide_width = 1
	var ground := _add_mesh(self, floor_mesh, TERRACE, Vector3(0, GROUND, 0))
	ground.rotation.x = -PI / 2
	_ground = ground.material_override
	_ground.set_shader_parameter("size", TERRACE_RADIUS)
	for part: String in ["paving", "paving_normal", "paving_surface", "moss"]:
		_ground.set_shader_parameter(part, _picture(part))
	_ground.set_shader_parameter("clouds", _clouds())
	var mist := _add_mesh(self, floor_mesh, MIST, Vector3(0, GROUND + 0.4, 0))
	mist.rotation.x = -PI / 2


static func _clouds() -> NoiseTexture2D:
	var noise := FastNoiseLite.new()
	noise.seed = SCATTER_SEED
	noise.frequency = 0.012
	var clouds := NoiseTexture2D.new()
	clouds.width = 512
	clouds.height = 512
	clouds.seamless = true
	clouds.generate_mipmaps = true
	clouds.noise = noise
	return clouds


func _add_table() -> void:
	_stone.shader = STONE
	for part: String in ["table", "table_normal", "table_surface", "table_cracks"]:
		_stone.set_shader_parameter(part, _picture(part))
	_stone.set_shader_parameter("near_color", NEAR_COLOR)
	_stone.set_shader_parameter("far_color", FAR_COLOR)
	_add_solid(_table, _slab_mesh(), _stone, Vector3.ZERO)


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


func _add_statue(model_name: String, statue: Array, side: float) -> void:
	var tall: float = statue[0].y
	var height: float = statue[2]
	var at: Vector3 = statue[0] * Vector3(side, 1, 1) + Vector3.UP * GROUND
	var model: Node3D = load(MODEL % model_name).instantiate()
	var body: MeshInstance3D = model.find_children("*", "MeshInstance3D", true, false)[0]
	body.material_override = _surface(model_name)
	var bounds := body.get_aabb()
	model.scale = Vector3.ONE * height / bounds.size.y
	model.rotation.y = statue[1] * side
	# Scans have their origin anywhere: the statue stands with its middle on the plinth.
	body.position = -Vector3(bounds.get_center().x, bounds.position.y, bounds.get_center().z)
	model.position = at
	add_child(model)
	# It stands on a plinth: marble between two steps, with a golden band.
	var wide := height * PLINTH_RADIUS
	var marble := _surface("marble", 2.4)
	_add_solid(self, _drum(wide * 1.16, wide * 1.12, 0.18, 8), marble, at + Vector3.DOWN * (tall - 0.09))
	_add_solid(self, _drum(wide, wide, tall, 8), marble, at + Vector3.DOWN * tall / 2)
	_add_solid(self, _drum(wide * 1.03, wide * 1.03, 0.07, 8), _gold(), at + Vector3.DOWN * 0.16)
	_add_solid(self, _drum(wide * 1.02, wide * 1.08, 0.12, 8), marble, at + Vector3.DOWN * 0.06)


## A fluted column on a square foot; the tall ones carry a capital.
func _add_column(at: Vector3, height: float) -> void:
	var marble := _surface("marble", 2.4)
	var block := BoxMesh.new()
	block.size = Vector3(COLUMN_RADIUS * 2.9, 0.3, COLUMN_RADIUS * 2.9)
	_add_solid(self, block, marble, at + Vector3.UP * 0.15)
	_add_solid(self, _drum(COLUMN_RADIUS * 1.3, COLUMN_RADIUS * 1.12, 0.22), marble, at + Vector3.UP * 0.4)
	var broken := height < COLUMNS[0][1]
	_add_solid(self, _fluted(height, broken), marble, at + Vector3.UP * 0.5)
	if broken:
		return
	var top := at + Vector3.UP * (height + 0.5)
	_add_solid(self, _drum(COLUMN_RADIUS * 0.95, COLUMN_RADIUS * 1.4, 0.4), _gold(), top + Vector3.UP * 0.2)
	_add_solid(self, block, marble, top + Vector3.UP * 0.55)


## The shaft of a column with its grooves, a little slimmer towards the top; a broken one ends in a slanting break.
static func _fluted(height: float, broken: bool) -> ArrayMesh:
	var sides := FLUTES * 6
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var corner := func(i: int, level: float) -> Vector3:
		var turn := TAU * i / sides
		var radius := COLUMN_RADIUS * (1.0 - 0.14 * level) * (1.0 - FLUTE_DEPTH * absf(sin(turn * FLUTES / 2.0)))
		var y := height * level
		if broken and level > 0.0:
			y += sin(turn * 2.0 + 0.7) * 0.3 + sin(turn * 7.0) * 0.09
		return Vector3(cos(turn) * radius, y, sin(turn) * radius)
	for i in sides:
		var near: Vector3 = corner.call(i, 0.0)
		var next: Vector3 = corner.call(i + 1, 0.0)
		var above: Vector3 = corner.call(i, 1.0)
		var beside: Vector3 = corner.call(i + 1, 1.0)
		for spot: Vector3 in [near, next, above, above, next, beside, above, beside, Vector3.UP * height * 0.97]:
			tool.add_vertex(spot)
	tool.generate_normals()
	return tool.commit()


func _add_flame(at: Vector3) -> void:
	# A foot, a shaft, a knot and the bowl: [radius below, radius above, from, to].
	var gold := _gold()
	for piece: Array in [
		[0.4, 0.14, 0.0, 0.16], [0.08, 0.06, 0.16, 1.1], [0.13, 0.13, 0.62, 0.7], [0.1, 0.46, 1.1, FLAME_HEIGHT],
	]:
		var middle: float = (piece[2] + piece[3]) / 2
		_add_solid(self, _drum(piece[0], piece[1], piece[3] - piece[2], 24), gold, at + Vector3.UP * middle)
	var fire := at + Vector3.UP * FLAME_HEIGHT
	var flame := _add_mesh(self, _quad(FLAME_SIZE), FLAME, fire + Vector3.UP * FLAME_SIZE.y * 0.42)
	flame.material_override.set_shader_parameter("phase", randf() * 10.0)
	var light := OmniLight3D.new()
	light.omni_range = FLAME_RANGE
	light.light_specular = 0.0
	light.position = fire + Vector3.UP * 0.7
	add_child(light)
	_lights.append(light)
	_flames.append(flame.material_override)
	_color_flames()


## The shapes of a scan that shows several of its kind.
static func _shapes(model_name: String) -> Array[Mesh]:
	var model: Node = load(MODEL % model_name).instantiate()
	var shapes: Array[Mesh] = []
	for part: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		shapes.append(part.mesh)
	model.free()
	return shapes


## Strews shapes over the terrace, where neither the table nor a statue stands; `how` is a list like ROCKS.
func _scatter(model_name: String, how: Array, look: Material) -> void:
	var shapes := _shapes(model_name)
	for i: int in how[0]:
		var turn := randf() * TAU
		var far := randf_range(how[3], how[4])
		var shape := shapes[i % shapes.size()]
		var at := Vector3(cos(turn) * far, GROUND, sin(turn) * far)
		var size := randf_range(how[1], how[2])
		if model_name == "rocks":
			at.y -= shape.get_aabb().size.y * size * ROCK_SINKS
		var node := _add_solid(self, shape, look, at)
		node.scale = Vector3.ONE * size
		node.rotation.y = randf() * TAU


## The cliff that the terrace crowns, and isles that float below and beyond it.
func _add_cliffs() -> void:
	var shapes := _shapes("rocks")
	var look := _surface("rocks")
	for i in CLIFFS:
		var turn := TAU * i / CLIFFS
		var at := Vector3(cos(turn), 0, sin(turn)) * (TERRACE_RADIUS - 1.6) + Vector3.UP * (GROUND - 2.9)
		var cliff := _add_solid(self, shapes[i % shapes.size()], look, at)
		cliff.scale = Vector3(1.0, 1.3, 1.0) * CLIFF_SIZE * randf_range(0.8, 1.15)
		cliff.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		cliff.rotation = Vector3(randf_range(-0.3, 0.3), randf() * TAU, randf_range(-0.3, 0.3))
	for i in ISLES:
		var side := -1.0 if i % 2 else 1.0
		var isle := _add_solid(self, shapes[i % shapes.size()], look, Vector3(
				side * randf_range(17, 30), randf_range(-14, -3), randf_range(-34, 4)))
		isle.scale = Vector3.ONE * randf_range(0.8, 2.6)
		isle.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		isle.rotation = Vector3(randf_range(-0.4, 0.4), randf() * TAU, randf_range(-0.4, 0.4))
		_isles.append(isle)


func _add_shafts() -> void:
	for i in SHAFTS:
		var share := i / float(SHAFTS - 1) - 0.5
		var shaft := _add_mesh(self, _quad(Vector2(3.4, 26.0)), SHAFT, Vector3(share * 30.0, 7.0, -15.0 - absf(share) * 6))
		shaft.rotation.z = -0.38
		shaft.material_override.set_shader_parameter("phase", i * 1.7)


func show_turn(player: int) -> void:
	_stone.set_shader_parameter("active", Vector2(1 - player, player))
	_ground.set_shader_parameter("tint", NEAR_COLOR if player == 0 else FAR_COLOR)


func react(at: Vector3, color: Color, strength: float) -> void:
	if _wave:
		_wave.kill()
	for look: ShaderMaterial in [_stone, _ground]:
		look.set_shader_parameter("wave_at", Vector2(at.x, at.z))
		look.set_shader_parameter("wave_color", color)
	_wave = create_tween().set_parallel()
	_wave.tween_method(_set_wave.bind("wave_front"), 0.0, WAVE_REACH, WAVE_TIME).set_ease(Tween.EASE_OUT) \
			.set_trans(Tween.TRANS_SINE)
	_wave.tween_method(_set_wave.bind("wave_light"), strength, 0.0, WAVE_TIME).set_ease(Tween.EASE_IN)
	if strength >= FLAMES_JOIN:
		_moment_color = color
		_moment = 1.0


func _set_wave(value: float, parameter: String) -> void:
	_stone.set_shader_parameter(parameter, value)
	_ground.set_shader_parameter(parameter, value)


func _color_flames() -> void:
	var color := _calm_color.lerp(_moment_color, _moment)
	for flame in _flames:
		flame.set_shader_parameter("color", color)
	for light in _lights:
		light.light_color = color.lightened(0.25)


func wound(player: int, lost: float) -> bool:
	var deeper: bool = lost > _lost[player]
	# Cracks do not close within a duel: only a new one begins with a whole table.
	if deeper or lost == 0.0:
		_lost[player] = lost
		_stone.set_shader_parameter("damage", Vector2(_lost[0], _lost[1]))
		_calm_color = DANGER_COLOR if maxf(_lost[0], _lost[1]) >= DANGER else AZURE
		_color_flames()
	if deeper:
		create_tween().tween_method(_heat, 1.0, RESTING_HEAT, COOL_TIME).set_ease(Tween.EASE_IN)
	return deeper


func _heat(value: float) -> void:
	_stone.set_shader_parameter("heat", value)


func _process(delta: float) -> void:
	super(delta)
	_age += delta
	if _moment > 0.0:
		_moment = maxf(_moment - delta / FLAME_FADE, 0.0)
		_color_flames()
	for i in _lights.size():
		var unrest := sin(_age * 7.0 + i * 2.1) * 0.6 + sin(_age * 13.0 + i * 4.7) * 0.4
		_lights[i].light_energy = FLAME_LIGHT * (1.0 + FLICKER * unrest + _glare)
	for i in _isles.size():
		_isles[i].position.y += sin(_age * 0.5 + i * 1.3) * 0.12 * delta
		_isles[i].rotate_y(delta * 0.03)


func _light(strength: float) -> void:
	_stone.set_shader_parameter("flare", strength)
	_ground.set_shader_parameter("flare", strength)
