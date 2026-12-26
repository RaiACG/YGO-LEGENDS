class_name SanctumArena
extends Arena
## The Celestial Sanctum: a ceremonial board of enamel and gold in the heart of a flower of petals, high above a sea of
## clouds. A ring with the moon's phases orbits it, lanterns of crystal hover around it and floating towers stand in the
## distance. What happens on the board runs through its gold as a wave of light; it cracks as Life Points are lost, and
## the lanterns turn red once a duelist is close to defeat.

const ART := "res://art/sanctum/%s.webp"
const SURFACE := preload("res://shaders/sanctum_board.gdshader")
const CLOUDS := preload("res://shaders/cloud_sea.gdshader")
const TOWER := preload("res://shaders/tower.gdshader")
const CRYSTAL := preload("res://shaders/crystal.gdshader")
const HALO := preload("res://shaders/halo.gdshader")
const SHAFT := preload("res://shaders/light_shaft.gdshader")

const GOLD := Color(0.84, 0.63, 0.29)
const TOWER_STONE := Color(0.27, 0.23, 0.5)
const TOWER_ROOF := Color(0.13, 0.1, 0.36)
const ROOF := Color(0.36, 0.2, 0.74)
const AZURE := Color(0.35, 0.62, 1.0)
const SUNLIGHT := Color(1.0, 0.93, 0.8)
const SHADE_LIGHT := Color(0.5, 0.42, 1.0)
const HAZE := Color(0.42, 0.27, 0.68)

## The board, as in tools/godot/sanctum_art.py.
const BOARD := Vector2(7.2, 5.5) # half of what its picture shows
const COLLAR := 0.62
const CUT := 0.75
const ZONE := Vector2(0.76, 0.78)
const ZONE_CUT := 0.2
const FIELD_THICKNESS := 0.4
const COLLAR_DEPTH := -0.3
const COLLAR_THICKNESS := 0.5
const PEDESTAL := 0.3 # its size; one stands on each corner of the collar
const JEWEL := 0.085
## The petals' feet stand on a rounded box.
const FEET := Vector2(6.9, 5.3)
const FEET_POWER := 5.0
const FEET_STEPS := 720
const PETALS := 28
## Each tier from above: [the petals' picture, depth, size, how far out its feet stand, whether between those above].
const TIERS := [["star", -0.62, 0.86, 0.0, false], ["moon", -1.35, 1.2, 0.3, true]]
const PETAL_SHADE := 0.6 # so that the board stays the brightest
const ORBIT_SIZE := 13.2
const ORBIT_SPOT := Vector3(0, -3.2, 0)
const ORBIT_SPEED := 0.02
## Lanterns on the left, mirrored on the right.
const LANTERNS := [Vector3(-8.3, 0.8, -2.7), Vector3(-6.6, -0.4, -10.8), Vector3(-8.2, 0.2, 7.6)]
const LANTERN_SIZE := 0.5
const TOWER_WINDOWS := 1.6
const CLOUD_DEPTH := -24.0
const CLOUD_SIZE := 420.0
## Floating towers: [place, size].
const TOWERS := [
	[Vector3(-19, -9, -26), 1.5], [Vector3(21, -7, -34), 1.9], [Vector3(-34, -4, -62), 2.6], [Vector3(38, -2, -75), 3.0],
	[Vector3(-15.5, -6, -9), 0.75], [Vector3(16.5, -7, -8), 0.8], [Vector3(-8, -14, -21), 1.0], [Vector3(10, -13, -26), 1.1],
	[Vector3(-8, -11, 13), 0.7], [Vector3(9, -12, 12), 0.75],
]
const TURRET_FAR := 1.55
const TURRET_SIZE := 0.46
## Shafts of light: [place, width, lean, strength]. None crosses the cards.
const SHAFTS := [
	[Vector3(-11, 3, -9), 4.5, -0.35, 0.3], [Vector3(-5.5, 5, -14), 3.0, -0.3, 0.22], [Vector3(3.5, 5, -15), 5.0, -0.3, 0.2],
	[Vector3(11.5, 3, -10), 3.4, -0.28, 0.26],
]
const SHAFT_LENGTH := 26.0
const SHAFT_LIGHT := Color(0.72, 0.62, 1.0)
const GLEAM_SPOT := Vector3(-2.5, 9, -5)
const GLEAM := 7.0
const GLEAM_ANGLE := 42.0
const RING_CORNERS := 28
const MOTES := 90
const SHADOW_FAR := 30.0
const GLOW := 0.35
const SKY_DRIFT := 0.0015
## The wave through the gold: how far it runs, how long, and from which strength on the lanterns join in.
const WAVE_REACH := 15.0
const WAVE_TIME := 1.5
const LANTERNS_JOIN := 0.6
const LANTERN_FADE := 1.6
## The share of a player's Life Points whose loss turns the lanterns red.
const DANGER := 0.75
const DANGER_COLOR := Color(1.0, 0.16, 0.1)
const COOL_TIME := 2.5 # until a new crack no longer glows
const RESTING_HEAT := 0.14
const SUN := Vector3(-0.95, 2.5, 0) # from behind on the right, so that the mouldings shine
const FILL := Vector3(-0.7, -0.6, 0)

