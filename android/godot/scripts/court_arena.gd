class_name CourtArena
extends Arena
## The Veiled Court: a table of midnight stone and gold on an island in the sky, watched by winged oracles and golden
## lions. Crystal flames light it, broken rock floats around it, and the table cracks as Life Points are lost.

const ART := "res://art/court/%s.webp"
const ORACLE := "res://art/court/oracle.glb"
const LION := "res://art/court/lion.gltf"
const STONE := preload("res://shaders/court_table.gdshader")
const PAINTED := preload("res://shaders/painted.gdshader")
const ISLAND := preload("res://shaders/island.gdshader")
const HEAVENS := preload("res://shaders/heavens.gdshader")
const FLAME := preload("res://shaders/flame.gdshader")
const SHAFT := preload("res://shaders/shaft.gdshader")
const HALO := preload("res://shaders/halo.gdshader")
const MIST := preload("res://shaders/mist.gdshader")

const IVORY := Color(0.74, 0.76, 0.92)
const GOLD := Color(0.95, 0.62, 0.2)
const ROCK := Color(0.34, 0.33, 0.62)
const AZURE := Color(0.2, 0.62, 1.0)
const DAWN := Color(1.0, 0.86, 0.72)

const GROUND := -1.3
const ISLAND_RADIUS := 15.0
const ISLAND_DEPTH := 11.0
const CUT := 0.75 # of the table's corners
const TABLE_THICKNESS := 0.9
## What stands on the left, and mirrored on the right: [model, colour, place, turn to the middle, height].
const STATUES := [
	[ORACLE, IVORY, Vector3(-8.9, 0.3, -4.4), 0.7, 2.3], [LION, GOLD, Vector3(-4.7, 0.5, -7.2), 0.3, 1.7],
	[ORACLE, IVORY, Vector3(-7.5, 0.5, -12.0), 0.35, 5.0], [LION, GOLD, Vector3(-9.6, 0.6, 3.4), 1.1, 1.7],
]
## The colours of an oracle's parts, by the names they have in her model. Her star shines by itself.
const ORACLE_PAINT := {
	"stone": Color(0.86, 0.85, 0.97), "cloth": Color(0.42, 0.32, 0.8), "gold": GOLD, "hair": Color(0.98, 0.86, 0.72), "line": Color(0.2, 0.16, 0.5),
	"lips": Color(0.92, 0.5, 0.62), "light": AZURE,
}
const ORACLE_HEIGHT := 1.96 # to the top of her crown, in the model
const STAR_GLOW := 1.6
const HALO_HEIGHT := 0.93 # of the statue's
const HALO_SIZE := 0.5
const RELIEF := 0.6 # fine relief only flickers at this distance
const GOLD_GLOW := 0.12
const MATTE_SHINE := 0.05 # of everything that is not gold
const PLINTH_RADIUS := 0.42 # of a statue's height
const FLAMES := [Vector3(-6.9, 0, -6.2), Vector3(-8.7, 0, 0.6), Vector3(-3.6, 0, -11.5)]
const FLAME_HEIGHT := 1.5
const FLAME_SIZE := Vector2(1.1, 1.9)
const FLAME_LIGHT := 0.9
const FLAME_RANGE := 7.0
const FLICKER := 0.1
const ROCKS := 18
const ROCK_SHAPES := 4
## A broken rock from its flat top to its tip: [height, radius].
const ROCK_RINGS := [[0.0, 0.86], [-0.14, 1.0], [-0.5, 0.78], [-0.95, 0.5], [-1.35, 0.26], [-1.8, 0.03]]
const ROCK_SIDES := 9
const PETALS := 70
const SHAFTS := 5
const COOL_TIME := 2.5 # until a new crack no longer glows
const RESTING_HEAT := 0.14

var _stone := ShaderMaterial.new()
var _sky := ShaderMaterial.new()
var _ground: ShaderMaterial
var _lights: Array[OmniLight3D] = []
var _rocks: Array[Node3D] = []
var _halos: Array[ShaderMaterial] = []
var _lost := [0.0, 0.0]
var _age := 0.0


func _init() -> void:
	zone_glass = 0.0


func _ready() -> void:
	_add_sky()
	_add_sun()
	_add_island()
	add_child(_table)
	_add_table()
	for side: float in [1.0, -1.0]:
		for statue: Array in STATUES:
			_add_statue(statue, side)
		for flame: Vector3 in FLAMES:
			_add_flame(flame * Vector3(side, 1, 1) + Vector3.UP * GROUND)
	_add_rocks()
	_add_shafts()
	var petals := Effects.spark_mesh(0.07, Color(GOLD, 0.8))
	_add_drift(petals, PETALS, 10.0, Vector3(0, 2, -3), Vector3(13, 3, 11))


