class_name Arena
extends Node3D
## Where the duel takes place. Every arena builds its own scene around the table (space_arena.gd, sanctum_arena.gd) and
## answers to what happens in the duel.

const NEAR_COLOR := Color(0.25, 0.6, 1.0)
const FAR_COLOR := Color(1.0, 0.28, 0.3)
const FLARE_FADE := 1.4

## How much the zones look like glass that lies on the table; 0 where the table has its own.
var zone_glass := 1.0
## The loop in res://sound that is heard here.
var ambience := "ambience_space"
var environment: Environment
var _table := Node3D.new()
var _glare := 0.0


static func create(kind: String) -> Arena:
	return SpaceArena.new() if kind == "space" else SanctumArena.new()


## The table; the main menu shows the arena without it.
func show_table(shown: bool) -> void:
	_table.visible = shown


## Lights up the half of the player whose turn it is.
func show_turn(_player: int) -> void:
	pass


## The table takes damage: `lost` is the share of a player's Life Points that is gone. Returns whether it cracks further.
func wound(_player: int, _lost: float) -> bool:
	return false


## Something happened at a place on the table: the arena answers in its colour. `strength`: 1 for the greatest moments.
func react(_at: Vector3, _color: Color, _strength: float) -> void:
	pass


## Everything that shines flares up when something big happens, then settles.
func flare(amount: float) -> void:
	_glare = maxf(_glare, amount)


func _process(delta: float) -> void:
	if _glare > 0.0:
		_glare = maxf(_glare - delta * FLARE_FADE, 0.0)
		_light(_glare)


## Shows the flare at `glare`, from 0 to 1.
func _light(_strength: float) -> void:
	pass


func _add_environment(background: Color) -> Environment:
	environment = Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = background
	environment.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	environment.glow_enabled = true
	environment.glow_intensity = 0.6
	environment.glow_bloom = 0.04
	environment.glow_hdr_threshold = 1.0
	var node := WorldEnvironment.new()
	node.environment = environment
	add_child(node)
	return environment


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


## Small things that drift through a box around `at`; each looks like `mesh`.
func _add_drift(mesh: Mesh, amount: int, lifetime: float, at: Vector3, extents: Vector3) -> ParticleProcessMaterial:
	var drift := GPUParticles3D.new()
	drift.amount = amount
	drift.lifetime = lifetime
	drift.preprocess = lifetime
	var motion := ParticleProcessMaterial.new()
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	motion.emission_box_extents = extents
	motion.gravity = Vector3.ZERO
	motion.initial_velocity_min = 0.05
	motion.initial_velocity_max = 0.3
	motion.direction = Vector3.UP
	motion.spread = 90.0
	motion.scale_min = 0.4
	motion.scale_max = 1.3
	drift.process_material = motion
	drift.draw_pass_1 = mesh
	drift.position = at
	add_child(drift)
	return motion