var _board: ShaderMaterial
var _surfaces: Array[ShaderMaterial] = []
var _orbit: MeshInstance3D
var _lanterns: Array[Node3D] = []
var _lights: Array[ShaderMaterial] = []
var _gold := _solid(GOLD, 0.8, 0.4)
# The lanterns' colour between two moments, and how much of a moment's colour they still have.
var _calm_color := AZURE
var _moment_color := AZURE
var _moment := 0.0
var _wave: Tween
var _lost := [0.0, 0.0]
var _age := 0.0


func _init() -> void:
	zone_glass = 0.0
	ambience = "ambience_sanctum"


func _ready() -> void:
	_add_sky()
	_add_light(SUN, SUNLIGHT, 1.5, true)
	_add_light(FILL, SHADE_LIGHT, 0.45, false)
	add_child(_table)
	_add_board()
	for tier: Array in TIERS:
		_add_petals(tier)
	_add_orbit()
	for side: float in [1.0, -1.0]:
		for spot: Vector3 in LANTERNS:
			_add_lantern(spot * Vector3(side, 1, 1))
	_add_towers()
	_add_drift(Effects.spark_mesh(0.05, Color(0.85, 0.78, 1.0, 0.7)), MOTES, 12.0, Vector3(0, 1, -2), Vector3(12, 4, 10))
	_color_lanterns()
	for shaft: Array in SHAFTS:
		_add_shaft(shaft)
	_add_gleam()


# Light that falls from the sky beside and behind the board.
func _add_shaft(shaft: Array) -> void:
	var node := _add_mesh(self, _quad(Vector2(shaft[1], SHAFT_LENGTH)), SHAFT, shaft[0])
	node.rotation.z = shaft[2]
	node.material_override.set_shader_parameter("mist", _picture("mist"))
	node.material_override.set_shader_parameter("tint", Color(SHAFT_LIGHT, shaft[3]))
	node.material_override.set_shader_parameter("phase", shaft[1])


# A lamp high over the middle: the gold and the enamel shine there and fade towards the rim.
func _add_gleam() -> void:
	var lamp := SpotLight3D.new()
	lamp.position = GLEAM_SPOT
	lamp.light_color = SUNLIGHT
	lamp.light_energy = GLEAM
	lamp.spot_range = GLEAM_SPOT.length() * 2.0
	lamp.spot_angle = GLEAM_ANGLE
	lamp.spot_attenuation = 0.4
	add_child(lamp)
	lamp.look_at_from_position(GLEAM_SPOT, Vector3.ZERO, Vector3.FORWARD)


