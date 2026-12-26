class_name Effects
extends Node3D
## Short-lived light on the field: seals, shock rings, light columns, phantoms, shards, sparks and trails.

const RING := preload("res://shaders/ring.gdshader")
const BEAM := preload("res://shaders/beam.gdshader")
const CIRCLE := preload("res://shaders/circle.gdshader")
const SLASH := preload("res://shaders/slash.gdshader")
const SPIRIT := preload("res://shaders/spirit.gdshader")
const SHATTER := preload("res://shaders/shatter.gdshader")
const VORTEX := preload("res://shaders/vortex.gdshader")
const STREAK := preload("res://shaders/streak.gdshader")
const STREAM := preload("res://shaders/stream.gdshader")
const SLAM := preload("res://shaders/slam.gdshader")
const DOME := preload("res://shaders/dome.gdshader")
const BLAST := preload("res://shaders/blast.gdshader")
const SWORDS := preload("res://shaders/swords.gdshader")
const HIT := preload("res://shaders/hit.gdshader")
const SPRITES := "res://art/particles/%s.png"
## How much larger a monster itself appears than a phantom.
const HERO_SCALE := 1.5
## How large a dome is as it appears, as a share of its size.
const DOME_START := 0.3
## Of the light over a pile that takes a card in.
const SWALLOW_SIZE := 2.3
const SHARD_COLUMNS := 6
const SHARD_ROWS := 8
const SHARD_JITTER := 0.36
const TRAIL_LIFE := 0.45
## While the lights are prepared: their size, and how long they stay.
const UNSEEN := 0.01
const WARM_TIME := 0.3
## Particles move this often a second: at the usual 30 what trails a fast card falls into clumps.
const PARTICLE_FPS := 60
const SPARK_SHAPE := Vector2(0.6, 3.6)
## How long the shards of a card fly, and how long those of the picture "Max" take to fall and lie still.
const SHATTER_TIME := 0.95
const SETTLE_TIME := 1.7
## How each attribute's light moves: [pull along the vertical, speed, spread, swirl, size, picture].
const ELEMENTS := {
	1: [-14.0, 6.5, 70.0, 0.0, 0.42, "dirt_02"], # Earth: heavy chunks
	2: [-9.0, 6.0, 45.0, 0.0, 0.16, "circle_05"], # Water: a fountain
	4: [3.5, 2.6, 60.0, 0.0, 1.1, "flame_04"], # Fire: rising embers
	8: [1.0, 1.6, 90.0, 9.0, 0.8, "twirl_02"], # Wind: a whirl
	16: [0.5, 3.6, 180.0, 0.0, 0.42, "star_06"], # Light: a halo of stars
	32: [1.6, 1.2, 180.0, -5.0, 1.3, "smoke_04"], # Dark: a slow black tide
	64: [2.0, 5.0, 180.0, 4.0, 0.8, "spark_01"], # Divine: all of it
}

static var _shards: ArrayMesh
# The pictures of art/particles used so far: read from storage in the midst of a move they would hold it up.
static var _sprites := {}


## A small additive quad that always faces the camera, for particles.
static func spark_mesh(size: float, color: Color, picture := "") -> QuadMesh:
	var mesh := QuadMesh.new()
	mesh.size = Vector2.ONE * size
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	material.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	material.vertex_color_use_as_albedo = true
	material.albedo_color = color
	material.albedo_texture = _sprite(picture) if picture else _soft_dot()
	mesh.material = material
	return mesh


static func _sprite(picture: String) -> Texture2D:
	if not _sprites.has(picture):
		_sprites[picture] = load(SPRITES % picture)
	return _sprites[picture]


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


## Shows every kind of light once, too small and dark to see: the graphics chip prepares each at its first appearance,
## which would hold up the move it belongs to. `at` must be in view.
func warm_up(at: Vector3, picture: Texture2D) -> void:
	for shader: Shader in [
		RING, BEAM, CIRCLE, SLASH, SPIRIT, VORTEX, STREAK, STREAM, SLAM, DOME, BLAST, SWORDS, HIT, AimLine.SHADER,
	]:
		shader_quad(shader, Vector2.ONE * UNSEEN, Color.BLACK, WARM_TIME).position = at
	shatter(Transform3D(Basis.from_scale(Vector3.ONE * UNSEEN), at), picture, Color.BLACK)
	for sprite in ResourceLoader.list_directory(SPRITES.get_base_dir()):
		if sprite.get_extension() == "png":
			flash(at, sprite.get_basename(), UNSEEN, Color.BLACK, WARM_TIME)
	sparks(at, Color.BLACK, 1, 0.0, UNSEEN)


