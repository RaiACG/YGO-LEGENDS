class_name Impacts
extends Node3D
## The heavy effects of a battle, with a body of their own: explosions, walls of water and wind, spikes of rock,
## waves of pressure, debris that falls on the table and lamps that light it up. strikes.gd puts them together.

const FIREBALL := preload("res://shaders/fireball.gdshader")
const FUNNEL := preload("res://shaders/funnel.gdshader")
const SHOCK := preload("res://shaders/shock.gdshader")
const SCORCH := preload("res://shaders/scorch.gdshader")
const STONE := preload("res://shaders/rock.gdshader")
const SMOKE := Color(0.12, 0.07, 0.24)
## How strongly a lamp lights up the haze of the picture "Max".
const AIR_LIGHT := 9.0
const LAMP_HEIGHT := Vector3.UP * 1.3
## An explosion is one large ball among smaller ones: how many, how far from its middle, how much later at most.
const BALLS := 6
const BALLS_AWAY := 0.62
const BALLS_LATE := 0.12
const BALL_START := 0.25
const FUNNEL_RINGS := 28
const FUNNEL_SIDES := 80
const SPIKES := 11
const SPIKE_SIDES := 7
const SPIKE_RINGS := 4
const SPIKE_LEAN := 0.45
const SPIKE_RISE := 0.1
const SPIKE_REST := 0.55
const SPIKE_SINK := 0.35
const ROCK := Color(0.2, 0.15, 0.3)
const DEBRIS_LIFE := 1.7
const CHUNK_GLOW := 0.22
## The box under the table's face that debris bounces on.
const FLOOR := Vector3(16, 1, 16)
## The stones of the picture "Max" leave embers behind and raise dust that rolls out over the table.
const EMBERS := 900
const EMBERS_A_SECOND := 24.0
const EMBER_SIZE := 0.12
const EMBER_LIFE := 0.7
const DUST := 44
const DUST_LIFE := 1.5
const DUST_SIZE := 2.1
const DUST_LIGHT := 0.34
const DUST_SHARE := 0.75 # of the stones' speed
const SCORCH_HEIGHT := Vector3.UP * 0.035

var effects: Effects


func _ready() -> void:
	var table := GPUParticlesCollisionBox3D.new()
	table.size = FLOOR
	table.position.y = -FLOOR.y / 2
	add_child(table)


## Lights the table and all that stands on it for a moment.
func lamp(at: Vector3, color: Color, power: float, time: float, reach := 9.0) -> void:
	var light := OmniLight3D.new()
	light.light_color = color
	light.omni_range = reach
	light.light_energy = power
	light.position = at + LAMP_HEIGHT
	light.shadow_enabled = Lavish.on
	light.light_volumetric_fog_energy = AIR_LIGHT
	add_child(light)
	var tween := light.create_tween()
	tween.tween_property(light, "light_energy", 0.0, time).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
	tween.tween_callback(light.queue_free)


## A ball of power grows for `time` where a monster is about to strike; its light grows with it.
func gather(at: Vector3, size: float, color: Color, heart: Color, time: float) -> void:
	var ball := _ball(at, size, color, heart, color, time * 2.0)
	ball.scale = Vector3.ONE * 0.01
	# Grown to its full size, half its age is over: it is gone before it cools.
	var tween := ball.create_tween()
	tween.tween_property(ball, "scale", Vector3.ONE * size, time).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
	tween.tween_callback(ball.queue_free)
	var light := OmniLight3D.new()
	light.light_color = color
	light.omni_range = 7.0
	light.light_energy = 0.0
	ball.add_child(light)
	light.create_tween().tween_property(light, "light_energy", 5.0, time)


## Billows out in all directions and cools down to `smoke`.
func explode(at: Vector3, size: float, color: Color, heart: Color, smoke: Color, time := 0.85) -> void:
	_grow(_ball(at + Vector3.UP * size * 0.12, size * 0.5, color, heart, smoke, time), size * 0.5, time)
	for i in BALLS:
		var turn := TAU * i / BALLS + randf_range(-0.3, 0.3)
		var spot := Vector3(cos(turn), randf_range(0.1, 0.75), sin(turn)) * size * BALLS_AWAY * 0.5
		var small := size * randf_range(0.2, 0.32)
		effects.after(randf() * BALLS_LATE, func() -> void:
			var ball := _ball(at + spot * 0.4, small, color, heart, smoke, time * randf_range(0.7, 1.0))
			_grow(ball, small, time)
			ball.create_tween().tween_property(ball, "position", at + spot * 1.5, time).set_ease(Tween.EASE_OUT) \
					.set_trans(Tween.TRANS_QUART))