func _add_sky() -> void:
	var environment := _add_environment(Color.BLACK)
	_sky.shader = HEAVENS
	var sky := Sky.new()
	sky.sky_material = _sky
	sky.radiance_size = Sky.RADIANCE_SIZE_128
	# The sky moves too slowly for its light to change.
	sky.process_mode = Sky.PROCESS_MODE_QUALITY
	environment.sky = sky
	environment.background_mode = Environment.BG_SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.42, 0.45, 0.85)
	environment.ambient_light_energy = 0.42
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	# These need the full renderer; the simple one leaves them out.
	environment.ssao_enabled = true
	environment.ssao_radius = 0.7
	environment.ssao_intensity = 2.4
	environment.ssr_enabled = true
	environment.ssr_max_steps = 48


func _add_sun() -> void:
	var sun := DirectionalLight3D.new()
	sun.light_color = DAWN
	sun.light_energy = 1.05
	sun.rotation = Vector3(-0.9, 0.65, 0)
	sun.shadow_enabled = true
	sun.shadow_blur = 0.6
	sun.directional_shadow_max_distance = 45.0
	add_child(sun)


func _picture(name_text: String) -> Texture2D:
	return load(ART % name_text)


func _paint(color: Color, relief: Texture2D = null, shade: Texture2D = null) -> ShaderMaterial:
	var look := ShaderMaterial.new()
	look.shader = PAINTED
	look.set_shader_parameter("color", color)
	look.set_shader_parameter("rim_color", AZURE.lightened(0.35))
	if color == GOLD:
		look.set_shader_parameter("glow", GOLD_GLOW)
	else:
		look.set_shader_parameter("shine_strength", MATTE_SHINE)
	if relief:
		look.set_shader_parameter("relief", relief)
		look.set_shader_parameter("shade", shade)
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


func _add_island() -> void:
	var floor_mesh := _quad(Vector2.ONE * ISLAND_RADIUS * 2)
	var ground := _add_mesh(self, floor_mesh, ISLAND, Vector3(0, GROUND, 0))
	ground.rotation.x = -PI / 2
	_ground = ground.material_override
	_ground.set_shader_parameter("size", ISLAND_RADIUS)
	var mist := _add_mesh(self, floor_mesh, MIST, Vector3(0, GROUND + 0.5, 0))
	mist.rotation.x = -PI / 2
	# Its golden rim, then the rock it is broken from.
	var rim := _drum(ISLAND_RADIUS, ISLAND_RADIUS, 0.5, 96)
	_add_solid(self, rim, _paint(GOLD), Vector3(0, GROUND - 0.27, 0))
	var rock := _add_solid(self, _rock_mesh(), _paint(ROCK), Vector3(0, GROUND - 0.5, 0))
	rock.scale = Vector3(ISLAND_RADIUS, ISLAND_DEPTH / 1.8, ISLAND_RADIUS) * 0.97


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


func _add_statue(statue: Array, side: float) -> void:
	var path: String = statue[0]
	var height: float = statue[4]
	var at: Vector3 = statue[2] * Vector3(side, 1, 1) + Vector3.UP * GROUND
	var model: Node3D = load(path).instantiate()
	var tallest := ORACLE_HEIGHT
	for body: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		if path == ORACLE:
			body.material_override = _paint(ORACLE_PAINT[String(body.name)])
			if body.name == "light":
				body.material_override.set_shader_parameter("glow", STAR_GLOW)
		else:
			var title := path.get_file().get_basename()
			body.material_override = _paint(statue[1], _picture(title + "_normal"), _picture(title + "_shade"))
			body.material_override.set_shader_parameter("relief_depth", RELIEF)
			tallest = body.get_aabb().size.y
	model.scale = Vector3.ONE * height / tallest
	model.rotation.y = statue[3] * side
	model.position = at
	add_child(model)
	if path == ORACLE:
		_add_halo(at, height, model.rotation.y)
	# It stands on a plinth: ivory between two golden steps.
	var wide := height * PLINTH_RADIUS
	var tall: float = statue[2].y
	_add_solid(self, _drum(wide * 1.12, wide * 1.06, 0.16, 8), _paint(GOLD), at + Vector3.DOWN * (tall - 0.08))
	_add_solid(self, _drum(wide, wide, tall, 8), _paint(IVORY.darkened(0.15)), at + Vector3.DOWN * tall / 2)
	_add_solid(self, _drum(wide * 1.04, wide * 1.08, 0.1, 8), _paint(GOLD), at + Vector3.DOWN * 0.05)