## An upright pane drawn by `shader`, whose `age` runs from 0 to 1 in `time` seconds.
func shader_quad(shader: Shader, size: Vector2, color: Color, time: float) -> MeshInstance3D:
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
	var node := shader_quad(RING, Vector2.ONE * size, color, time)
	node.position = at + Vector3.UP * 0.05
	node.rotation.x = -PI / 2


## A card strikes the table: light runs out in the shape of the card that lies at `place`.
func slam(place: Transform3D, size: float, color: Color, time := 0.7) -> void:
	var card := Vector2(place.basis.x.length(), place.basis.y.length()) * Places.CARD
	var node := shader_quad(SLAM, Vector2.ONE * size, color, time)
	node.material_override.set_shader_parameter("card", card / size)
	node.transform = Transform3D(place.basis.orthonormalized(), place.origin + Vector3.UP * 0.05)


## A dome of light swells over `at` and is gone; with `cells` it is a net of six-sided ones.
func dome(at: Vector3, size: float, color: Color, cells := false, time := 0.7) -> void:
	var node := shader_quad(DOME, Vector2.ONE, color, time)
	node.material_override.set_shader_parameter("cells", cells)
	node.mesh = SphereMesh.new()
	node.position = at
	node.scale = Vector3.ONE * size * DOME_START
	node.create_tween().tween_property(node, "scale", Vector3.ONE * size, time).set_trans(Tween.TRANS_EXPO).set_ease(
			Tween.EASE_OUT)


## A burst with a torn edge that lies on the table: `white` or, at 0, in its own colour.
func blast(at: Vector3, size: float, color: Color, time := 0.6, white := 1.0) -> void:
	var node := shader_quad(BLAST, Vector2.ONE * size, color, time)
	node.material_override.set_shader_parameter("white", white)
	node.material_override.set_shader_parameter("seed", randf() * 40.0)
	node.position = at + Vector3.UP * 0.12
	node.rotation.x = -PI / 2


## Drawn spikes burst out of the place where a blow lands, turned to the camera.
func hit(at: Vector3, size: float, color: Color, heart: Color, time := 0.5) -> void:
	var node := shader_quad(HIT, Vector2.ONE * size, color, time)
	node.material_override.set_shader_parameter("heart", heart)
	node.material_override.set_shader_parameter("seed", randf() * 40.0)
	node.position = at


## Two swords clash over `at`, turned to the camera.
func swords(at: Vector3, size: float, color: Color, time := 0.55) -> void:
	var node := shader_quad(SWORDS, Vector2.ONE * size, color, time)
	node.basis = get_viewport().get_camera_3d().global_basis
	node.position = at


## A pile takes a card in: light winds into it and flares up.
func swallow(at: Vector3, color: Color) -> void:
	vortex(at, SWALLOW_SIZE, color, color.lightened(0.5), 0.6)
	flash(at + Vector3.UP * 0.5, "flame_04", SWALLOW_SIZE, color, 0.55)
	sparks(at, color, 14, 2.5)


## Two crossed columns, so the beam has body from any side.
func beam(at: Vector3, width: float, height: float, color: Color, time := 0.8) -> void:
	for turn: float in [0.0, PI / 2]:
		var node := shader_quad(BEAM, Vector2(width, height), color, time)
		node.position = at + Vector3.UP * height / 2
		node.rotation.y = turn


## The turning seal under a summoned monster; `points` is the number of its star's corners.
func circle(at: Vector3, size: float, color: Color, points: float, time := 1.4) -> void:
	var node := shader_quad(CIRCLE, Vector2.ONE * size, color, time)
	node.material_override.set_shader_parameter("points", points)
	node.position = at + Vector3.UP * 0.07
	node.rotation.x = -PI / 2