func _add_sky() -> void:
	_add_environment(Color.BLACK)
	environment.glow_intensity = GLOW
	var sky := Sky.new()
	var look := PanoramaSkyMaterial.new()
	look.panorama = _picture("sky")
	sky.sky_material = look
	sky.radiance_size = Sky.RADIANCE_SIZE_256
	sky.process_mode = Sky.PROCESS_MODE_QUALITY
	environment.sky = sky
	environment.background_mode = Environment.BG_SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.75
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	environment.fog_enabled = true
	environment.fog_mode = Environment.FOG_MODE_DEPTH
	environment.fog_light_color = HAZE
	environment.fog_density = 0.85
	environment.fog_depth_begin = 26.0
	environment.fog_depth_end = 130.0
	environment.fog_sky_affect = 0.0
	# Contact shadows need the full renderer; pace.gd turns them on and off.
	environment.ssao_radius = 0.7
	environment.ssao_intensity = 2.0
	var clouds := _add_mesh(self, _quad(Vector2.ONE * CLOUD_SIZE), CLOUDS, Vector3(0, CLOUD_DEPTH, 0))
	clouds.rotation.x = -PI / 2
	clouds.material_override.set_shader_parameter("mist", _picture("mist"))


func _add_light(way: Vector3, color: Color, energy: float, shadows: bool) -> void:
	var light := DirectionalLight3D.new()
	light.rotation = way
	light.light_color = color
	light.light_energy = energy
	light.light_specular = 0.5
	light.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY
	light.shadow_enabled = shadows
	light.shadow_blur = 1.6
	light.shadow_opacity = 0.75
	light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	light.directional_shadow_max_distance = SHADOW_FAR
	add_child(light)


static func _picture(name_text: String) -> Texture2D:
	return load(ART % name_text)


static func _solid(color: Color, metal: float, rough: float) -> StandardMaterial3D:
	var look := StandardMaterial3D.new()
	look.albedo_color = color
	look.metallic = metal
	look.roughness = rough
	look.rim_enabled = true
	look.rim = 0.2
	return look


## The material of a drawing with its parts and its relief.
func _surface(name_text: String, glow: float) -> ShaderMaterial:
	var look := ShaderMaterial.new()
	look.shader = SURFACE
	look.set_shader_parameter("picture", _picture(name_text))
	look.set_shader_parameter("parts", _picture(name_text + "_parts"))
	look.set_shader_parameter("relief", _picture(name_text + "_normal"))
	look.set_shader_parameter("mist", _picture("mist"))
	look.set_shader_parameter("near_color", NEAR_COLOR)
	look.set_shader_parameter("far_color", FAR_COLOR)
	look.set_shader_parameter("glow", glow)
	_surfaces.append(look)
	return look


func _place(parent: Node3D, mesh: Mesh, look: Material, at := Vector3.ZERO, shadows := true) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.material_override = look
	node.position = at
	if not shadows:
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(node)
	return node


func _place_many(mesh: Mesh, look: Material, places: Array[Transform3D], shadows := false) -> void:
	var many := MultiMesh.new()
	many.transform_format = MultiMesh.TRANSFORM_3D
	many.mesh = mesh
	many.instance_count = places.size()
	for i in places.size():
		many.set_instance_transform(i, places[i])
	var node := MultiMeshInstance3D.new()
	node.multimesh = many
	node.material_override = look
	if not shadows:
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)