func _ball(at: Vector3, size: float, color: Color, heart: Color, smoke: Color, time: float) -> MeshInstance3D:
	var node := effects.shader_quad(FIREBALL, Vector2.ONE, color, time)
	var mesh := SphereMesh.new()
	mesh.radius = 0.5
	mesh.height = 1.0
	node.mesh = mesh
	node.material_override.set_shader_parameter("heart", heart)
	node.material_override.set_shader_parameter("smoke", smoke)
	node.material_override.set_shader_parameter("seed", randf() * 50.0)
	node.position = at
	node.scale = Vector3.ONE * size
	node.extra_cull_margin = size
	return node


func _grow(node: Node3D, size: float, time: float) -> void:
	node.scale = Vector3.ONE * size * BALL_START
	node.create_tween().tween_property(node, "scale", Vector3.ONE * size, time).set_ease(Tween.EASE_OUT) \
			.set_trans(Tween.TRANS_EXPO)


## A wave of pressure that bends the picture behind it.
func shock(at: Vector3, size: float, color: Color, time := 0.5) -> void:
	var node := effects.shader_quad(SHOCK, Vector2.ONE, color, time)
	node.mesh = SphereMesh.new()
	node.position = at
	_grow(node, size, time)


## A wall in a circle around `at`; `form` holds the settings of funnel.gdshader.
func funnel(at: Vector3, color: Color, heart: Color, form: Dictionary, time: float) -> void:
	var node := effects.shader_quad(FUNNEL, Vector2.ONE, color, time)
	var mesh := CylinderMesh.new()
	mesh.height = 1.0
	mesh.rings = FUNNEL_RINGS
	mesh.radial_segments = FUNNEL_SIDES
	mesh.cap_top = false
	mesh.cap_bottom = false
	node.mesh = mesh
	node.material_override.set_shader_parameter("heart", heart)
	for setting: String in form:
		node.material_override.set_shader_parameter(setting, form[setting])
	node.position = at
	node.rotation.y = randf() * TAU
	node.extra_cull_margin = 5.0


## Spikes of rock break out of the table around `at` and sink back.
func spikes(at: Vector3, size: float, color: Color) -> void:
	for i in SPIKES:
		var turn := TAU * i / SPIKES + randf_range(-0.2, 0.2)
		var way := Vector3(cos(turn), 0, sin(turn))
		var tall := size * randf_range(0.45, 0.95)
		_spike(at + way * size * randf_range(0.32, 0.6), way, tall, color, randf() * 0.1)


func _spike(at: Vector3, way: Vector3, tall: float, color: Color, late: float) -> void:
	var node := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = 0.0
	mesh.bottom_radius = tall * 0.2
	mesh.height = tall
	mesh.radial_segments = SPIKE_SIDES
	mesh.rings = SPIKE_RINGS
	node.mesh = mesh
	var look := ShaderMaterial.new()
	look.shader = STONE
	look.set_shader_parameter("tint", color)
	look.set_shader_parameter("stone", ROCK)
	look.set_shader_parameter("tall", tall)
	node.material_override = look
	add_child(node)
	node.basis = Basis(Vector3.UP.cross(way).normalized(), SPIKE_LEAN * randf_range(0.5, 1.3))
	var out := at + node.basis.y * tall * 0.4
	var inside := at - node.basis.y * tall * 0.6
	node.position = inside
	var tween := node.create_tween()
	tween.tween_interval(late)
	tween.tween_property(node, "position", out, SPIKE_RISE).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
	tween.tween_interval(SPIKE_REST)
	tween.tween_property(node, "position", inside, SPIKE_SINK).set_ease(Tween.EASE_IN)
	tween.tween_callback(node.queue_free)