## A picture from art/particles that flares up at `at`, grows and fades. It faces the camera, or lies on the table.
func flash(at: Vector3, picture: String, size: float, color: Color, time := 0.4, flat := false) -> void:
	var node := MeshInstance3D.new()
	var mesh := spark_mesh(1.0, color, picture)
	var material: StandardMaterial3D = mesh.material
	material.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	node.mesh = mesh
	add_child(node)
	var turn := randf() * TAU
	node.basis = Basis(Vector3.RIGHT, -PI / 2) if flat else get_viewport().get_camera_3d().global_basis
	node.basis *= Basis(Vector3.BACK, turn)
	node.position = at
	node.scale = Vector3.ONE * size * 0.5
	var tween := node.create_tween().set_parallel()
	tween.tween_property(node, "scale", Vector3.ONE * size, time).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.tween_property(material, "albedo_color", Color(color, 0), time).set_ease(Tween.EASE_IN)
	tween.chain().tween_callback(node.queue_free)


## Lightning that crackles over a place for a moment.
func lightning(at: Vector3, size: float, color: Color, strikes := 4) -> void:
	for i in strikes:
		var spot := at + Vector3(randf_range(-0.5, 0.5), 0.3, randf_range(-0.4, 0.4)) * size * 0.4
		get_tree().create_timer(i * 0.07).timeout.connect(
				flash.bind(spot, ["spark_01", "spark_02"][i % 2], size, color, 0.22))


## A blade of light over `at`, facing the camera.
func slash(at: Vector3, size: float, color: Color, turn: float, time := 0.34) -> void:
	var node := shader_quad(SLASH, Vector2.ONE * size, color, time)
	node.global_basis = get_viewport().get_camera_3d().global_basis * Basis(Vector3.BACK, turn)
	node.position = at


## The monster rises from its card: itself when there is a large artwork of it, else a phantom of the card's picture.
func spirit(at: Vector3, card: Card3D, height: float, color: Color, time := 1.5) -> void:
	var cut_out := CardArt.has_hero(card.code) or CardArt.has_figure(card.code)
	var whole_card := not cut_out and CardArt.is_overframe(card.code)
	var tall := height * (HERO_SCALE if cut_out else 1.0)
	var width := tall / Places.CARD.y if whole_card else tall
	var node := shader_quad(SPIRIT, Vector2(width, tall), color, time)
	var look: ShaderMaterial = node.material_override
	var picture := card.picture()
	if cut_out:
		picture = CardArt.hero(card.code) if CardArt.has_hero(card.code) else CardArt.figure(card.code)
	look.set_shader_parameter("picture", picture)
	look.set_shader_parameter("outlined", float(cut_out))
	look.set_shader_parameter("window", Vector4(0, 0, 1, 1) if whole_card or cut_out else Hud.window_uniform(card.code))
	node.global_basis = get_viewport().get_camera_3d().global_basis
	node.position = at + Vector3.UP * tall * 0.3
	node.create_tween().tween_property(node, "position:y", tall * 0.12, time).as_relative()


## Bursts a card lying at `place` into shards of its own picture.
func shatter(place: Transform3D, picture: Texture2D, color: Color) -> void:
	# Only a card that lies has a table for its shards to fall on.
	var falls := Lavish.on and place.basis.z.normalized().y > 0.9
	var time := SETTLE_TIME if falls else SHATTER_TIME
	var node := shader_quad(SHATTER, Vector2.ONE, color, time)
	node.material_override.set_shader_parameter("settle_time", time if falls else 0.0)
	node.material_override.set_shader_parameter("lift", place.origin.y)
	node.mesh = _shard_mesh()
	node.material_override.set_shader_parameter("picture", picture)
	node.transform = place
	# The shards leave the card's own bounds.
	node.extra_cull_margin = 6.0


