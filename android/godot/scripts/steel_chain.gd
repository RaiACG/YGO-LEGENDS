class_name SteelChain
extends MultiMeshInstance3D
## A chain of steel links between two points, bent by `bulge` in its middle. Its oval links hook into each other; it can
## shoot out link by link and burst.

const STEEL := preload("res://shaders/steel.gdshader")
const SHADOW := preload("res://shaders/chain_shadow.gdshader")
## A link is a wire bent around two half circles joined by straight sides.
const WIRE := 0.036
const BEND := 0.078
const SIDE := 0.058 # half the length of a straight side
const PITCH := 2.0 * (SIDE + BEND - WIRE) # from one link to the next that hangs in it
const STEPS_AROUND := 56
const STEPS_WIRE := 14
## Links lie turned to both sides of the line of sight, so that none is seen on its edge.
const LEAN := PI / 4
const WOBBLE := 0.12
const SLACK := 4.0 # how much deeper it hangs before it is pulled taut
const DRAW_TIME := 0.22
const PULL_TIME := 0.3
const FALL_TIME := 0.75
const FALL := 9.0
const SHADOW_OFFSET := Vector3(0.05, -0.07, 0.0)
const FLAT := 0.02

static var _link: ArrayMesh

var _from: Vector3
var _to: Vector3
var _bulge: Vector3
var _shadow: ShaderMaterial
var _speeds: Array[Vector3] = []
var _wobbles: Array[float] = []


func _init(from: Vector3, to: Vector3, bulge: Vector3, color: Color) -> void:
	_from = from
	_to = to
	_bulge = bulge
	var steel := ShaderMaterial.new()
	steel.shader = STEEL
	steel.set_shader_parameter("tint", color)
	material_override = steel
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_custom_data = true
	multimesh.mesh = _link_mesh()
	multimesh.instance_count = maxi(2, roundi(_length() / PITCH))
	for i in multimesh.instance_count:
		_speeds.append(Vector3(randf_range(-2.4, 2.4), randf_range(-0.5, 4.0), randf_range(-0.5, 2.5)))
		_wobbles.append(randf_range(-WOBBLE, WOBBLE))
	_hang(1.0)


## Throws its shadow on the card it lies on, whose face is the plane z = `height` around the chain's origin.
func shade(height: float, half_card: Vector2) -> void:
	var shadow := MultiMeshInstance3D.new()
	shadow.multimesh = multimesh
	var look := ShaderMaterial.new()
	look.shader = SHADOW
	look.set_shader_parameter("half_card", half_card)
	shadow.material_override = look
	_shadow = look
	shadow.position = SHADOW_OFFSET + Vector3.BACK * height
	shadow.scale.z = FLAT
	add_child(shadow)


func _process(_delta: float) -> void:
	if _shadow:
		_shadow.set_shader_parameter("to_card", Projection(global_transform.affine_inverse()))


## Shoots from its first point to its second and is pulled taut.
func shoot() -> void:
	_hang(SLACK)
	multimesh.visible_instance_count = 0
	var tween := create_tween()
	tween.tween_property(multimesh, "visible_instance_count", multimesh.instance_count, DRAW_TIME)
	tween.tween_method(_hang, SLACK, 1.0, PULL_TIME).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


## Glows and flies apart.
func burst() -> void:
	var tween := create_tween()
	tween.tween_method(_fall, 0.0, FALL_TIME, FALL_TIME)
	tween.tween_callback(queue_free)


func _curve(share: float, slack: float) -> Vector3:
	return _from.lerp(_to, share) + _bulge * slack * 4.0 * share * (1.0 - share)


func _length() -> float:
	var length := 0.0
	for i in STEPS_AROUND:
		length += _curve(float(i) / STEPS_AROUND, 1.0).distance_to(_curve((i + 1.0) / STEPS_AROUND, 1.0))
	return length


# Lays the links along the curve, every other one turned to the other side.
func _hang(slack: float) -> void:
	var count := multimesh.instance_count
	for i in count:
		var share := (i + 0.5) / count
		var along := (_curve(share + 0.01, slack) - _curve(share - 0.01, slack)).normalized()
		var side := Vector3.BACK.cross(along).normalized()
		var turn := Basis(along, side, along.cross(side))
		var lean := (LEAN if i % 2 else -LEAN) + _wobbles[i]
		multimesh.set_instance_transform(i, Transform3D(turn * Basis(Vector3.RIGHT, lean), _curve(share, slack)))
		multimesh.set_instance_custom_data(i, Color(0, 0, 0))


func _fall(age: float) -> void:
	var count := multimesh.instance_count
	for i in count:
		var spin := Basis(_speeds[i].normalized(), age * 9.0 + i)
		var small := maxf(1.0 - smoothstep(FALL_TIME * 0.6, FALL_TIME, age), 0.01)
		var place := _curve((i + 0.5) / count, 1.0) + _speeds[i] * age + Vector3.DOWN * FALL * age * age / 2
		multimesh.set_instance_transform(i, Transform3D(spin.scaled(Vector3.ONE * small), place))
		multimesh.set_instance_custom_data(i, Color(1.0 - age / FALL_TIME, 0, 0))


# One link in the XY plane, its long way along X. UV.x runs around it from the middle of an end.
static func _link_mesh() -> ArrayMesh:
	if _link:
		return _link
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in STEPS_AROUND + 1:
		var share := float(i) / STEPS_AROUND
		var spot := _wire(share)
		var out: Vector2 = spot[1]
		for k in STEPS_WIRE + 1:
			var turn := TAU * k / STEPS_WIRE
			var normal := Vector3(out.x * cos(turn), out.y * cos(turn), sin(turn))
			tool.set_normal(normal)
			tool.set_uv(Vector2(share, float(k) / STEPS_WIRE))
			tool.add_vertex(Vector3(spot[0].x, spot[0].y, 0) + normal * WIRE)
	for i in STEPS_AROUND:
		for k in STEPS_WIRE:
			var a := i * (STEPS_WIRE + 1) + k
			var b := a + STEPS_WIRE + 1
			for corner: int in [a, a + 1, b, b, a + 1, b + 1]:
				tool.add_index(corner)
	_link = tool.commit()
	return _link


# The middle of the wire at a share of the way around a link, and the direction that points out of the link there.
static func _wire(share: float) -> Array[Vector2]:
	var arc := PI * BEND
	var way := share * 2.0 * (arc + 2.0 * SIDE)
	var quarter := arc / 2
	if way < quarter or way > 3.0 * quarter + 4.0 * SIDE:
		var out := Vector2.from_angle((way if way < quarter else way - 2.0 * (arc + 2.0 * SIDE)) / BEND)
		return [Vector2(SIDE, 0) + out * BEND, out]
	if way < quarter + 2.0 * SIDE:
		return [Vector2(SIDE - (way - quarter), BEND), Vector2.DOWN]
	if way < 3.0 * quarter + 2.0 * SIDE:
		var out := Vector2.from_angle((way - 2.0 * SIDE) / BEND)
		return [Vector2(-SIDE, 0) + out * BEND, out]
	return [Vector2(-SIDE + (way - 3.0 * quarter - 2.0 * SIDE), -BEND), Vector2.UP]
