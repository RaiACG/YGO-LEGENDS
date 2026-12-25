class_name CoinToss
extends Node3D
## A coin with a duelist on each side flies up before the camera and comes to rest with the winner's side to the player.

const SHADER := preload("res://shaders/coin.gdshader")
const RADIUS := 0.92
const THICKNESS := 0.13
## Its size on a narrow display, by the display's width over its height.
const NARROW := 0.85
const SEGMENTS := 72
const DEPTH := 6.0 # before the camera
const REST := Vector3(0, 0.42, -DEPTH)
const START := Vector3(0, -3.6, -DEPTH)
const PEAK := 1.0 # how far above its rest it flies
const FLIGHT_TIME := 1.45
const TURNS := 6
## Its spin is never quite straight.
const LEAN := 0.22
const FLASH := 0.55
const PUNCH := 1.18
const PUNCH_TIME := 0.22
const LEAVE_TIME := 0.22

var _look := ShaderMaterial.new()
var _coin := MeshInstance3D.new()
# Its size on this display.
var _size := Vector3.ONE


## `fighters`: the player and the CPU, each with an ace or a picture.
func _init(hud: Hud, fighters: Array) -> void:
	var mesh := CylinderMesh.new()
	mesh.top_radius = RADIUS
	mesh.bottom_radius = RADIUS
	mesh.height = THICKNESS
	mesh.radial_segments = SEGMENTS
	mesh.rings = 1
	_look.shader = SHADER
	_look.set_shader_parameter("radius", RADIUS)
	_coin.mesh = mesh
	_coin.material_override = _look
	_coin.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_coin)
	position = START
	for i in fighters.size():
		var side := "near" if i == 0 else "far"
		var fighter: Dictionary = fighters[i]
		if fighter.has("picture"):
			PictureBook.fetch(fighter.picture, func(picture: Texture2D) -> void: _look.set_shader_parameter(side, picture))
		else:
			_look.set_shader_parameter(side, hud.art.portrait(int(fighter.ace)))
			_look.set_shader_parameter(side + "_window", Hud.portrait_uniform(int(fighter.ace)))


func _ready() -> void:
	var view := get_viewport().get_visible_rect().size
	_size *= minf(1.0, view.x / view.y * NARROW)
	scale = _size


## Flies and comes to rest with the side of `winner` up.
func fly(winner: int) -> void:
	# Upright, its top looks at the camera; half a turn more shows the bottom.
	var rest := PI / 2 + PI * winner
	var tween := create_tween().set_parallel()
	tween.tween_method(_spin.bind(rest), TAU * TURNS, 0.0, FLIGHT_TIME).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	tween.tween_method(_rise, 0.0, 1.0, FLIGHT_TIME)
	await tween.finished
	_look.set_shader_parameter("flash", FLASH)
	var landing := create_tween().set_parallel()
	landing.tween_property(_look, "shader_parameter/flash", 0.0, PUNCH_TIME * 1.6)
	landing.tween_property(self, "scale", _size, PUNCH_TIME).from(_size * PUNCH).set_ease(Tween.EASE_OUT)


func leave() -> void:
	var tween := create_tween()
	tween.tween_property(self, "scale", _size * 0.01, LEAVE_TIME).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_BACK)
	tween.tween_callback(queue_free)


# `left`: how far it still has to turn.
func _spin(left: float, rest: float) -> void:
	_coin.basis = Basis(Vector3.BACK, LEAN * sin(left * 0.5)) * Basis(Vector3.RIGHT, rest - left)


func _rise(share: float) -> void:
	var height := lerpf(START.y, REST.y, 1.0 - pow(1.0 - share, 3.0)) + PEAK * sin(share * PI) * share
	position = Vector3(REST.x, height, REST.z)