static func _shard_mesh() -> ArrayMesh:
	if _shards:
		return _shards
	var corners := []
	for row in SHARD_ROWS + 1:
		for column in SHARD_COLUMNS + 1:
			var spot := Vector2(column, row)
			if column % SHARD_COLUMNS and row % SHARD_ROWS:
				spot += Vector2(randf_range(-1, 1), randf_range(-1, 1)) * SHARD_JITTER
			corners.append(spot / Vector2(SHARD_COLUMNS, SHARD_ROWS))
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for row in SHARD_ROWS:
		for column in SHARD_COLUMNS:
			var first := row * (SHARD_COLUMNS + 1) + column
			var below := first + SHARD_COLUMNS + 1
			for shard: Array in [[first, first + 1, below], [first + 1, below + 1, below]]:
				var middle: Vector2 = (corners[shard[0]] + corners[shard[1]] + corners[shard[2]]) / 3
				tool.set_color(Color(randf(), randf(), randf()))
				tool.set_uv2(_on_card(middle))
				for corner: int in shard:
					tool.set_uv(corners[corner])
					var spot := _on_card(corners[corner])
					tool.add_vertex(Vector3(spot.x, spot.y, 0))
	_shards = tool.commit()
	return _shards


# From a place on the picture (0 to 1, down) to one on the card (from its middle, up).
static func _on_card(share: Vector2) -> Vector2:
	return (share - Vector2(0.5, 0.5)) * Vector2(1, -1) * Places.CARD


## Sparks that stream from a moving node until `time` is over.
func trail(node: Node3D, color: Color, time: float, size := 0.16) -> void:
	var stream := emitter(color, 90, TRAIL_LIFE, size)
	var motion: ParticleProcessMaterial = stream.process_material
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	motion.emission_sphere_radius = 0.35
	motion.gravity = Vector3.ZERO
	motion.initial_velocity_max = 0.6
	stream.local_coords = false
	node.add_child(stream)
	var tween := stream.create_tween()
	tween.tween_interval(time)
	tween.tween_callback(func() -> void: stream.emitting = false)
	tween.tween_interval(TRAIL_LIFE)
	tween.tween_callback(stream.queue_free)


## A wisp of light that flies from one place to another in an arc.
func wisp(from: Vector3, to: Vector3, color: Color, time := 0.45) -> void:
	var node := Node3D.new()
	node.position = from
	add_child(node)
	trail(node, color, time, 0.22)
	var tween := node.create_tween()
	tween.tween_method(
			func(t: float) -> void: node.position = from.lerp(to, t) + Vector3.UP * sin(t * PI) * 1.4, 0.0, 1.0, time)
	tween.tween_interval(TRAIL_LIFE + 0.1)
	tween.tween_callback(node.queue_free)


## Lights that fly in from a circle around `at` and meet there.
func gather(at: Vector3, color: Color, count: int, distance: float, time: float) -> void:
	for i in count:
		var turn := TAU * i / count
		wisp(at + Vector3(cos(turn), 0.15, sin(turn)) * distance, at, color, time)


## A line of light over the table from `from` towards the angle `turn`.
func streak(from: Vector3, turn: float, length: float, width: float, color: Color, time: float, bend := 0.0) -> void:
	var node := shader_quad(STREAK, Vector2(length, width), color, time)
	node.material_override.set_shader_parameter("bend", bend)
	var way := Vector3(cos(turn), 0, sin(turn))
	node.basis = Basis(way, way.cross(Vector3.UP), Vector3.UP)
	node.position = from + way * length / 2 + Vector3.UP * 0.09


## Two currents on the table that wind into each other and burst.
func vortex(at: Vector3, size: float, color: Color, other: Color, time := 1.0) -> void:
	var node := shader_quad(VORTEX, Vector2.ONE * size, color, time)
	node.material_override.set_shader_parameter("other", other)
	node.position = at + Vector3.UP * 0.12
	node.rotation.x = -PI / 2


## A current that shoots through the air from one place to another; `look` holds its shader's settings.
func stream(from: Vector3, to: Vector3, width: float, color: Color, time: float, look: Dictionary) -> void:
	var way := to - from
	var node := shader_quad(STREAM, Vector2(way.length(), width), color, time)
	for setting: String in look:
		node.material_override.set_shader_parameter(setting, look[setting])
	node.position = (from + to) / 2
	node.basis = ribbon(way.normalized(), get_viewport().get_camera_3d().global_position - node.position)


