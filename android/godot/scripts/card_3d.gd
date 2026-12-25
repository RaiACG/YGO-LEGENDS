class_name Card3D
extends Node3D
## One card on the table: a front and a back, a glow around it and the numbers under a monster. Its local +Z is the front.

const FACE := preload("res://shaders/card_face.gdshader")
const OUTLINE := preload("res://shaders/outline.gdshader")
const GLOW_SCALE := Vector2(1.42, 1.3)
const THICKNESS := 0.012
const FOIL := 0.55

static var _quad: QuadMesh
static var _glow_quad: QuadMesh

var code := 0
var pos := Places.FACE_UP
var place := ""
var _art: CardArt
var _front: ShaderMaterial
var _back: ShaderMaterial
var _glow: ShaderMaterial
var _glow_mesh: MeshInstance3D
var _move: Tween
var _figure: Figure


## The picture on its face now.
func picture() -> Texture2D:
	return _art.texture(code)


func _init(art: CardArt) -> void:
	_art = art
	if not _quad:
		_quad = QuadMesh.new()
		_quad.size = Places.CARD
		_glow_quad = QuadMesh.new()
		_glow_quad.size = Places.CARD * GLOW_SCALE
	_front = _side(0.0)
	_back = _side(PI)
	_back.set_shader_parameter("picture", art.back)
	_glow = ShaderMaterial.new()
	_glow.shader = OUTLINE
	_glow.set_shader_parameter("inner", Vector2.ONE / GLOW_SCALE)
	_glow.set_shader_parameter("aspect", Places.CARD.y / Places.CARD.x)
	_glow_mesh = MeshInstance3D.new()
	_glow_mesh.mesh = _glow_quad
	_glow_mesh.material_override = _glow
	_glow_mesh.visible = false
	add_child(_glow_mesh)
	art.changed.connect(_on_art_changed)
	show_code(0)


func _side(turn: float) -> ShaderMaterial:
	var mesh := MeshInstance3D.new()
	var material := ShaderMaterial.new()
	material.shader = FACE
	mesh.mesh = _quad
	mesh.material_override = material
	mesh.rotation.y = turn
	# The hand floats high over the table and would darken it.
	mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mesh.position = Vector3(0, 0, THICKNESS if turn == 0.0 else -THICKNESS)
	add_child(mesh)
	return material


func _on_art_changed(ready_code: int) -> void:
	if ready_code == code:
		_front.set_shader_parameter("picture", _art.texture(code))


func show_code(value: int) -> void:
	code = value
	_front.set_shader_parameter("picture", _art.texture(code))
	foil(FOIL if _art.is_overframe(code) else 0.0)


## Lets the monster stand over its card, or puts it away.
func stand(up: bool) -> void:
	if _figure and (not up or _figure.code != code):
		_figure.queue_free()
		_figure = null
	if up and not _figure and CardArt.has_figure(code):
		_figure = Figure.new(self)
		add_child(_figure)
	if _figure:
		_figure.guard(bool(pos & Places.DEFENSE))


func is_standing() -> bool:
	return _figure != null


## The monster that stands over it now, or null.
func figure() -> Figure:
	return _figure


## How strongly the face shimmers like a foil card.
func foil(amount: float) -> void:
	_front.set_shader_parameter("foil", amount)


func glow(color: Color) -> void:
	_glow_mesh.visible = color.a > 0
	_glow.set_shader_parameter("tint", color)
	_front.set_shader_parameter("sheen", 0.35 if color.a > 0 else 0.0)


## Lays the glow behind the card, so that it does not shine over what is wrapped around it.
func sink_glow(depth: float) -> void:
	_glow_mesh.position.z = -depth


func dim(amount: float) -> void:
	_front.set_shader_parameter("dim", amount)


func flash(time := 0.35) -> void:
	var tween := create_tween()
	tween.tween_method(_set_flash, 1.0, 0.0, time).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)


func _set_flash(value: float) -> void:
	_front.set_shader_parameter("flash", value)


## Moves to a transform in an arc of the given height.
func travel(to: Transform3D, time: float, arc := 0.0) -> Tween:
	if _move:
		_move.kill()
	var from := transform
	var turn_from := from.basis.get_rotation_quaternion()
	var turn_to := to.basis.get_rotation_quaternion()
	var scale_from := from.basis.get_scale()
	var scale_to := to.basis.get_scale()
	var follow := func(t: float) -> void:
		var origin := from.origin.lerp(to.origin, t) + Vector3.UP * arc * sin(t * PI)
		var turn := Basis(turn_from.slerp(turn_to, t)).scaled_local(scale_from.lerp(scale_to, t))
		transform = Transform3D(turn, origin)
	_move = create_tween()
	_move.tween_method(follow, 0.0, 1.0, time).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	return _move