# ---- the board ----
func _add_board() -> void:
	_board = _surface("board", 0.2)
	_board.set_shader_parameter("cracks", _picture("board_cracks"))
	var field := SanctumShapes.cut_box(Places.MAT, CUT)
	var collar := SanctumShapes.cut_box(Places.MAT + Vector2.ONE * COLLAR, CUT + 0.3)
	_place(_table, SanctumShapes.slab(field, FIELD_THICKNESS, BOARD), _board)
	_place(_table, SanctumShapes.slab(collar, COLLAR_THICKNESS, BOARD), _board, Vector3.UP * COLLAR_DEPTH)
	var line := func(rim: PackedVector2Array, height := 0.0) -> PackedVector3Array:
		return SanctumShapes.flat(rim, height)
	var inner := SanctumShapes.cut_box(Places.MAT - Vector2.ONE * 0.34, CUT - 0.14)
	_place(_table, SanctumShapes.moulding([line.call(field)], Vector2(0.06, 0.07)), _gold, Vector3.ZERO, false)
	_place(_table, SanctumShapes.moulding([line.call(inner)], Vector2(0.03, 0.035)), _gold, Vector3.ZERO, false)
	_place(_table, SanctumShapes.moulding([line.call(collar, COLLAR_DEPTH)], Vector2(0.06, 0.08)), _gold, Vector3.ZERO, false)
	var frames := []
	for spot: Vector2 in _zone_spots():
		var frame := SanctumShapes.cut_box(ZONE, ZONE_CUT)
		for i in frame.size():
			frame[i] += spot
		frames.append(line.call(frame))
	_place(_table, SanctumShapes.moulding(frames, Vector2(0.017, 0.028)), _gold, Vector3.ZERO, false)
	var dial := SanctumShapes.circle(0.72, 64)
	_place(_table, SanctumShapes.moulding([dial], Vector2(0.04, 0.05)), _gold)
	_add_jewel(Vector3.ZERO, 0.17)
	for corner in field:
		_add_jewel(Vector3(corner.x, 0.03, corner.y), JEWEL)
	for side: Vector2 in [Vector2(1, 1), Vector2(1, -1), Vector2(-1, 1), Vector2(-1, -1)]:
		_add_pedestal((Places.MAT + Vector2.ONE * (COLLAR - CUT) / 2) * side)


## The middle of every zone, as Places has them.
static func _zone_spots() -> Array[Vector2]:
	var spots: Array[Vector2] = []
	var add := func(player: int, location: int, sequence: int) -> void:
		var at := Places.spot(player, location, sequence)
		spots.append(Vector2(at.x, at.z))
	for player in 2:
		for sequence in 5:
			add.call(player, Places.MONSTERS, sequence)
			add.call(player, Places.SPELLS, sequence)
		add.call(player, Places.SPELLS, Places.FIELD_ZONE)
		for pile: int in [Places.DECK, Places.GRAVE, Places.BANISHED, Places.EXTRA]:
			add.call(player, pile, 0)
	add.call(0, Places.MONSTERS, 5)
	add.call(0, Places.MONSTERS, 6)
	return spots


## A turned foot of enamel and gold that carries a jewel.
func _add_pedestal(at: Vector2) -> void:
	var foot := Vector3(at.x, COLLAR_DEPTH, at.y)
	var body := [[1.0, 0.0], [1.0, 0.25], [0.7, 0.45], [0.5, 0.95], [0.66, 1.25], [0.66, 1.4], [0.0, 1.4]]
	var rings := _rings([[1.0, 0.13], [0.6, 0.7], [0.68, 1.33]], Vector2(0.09, 0.11))
	_place(_table, SanctumShapes.turned(body), _solid(ROOF, 0.1, 0.35), foot).scale = Vector3.ONE * PEDESTAL
	_place(_table, rings, _gold, foot).scale = Vector3.ONE * PEDESTAL
	_add_jewel(foot + Vector3.UP * PEDESTAL * 1.5, PEDESTAL * 0.5)


## A round stone in a golden setting.
func _add_jewel(at: Vector3, size: float) -> void:
	var stone := SphereMesh.new()
	stone.radius = size
	stone.height = size * 1.5
	var look := _solid(Color(0.36, 0.42, 1.0), 0.0, 0.12)
	look.emission_enabled = true
	look.emission = Color(0.2, 0.22, 0.8)
	look.clearcoat_enabled = true
	_place(_table, stone, look, at)
	_place(_table, SanctumShapes.moulding([SanctumShapes.circle(size * 1.1, 24)], Vector2.ONE * size * 0.3), _gold, at)


# ---- around the board ----
## A tier of petals that grow outward around the board.
func _add_petals(tier: Array) -> void:
	var places := _petal_places(tier)
	var face := _surface("petal_" + tier[0], 0.15)
	face.set_shader_parameter("shade", PETAL_SHADE)
	face.set_shader_parameter("foot_shade", 1.0)
	var gold_parts := [[SanctumShapes.petal_rim(), _gold], [SanctumShapes.petal_spine(), _gold]]
	for part: Array in [[SanctumShapes.petal(), face]] + gold_parts:
		# The thin gold throws no shadow that anyone would see.
		_place_many(part[0], part[1], places, part[1] == face)