func _add_halo(foot: Vector3, height: float, turn: float) -> void:
	var behind := Vector3.BACK.rotated(Vector3.UP, turn) * -0.1 * height
	var halo := _add_mesh(self, _quad(Vector2.ONE * height * HALO_SIZE), HALO, foot + behind + Vector3.UP * height * HALO_HEIGHT)
	halo.rotation.y = turn
	halo.material_override.set_shader_parameter("phase", foot.x)
	_halos.append(halo.material_override)


func _add_flame(at: Vector3) -> void:
	# A foot, a shaft, a knot and the bowl: [radius below, radius above, from, to].
	for piece: Array in [
		[0.4, 0.14, 0.0, 0.16], [0.08, 0.06, 0.16, 1.1], [0.13, 0.13, 0.62, 0.7], [0.1, 0.46, 1.1, FLAME_HEIGHT],
	]:
		var middle: float = (piece[2] + piece[3]) / 2
		_add_solid(self, _drum(piece[0], piece[1], piece[3] - piece[2], 24), _paint(GOLD), at + Vector3.UP * middle)
	var fire := at + Vector3.UP * FLAME_HEIGHT
	var flame := _add_mesh(self, _quad(FLAME_SIZE), FLAME, fire + Vector3.UP * FLAME_SIZE.y * 0.42)
	flame.material_override.set_shader_parameter("phase", randf() * 10.0)
	flame.material_override.set_shader_parameter("color", AZURE)
	var light := OmniLight3D.new()
	light.light_color = AZURE.lightened(0.25)
	light.omni_range = FLAME_RANGE
	light.light_specular = 0.0
	light.position = fire + Vector3.UP * 0.7
	add_child(light)
	_lights.append(light)


## A rock that broke off with a flat top: rings of uneven corners, joined by hard-edged facets.
static func _rock_mesh() -> ArrayMesh:
	var rings: Array[PackedVector3Array] = []
	for ring: Array in ROCK_RINGS:
		var corners := PackedVector3Array()
		for i in ROCK_SIDES:
			var turn := TAU * i / ROCK_SIDES
			var radius: float = ring[1] * randf_range(0.78, 1.15)
			var height: float = ring[0] * randf_range(0.85, 1.15)
			corners.append(Vector3(cos(turn) * radius, height, sin(turn) * radius))
		rings.append(corners)
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	tool.set_smooth_group(-1)
	for i in ROCK_SIDES:
		var next := (i + 1) % ROCK_SIDES
		for corner: Vector3 in [Vector3.ZERO, rings[0][i], rings[0][next]]:
			tool.add_vertex(corner)
		for level in rings.size() - 1:
			var above := rings[level]
			var under := rings[level + 1]
			for corner: Vector3 in [above[i], under[i], above[next], above[next], under[i], under[next]]:
				tool.add_vertex(corner)
	tool.generate_normals()
	return tool.commit()


func _add_rocks() -> void:
	var look := _paint(ROCK)
	var shapes: Array[ArrayMesh] = []
	for i in ROCK_SHAPES:
		shapes.append(_rock_mesh())
	for i in ROCKS:
		var side := -1.0 if i % 2 else 1.0
		var size := randf_range(0.5, 2.4)
		var at := Vector3(side * randf_range(17, 34), randf_range(-9, 9), randf_range(-42, -2))
		var rock := _add_solid(self, shapes[i % ROCK_SHAPES], look, at)
		rock.scale = Vector3(size, size * randf_range(0.8, 1.5), size)
		rock.rotation = Vector3(randf_range(-0.2, 0.2), randf() * TAU, randf_range(-0.2, 0.2))
		_rocks.append(rock)


func _add_shafts() -> void:
	for i in SHAFTS:
		var share := i / float(SHAFTS - 1) - 0.5
		var shaft := _add_mesh(self, _quad(Vector2(3.4, 26.0)), SHAFT, Vector3(share * 30.0, 7.0, -15.0 - absf(share) * 6))
		shaft.rotation.z = -0.38
		shaft.material_override.set_shader_parameter("phase", i * 1.7)


func show_turn(player: int) -> void:
	_stone.set_shader_parameter("active", Vector2(1 - player, player))
	_ground.set_shader_parameter("tint", NEAR_COLOR if player == 0 else FAR_COLOR)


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
	for i in _lights.size():
		var unrest := sin(_age * 7.0 + i * 2.1) * 0.6 + sin(_age * 13.0 + i * 4.7) * 0.4
		_lights[i].light_energy = FLAME_LIGHT * (1.0 + FLICKER * unrest + _glare)
	for i in _rocks.size():
		_rocks[i].position.y += sin(_age * 0.5 + i * 1.3) * 0.12 * delta
		_rocks[i].rotate_y(delta * 0.03)


func _light(strength: float) -> void:
	_stone.set_shader_parameter("flare", strength)
	_ground.set_shader_parameter("flare", strength)
	for halo in _halos:
		halo.set_shader_parameter("flare", strength)
