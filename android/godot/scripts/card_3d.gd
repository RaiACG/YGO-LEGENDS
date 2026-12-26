class_name Card3D
extends Node3D
## One card on the table: a front and a back, a glow around it, and smoke over one that is set. Its local +Z is the front.

const FACE := preload("res://shaders/card_face.gdshader")
const AURA := preload("res://shaders/aura.gdshader")
const SMOKE := preload("res://shaders/smoke.gdshader")
const OUTLINE := preload("res://shaders/outline.gdshader")
const EDGE := preload("res://shaders/card_edge.gdshader")
const SHADOW := preload("res://shaders/card_shadow.gdshader")
const SHADOW_SCALE := Vector2(1.36, 1.25)
const GLOW_SCALE := Vector2(1.42, 1.3)
const AURA_SCALE := Vector2(1.5, 1.36)
const MIST := preload("res://art/sanctum/mist.webp")
const SMOKE_SCALE := Vector2(1.95, 1.65)
const SMOKE_HEIGHT := 0.03
const SHROUD_TIME := 0.6
## Half of it: thicker than a real card, so that it is seen on the table.
const THICKNESS := 0.02
## The edge ends a little inside the faces, whose corners are round.
const EDGE_SIZE := 0.985
const WAKE_TIME := 0.5
const LYING_HEIGHT := 0.3

static var _quad: QuadMesh
static var _glow_quad: QuadMesh
static var _aura_quad: QuadMesh
static var _smoke_quad: QuadMesh
static var _shadow_quad: QuadMesh
static var _edge_mesh: BoxMesh

var code := 0
var pos := Places.FACE_UP
var place := ""
var _art: CardArt
var _front: ShaderMaterial
var _back: ShaderMaterial
var _glow: ShaderMaterial
var _glow_mesh: MeshInstance3D
var _move: Tween
var _awake := false
# The light around an awake royal or full-frame card, or null.
var _aura: MeshInstance3D
var _shrouded := false
# The smoke of a set card, or null.
var _smoke: MeshInstance3D
var _drift: Tween


## The picture on its face now.
func picture() -> Texture2D:
	return _art.texture(code)


## `on_table`: it throws a shadow on the table under it.
func _init(art: CardArt, on_table := true) -> void:
	_art = art
	if not _quad:
		_quad = QuadMesh.new()
		_quad.size = Places.CARD
		_glow_quad = QuadMesh.new()
		_glow_quad.size = Places.CARD * GLOW_SCALE
		_aura_quad = QuadMesh.new()
		_aura_quad.size = Places.CARD * AURA_SCALE
		_smoke_quad = QuadMesh.new()
		_smoke_quad.size = Places.CARD * SMOKE_SCALE
		_shadow_quad = QuadMesh.new()
		_shadow_quad.size = Places.CARD * SHADOW_SCALE
	if on_table:
		_add_shadow()
	_add_edge()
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


func _add_shadow() -> void:
	var shadow := MeshInstance3D.new()
	shadow.mesh = _shadow_quad
	shadow.material_override = ShaderMaterial.new()
	shadow.material_override.shader = SHADOW
	shadow.material_override.set_shader_parameter("inner", Vector2.ONE / SHADOW_SCALE)
	# Under everything else that is see-through on the table.
	shadow.material_override.render_priority = -1
	shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(shadow)


func _add_edge() -> void:
	if not _edge_mesh:
		_edge_mesh = BoxMesh.new()
		_edge_mesh.size = Vector3(Places.CARD.x * EDGE_SIZE, Places.CARD.y * EDGE_SIZE, THICKNESS * 1.96)
		_edge_mesh.material = ShaderMaterial.new()
		_edge_mesh.material.shader = EDGE
	var edge := MeshInstance3D.new()
	edge.mesh = _edge_mesh
	edge.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(edge)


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
		show_code(code)


func show_code(value: int) -> void:
	code = value
	_front.set_shader_parameter("picture", _art.texture(code))
	Finish.dress(_front, code)
	_dress_aura()