## Where a tier's petals stand: at even steps along a rounded box, each facing straight away from it.
func _petal_places(tier: Array) -> Array[Transform3D]:
	var half: Vector2 = FEET + Vector2.ONE * tier[3]
	var rim: Array[Vector2] = []
	var lengths: Array[float] = [0.0]
	for i in FEET_STEPS + 1:
		var way := Vector2.from_angle(TAU * i / FEET_STEPS)
		var far := pow(pow(absf(way.x) / half.x, FEET_POWER) + pow(absf(way.y) / half.y, FEET_POWER), -1.0 / FEET_POWER)
		rim.append(way * far)
		if i:
			lengths.append(lengths[-1] + rim[i].distance_to(rim[i - 1]))
	var places: Array[Transform3D] = []
	for i in PETALS:
		var there := lengths[-1] * (i + (0.5 if tier[4] else 0.0)) / PETALS
		var step := clampi(lengths.bsearch(there), 1, FEET_STEPS - 1)
		var along := (rim[step + 1] - rim[step - 1]).normalized()
		var out := Vector2(along.y, -along.x)
		# Near the corners the petals fan out.
		out = out.lerp(rim[step].normalized(), 0.35).normalized()
		var turn := Basis(Vector3.UP, atan2(out.x, out.y)).scaled(Vector3.ONE * tier[2])
		places.append(Transform3D(turn, Vector3(rim[step].x, tier[1], rim[step].y)))
	return places


func _add_orbit() -> void:
	var look := _surface("orbit", 0.25)
	look.set_shader_parameter("cut_out", true)
	_orbit = _place(self, _quad(Vector2.ONE * ORBIT_SIZE * 2), look, ORBIT_SPOT, false)
	_orbit.rotation = Vector3(-PI / 2, 0, 0)
	for radius: float in [11.0, 13.2]:
		_place(self, SanctumShapes.moulding([SanctumShapes.circle(radius, 120)], Vector2(0.09, 0.16)), _gold, ORBIT_SPOT, false)


## A crystal that hovers within two golden hoops.
func _add_lantern(at: Vector3) -> void:
	var node := Node3D.new()
	node.position = at
	node.scale = Vector3.ONE * LANTERN_SIZE
	add_child(node)
	_lanterns.append(node)
	var stone := SphereMesh.new()
	# So few sides make a sphere a cut stone.
	stone.radial_segments = 8
	stone.rings = 3
	stone.radius = 0.3
	stone.height = 1.3
	_lights.append(_add_mesh(node, stone, CRYSTAL).material_override)
	var halo := _add_mesh(node, _quad(Vector2.ONE * 3.4), HALO)
	_lights.append(halo.material_override)
	for i in 2:
		var hoop := TorusMesh.new()
		hoop.outer_radius = 0.98 - 0.16 * i
		hoop.inner_radius = hoop.outer_radius - 0.07
		hoop.rings = 40
		hoop.ring_segments = 8
		_place(node, hoop, _gold).rotation = Vector3(PI / 2 - 0.35 * i, 0.9 * i, 0)
	for side: float in [1.0, -1.0]:
		var tip := SanctumShapes.turned([[0.0, 0.94], [0.1, 1.0], [0.05, 1.08], [0.09, 1.15], [0.0, 1.55]])
		_place(node, tip, _gold).rotation.x = 0.0 if side > 0 else PI