## How a band that runs `along` a way lies, for its broad side to face the camera.
static func ribbon(along: Vector3, toward_camera: Vector3) -> Basis:
	var up := toward_camera.cross(along).normalized()
	return Basis(along, up, along.cross(up))


func after(time: float, what: Callable) -> void:
	if time <= 0.0:
		what.call()
		return
	var tween := create_tween()
	tween.tween_interval(time)
	tween.tween_callback(what)


## A burst that behaves like the monster's attribute.
func element(at: Vector3, attribute: int, color: Color, count: int) -> void:
	var way: Array = ELEMENTS.get(attribute, ELEMENTS[16])
	var burst := emitter(color, count, 1.3, way[4], way[5])
	burst.one_shot = true
	burst.explosiveness = 0.8
	var motion: ParticleProcessMaterial = burst.process_material
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	motion.emission_ring_axis = Vector3.UP
	motion.emission_ring_radius = 1.1
	motion.emission_ring_inner_radius = 0.5
	motion.emission_ring_height = 0.1
	motion.gravity = Vector3(0, way[0], 0)
	motion.initial_velocity_min = way[1] * 0.4
	motion.initial_velocity_max = way[1]
	motion.spread = way[2]
	motion.tangential_accel_min = way[3] * 0.6
	motion.tangential_accel_max = way[3]
	burst.position = at
	add_child(burst)
	burst.finished.connect(burst.queue_free)


func sparks(at: Vector3, color: Color, count := 40, speed := 5.0, size := 0.12) -> void:
	var burst := emitter(color, count, 0.8, size)
	burst.one_shot = true
	burst.explosiveness = 0.95
	var motion: ParticleProcessMaterial = burst.process_material
	motion.initial_velocity_min = speed * 0.3
	motion.initial_velocity_max = speed
	# From a small ball: in a single point they would add up to a white blot.
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	motion.emission_sphere_radius = 0.6
	if Lavish.on:
		_let_bounce(burst, size)
	burst.position = at
	add_child(burst)
	burst.finished.connect(burst.queue_free)


# Sparks of the picture "Max" are drawn out along their way, and those that hit the table (Impacts) bounce off it.
func _let_bounce(burst: GPUParticles3D, size: float) -> void:
	burst.lifetime *= 1.6
	burst.collision_base_size = size / 2
	burst.transform_align = GPUParticles3D.TRANSFORM_ALIGN_Z_BILLBOARD_Y_TO_VELOCITY
	var streak: QuadMesh = burst.draw_pass_1
	streak.size *= SPARK_SHAPE
	streak.material.billboard_mode = BaseMaterial3D.BILLBOARD_DISABLED
	var motion: ParticleProcessMaterial = burst.process_material
	motion.gravity = Vector3(0, -12, 0)
	motion.collision_mode = ParticleProcessMaterial.COLLISION_RIGID
	motion.collision_bounce = 0.55
	motion.collision_friction = 0.1


## Glowing dots that start bright, take the colour and fade.
func emitter(color: Color, count: int, life: float, size: float, picture := "") -> GPUParticles3D:
	var dots := GPUParticles3D.new()
	dots.amount = Lavish.count(count)
	dots.fixed_fps = PARTICLE_FPS
	dots.lifetime = life
	var motion := ParticleProcessMaterial.new()
	motion.direction = Vector3.UP
	motion.spread = 85.0
	motion.gravity = Vector3(0, -7, 0)
	motion.damping_min = 1.0
	motion.damping_max = 3.0
	motion.scale_min = 0.4
	motion.scale_max = 1.4
	var fade := Gradient.new()
	fade.colors = PackedColorArray([color.lightened(0.5), color, Color(color, 0)])
	fade.offsets = PackedFloat32Array([0.0, 0.3, 1.0])
	var ramp := GradientTexture1D.new()
	ramp.gradient = fade
	motion.color_ramp = ramp
	dots.process_material = motion
	dots.draw_pass_1 = spark_mesh(Lavish.size(size), Color.WHITE, picture)
	if picture:
		motion.angle_max = 360.0
	return dots