## On the field the artwork of a royal card moves more, and light rises around it.
func wake(up: bool) -> void:
	if up == _awake:
		return
	_awake = up
	_dress_aura()
	var tween := create_tween()
	tween.tween_method(_set_awake, float(not up), float(up), WAKE_TIME).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func _set_awake(share: float) -> void:
	_front.set_shader_parameter("awake", maxf(share, 0.0))
	if _aura:
		_aura.material_override.set_shader_parameter("awake", maxf(share, 0.0))


func _dress_aura() -> void:
	var wanted := _awake and Finish.has_aura(code)
	if _aura and not wanted:
		_aura.queue_free()
		_aura = null
	elif wanted and not _aura:
		_aura = MeshInstance3D.new()
		_aura.mesh = _aura_quad
		_aura.material_override = ShaderMaterial.new()
		_aura.material_override.shader = AURA
		_aura.material_override.set_shader_parameter("inner", Vector2.ONE / AURA_SCALE)
		_aura.material_override.set_shader_parameter("awake", _front.get_shader_parameter("awake"))
		_aura.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(_aura)
	if _aura:
		_aura.material_override.set_shader_parameter("picture", _art.texture(code))
		Finish.dress(_aura.material_override, code)


## The player's own set card shows its face, in the dark and wrapped in smoke.
func shroud(on: bool) -> void:
	if on == _shrouded:
		return
	_shrouded = on
	if on and not _smoke:
		_smoke = MeshInstance3D.new()
		_smoke.mesh = _smoke_quad
		_smoke.material_override = ShaderMaterial.new()
		_smoke.material_override.shader = SMOKE
		_smoke.material_override.set_shader_parameter("inner", Vector2.ONE / SMOKE_SCALE)
		_smoke.material_override.set_shader_parameter("mist", MIST)
		_smoke.material_override.set_shader_parameter("phase", randf())
		_smoke.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_smoke.position.z = SMOKE_HEIGHT
		add_child(_smoke)
	if _drift:
		_drift.kill()
	_drift = create_tween()
	_drift.tween_method(_set_shroud, float(not on), float(on), SHROUD_TIME)
	if not on:
		_drift.tween_callback(func() -> void:
			_smoke.queue_free()
			_smoke = null)


func _set_shroud(share: float) -> void:
	_front.set_shader_parameter("shroud", share)
	_smoke.material_override.set_shader_parameter("shroud", share)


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


## Whether it is seen on the table, not on its way there.
func lies() -> bool:
	return visible and position.y < LYING_HEIGHT


## Turns into light that rises to `up` and is gone: a Tribute or a material.
func ascend(up: Vector3, time: float) -> void:
	glow(Color.TRANSPARENT)
	create_tween().tween_method(_set_flash, 0.0, 1.0, time * 0.6)
	var thin := Transform3D(transform.basis.scaled_local(Vector3.ONE * 0.12), up)
	travel(thin, time).tween_callback(queue_free)


## Moves to a transform in an arc of the given height; `rolls`: how often it turns over about its long side on the way.
func travel(to: Transform3D, time: float, arc := 0.0, ease := Tween.EASE_IN_OUT, rolls := 0) -> Tween:
	if _move:
		_move.kill()
	var from := transform
	var turn_from := from.basis.get_rotation_quaternion()
	var turn_to := to.basis.get_rotation_quaternion()
	var scale_from := from.basis.get_scale()
	var scale_to := to.basis.get_scale()
	var follow := func(t: float) -> void:
		var origin := from.origin.lerp(to.origin, t) + Vector3.UP * arc * sin(t * PI)
		var way := turn_from.slerp(turn_to, t) * Quaternion(Vector3.UP, TAU * rolls * t)
		var turn := Basis(way).scaled_local(scale_from.lerp(scale_to, t))
		transform = Transform3D(turn, origin)
	_move = create_tween()
	_move.tween_method(follow, 0.0, 1.0, time).set_trans(Tween.TRANS_CUBIC).set_ease(ease)
	return _move