## Chunks of the table fly up, fall and bounce; their light goes out as they cool.
func debris(at: Vector3, color: Color, count: int, speed: float, size := 0.13) -> void:
	var burst := GPUParticles3D.new()
	burst.amount = Lavish.count(count)
	burst.fixed_fps = Effects.PARTICLE_FPS
	burst.lifetime = DEBRIS_LIFE
	burst.one_shot = true
	burst.explosiveness = 0.95
	burst.collision_base_size = size / 2
	var motion := ParticleProcessMaterial.new()
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	motion.emission_sphere_radius = 0.5
	motion.direction = Vector3.UP
	motion.spread = 62.0
	motion.initial_velocity_min = speed * 0.45
	motion.initial_velocity_max = speed
	motion.gravity = Vector3(0, -17, 0)
	motion.scale_min = 0.35
	motion.scale_max = 1.3
	motion.angle_max = 360.0
	motion.particle_flag_rotate_y = true
	motion.collision_mode = ParticleProcessMaterial.COLLISION_RIGID
	motion.collision_bounce = 0.38
	motion.collision_friction = 0.25
	motion.scale_curve = _shrinking()
	burst.process_material = motion
	var chunk := PrismMesh.new()
	chunk.size = Vector3(size, size * 1.3, size * 0.7)
	var rock := StandardMaterial3D.new()
	rock.albedo_color = ROCK
	rock.metallic = 0.4
	rock.roughness = 0.4
	rock.emission_enabled = true
	rock.emission = color
	rock.emission_energy_multiplier = CHUNK_GLOW
	chunk.material = rock
	burst.draw_pass_1 = chunk
	burst.position = at
	add_child(burst)
	if Lavish.on:
		_add_embers(burst, color)
		_dust(at, color, speed * DUST_SHARE)
	burst.create_tween().tween_property(rock, "emission_energy_multiplier", 0.0, DEBRIS_LIFE * 0.7)
	burst.finished.connect(burst.queue_free)


# Every stone of `stones` leaves a trail of glowing dots.
func _add_embers(stones: GPUParticles3D, color: Color) -> void:
	var embers := effects.emitter(color, EMBERS, EMBER_LIFE, EMBER_SIZE)
	embers.emitting = false
	var drift: ParticleProcessMaterial = embers.process_material
	drift.gravity = Vector3(0, -1.5, 0)
	drift.initial_velocity_max = 0.4
	stones.add_child(embers)
	stones.sub_emitter = stones.get_path_to(embers)
	var motion: ParticleProcessMaterial = stones.process_material
	motion.sub_emitter_mode = ParticleProcessMaterial.SUB_EMITTER_CONSTANT
	motion.sub_emitter_frequency = EMBERS_A_SECOND


# Dust rolls out over the table in all directions and thins.
func _dust(at: Vector3, color: Color, speed: float) -> void:
	var cloud := effects.emitter(Color(color, DUST_LIGHT), DUST, DUST_LIFE, DUST_SIZE, "smoke_04")
	cloud.one_shot = true
	cloud.explosiveness = 1.0
	var motion: ParticleProcessMaterial = cloud.process_material
	motion.direction = Vector3.RIGHT
	motion.spread = 180.0
	motion.flatness = 1.0
	motion.gravity = Vector3.UP * 0.35
	motion.initial_velocity_min = speed * 0.5
	motion.initial_velocity_max = speed
	motion.damping_min = speed * 0.7
	motion.damping_max = speed * 0.9
	# No hard line where a cloud meets the table.
	var look: StandardMaterial3D = cloud.draw_pass_1.material
	look.proximity_fade_enabled = true
	look.proximity_fade_distance = 0.7
	cloud.position = at + Vector3.UP * 0.25
	add_child(cloud)
	cloud.finished.connect(cloud.queue_free)


# Whole for most of its life, then gone.
static func _shrinking() -> CurveTexture:
	var curve := Curve.new()
	curve.add_point(Vector2(0, 1))
	curve.add_point(Vector2(0.75, 1))
	curve.add_point(Vector2(1, 0))
	var picture := CurveTexture.new()
	picture.curve = curve
	return picture


## The mark a blow leaves on the table.
func scorch(at: Vector3, size: float, color: Color, time := 3.0) -> void:
	var node := effects.shader_quad(SCORCH, Vector2.ONE * size, color, time)
	node.material_override.set_shader_parameter("seed", randf() * 50.0)
	node.position = Vector3(at.x, 0, at.z) + SCORCH_HEIGHT
	node.rotation.x = -PI / 2


## Every kind once, unseen, so that the first battle does not wait for them (Effects.warm_up).
func warm_up(at: Vector3) -> void:
	var tiny := Effects.UNSEEN
	explode(at, tiny, Color.BLACK, Color.BLACK, Color.BLACK, Effects.WARM_TIME)
	funnel(at, Color(Color.BLACK, 0), Color.BLACK, {"height": tiny, "foot": tiny, "mouth": tiny}, Effects.WARM_TIME)
	shock(at, tiny, Color.BLACK, Effects.WARM_TIME)
	scorch(at, tiny, Color.BLACK, Effects.WARM_TIME)
	spikes(at, tiny, Color.BLACK)
	debris(at, Color.BLACK, 1, 0.0, tiny)
	lamp(at, Color.BLACK, 0.01, Effects.WARM_TIME)