## Slender towers with onion domes, each with four turrets, on floating bases.
func _add_towers() -> void:
	var bases: Array[Transform3D] = []
	var turrets: Array[Transform3D] = []
	for tower: Array in TOWERS:
		var place := Transform3D(Basis.from_scale(Vector3.ONE * tower[1]), tower[0])
		bases.append(place)
		turrets.append(place)
		for i in 4:
			var at := Vector3.FORWARD.rotated(Vector3.UP, TAU * (i + 0.5) / 4) * TURRET_FAR
			turrets.append(place * Transform3D(Basis.from_scale(Vector3.ONE * TURRET_SIZE), at))
	var stone := _tower_look(TOWER_STONE, 0.0)
	var base := SanctumShapes.rounded(0.02, 2.3, -3.6, 0.0, -0.45) + [[2.3, 0.18], [0.0, 0.18]]
	_place_many(SanctumShapes.turned(base), stone, bases)
	_place_many(_rings([[2.32, 0.1]], Vector2(0.09, 0.13)), _gold, bases)
	var shaft := [[0.95, 0.0], [0.95, 0.35], [0.7, 0.5], [0.62, 3.4], [0.88, 3.75], [0.88, 4.0], [0.0, 4.0]]
	_place_many(SanctumShapes.turned(shaft), _tower_look(TOWER_STONE, TOWER_WINDOWS), turrets)
	var dome := SanctumShapes.rounded(0.72, 0.1, 4.0, 5.9, 0.36) + [[0.03, 7.0], [0.0, 7.3]]
	_place_many(SanctumShapes.turned(dome), _tower_look(TOWER_ROOF, 0.0), turrets)
	_place_many(_rings([[0.98, 0.3], [0.67, 1.9], [0.9, 3.9]], Vector2(0.06, 0.08)), _gold, turrets)


func _tower_look(stone: Color, windows: float) -> ShaderMaterial:
	var look := ShaderMaterial.new()
	look.shader = TOWER
	look.set_shader_parameter("stone", stone)
	look.set_shader_parameter("haze", HAZE)
	look.set_shader_parameter("windows", windows)
	return look


## Golden rings around an upright body; each is [radius, height].
static func _rings(rings: Array, size: Vector2) -> ArrayMesh:
	var lines := []
	for ring: Array in rings:
		lines.append(SanctumShapes.circle(ring[0], RING_CORNERS, ring[1]))
	return SanctumShapes.moulding(lines, size)


# ---- what happens in the duel ----
func show_turn(player: int) -> void:
	_board.set_shader_parameter("active", Vector2(1 - player, player))


func react(at: Vector3, color: Color, strength: float) -> void:
	if _wave:
		_wave.kill()
	_set_all("wave_at", Vector2(at.x, at.z))
	_set_all("wave_color", color)
	_wave = create_tween().set_parallel()
	_wave.tween_method(func(value: float) -> void: _set_all("wave_front", value), 0.0, WAVE_REACH, WAVE_TIME) \
			.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_SINE)
	_wave.tween_method(func(value: float) -> void: _set_all("wave_light", value), strength, 0.0, WAVE_TIME) \
			.set_ease(Tween.EASE_IN)
	if strength >= LANTERNS_JOIN:
		_moment_color = color
		_moment = 1.0


func _set_all(parameter: String, value: Variant) -> void:
	for look in _surfaces:
		look.set_shader_parameter(parameter, value)


func _color_lanterns() -> void:
	for look in _lights:
		look.set_shader_parameter("tint", _calm_color.lerp(_moment_color, _moment))


func wound(player: int, lost: float) -> bool:
	var deeper: bool = lost > _lost[player]
	# Cracks do not close within a duel: only a new one begins with a whole board.
	if deeper or lost == 0.0:
		_lost[player] = lost
		_board.set_shader_parameter("damage", Vector2(_lost[0], _lost[1]))
		_calm_color = DANGER_COLOR if maxf(_lost[0], _lost[1]) >= DANGER else AZURE
		_color_lanterns()
	if deeper:
		create_tween().tween_method(_heat, 1.0, RESTING_HEAT, COOL_TIME).set_ease(Tween.EASE_IN)
	return deeper


func _heat(value: float) -> void:
	_board.set_shader_parameter("heat", value)


func _process(delta: float) -> void:
	super(delta)
	_age += delta
	if _moment > 0.0:
		_moment = maxf(_moment - delta / LANTERN_FADE, 0.0)
		_color_lanterns()
	environment.sky_rotation.y += delta * SKY_DRIFT
	_orbit.rotate_y(delta * ORBIT_SPEED)
	for i in _lanterns.size():
		_lanterns[i].position.y += sin(_age * 0.9 + i * 1.7) * 0.1 * delta
		_lanterns[i].rotate_y(delta * 0.35)


func _light(strength: float) -> void:
	_set_all("flare", strength)
