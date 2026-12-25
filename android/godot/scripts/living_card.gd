class_name LivingCard
extends Control
## A large card whose monster steps out of the frame. Card, shadow and monster shift against each other with the tilt of
## the phone, so there is depth between them.

const LOOK := preload("res://shaders/breakout.gdshader")
## The monster's size once it is out, as a multiple of its size in the artwork: on a card one reads, and in a summon.
const GROWN := 1.2
const BURST := 1.6
const STEP_TIME := 0.45
## How far a bursting monster reaches past each side of its card, as a share of the card's width.
const OVERHANG := 0.12
## How far the monster moves against its card at full tilt, as a share of the card's width.
const DEPTH := 0.035
const SHADOW_OFFSET := Vector2(0.025, 0.03)
const GRAVITY := 9.8
const SWAY := 0.5
const FOLLOW := 5.0

var _monster: TextureRect
var _shadow: TextureRect
var _rest: Vector2
var _out := 0.0
var _tilt := Vector2.ZERO
var _rest_tilt := Vector2.INF


func _init(hud: Hud, code: int, width: float) -> void:
	size = Vector2(width, width * Places.CARD.y / Places.CARD.x)
	mouse_filter = MOUSE_FILTER_IGNORE
	var card := hud.card_picture(code)
	card.size = size
	if card.material:
		# The monster is out of this artwork.
		card.material.set_shader_parameter("living", 0.0)
	add_child(card)
	_shadow = _cut_out(code, 1.0)
	_monster = _cut_out(code, 0.0)
	_rest = _monster.position


# The cut-out exactly over the monster in the card's artwork. It grows from the artwork's lower edge.
func _cut_out(code: int, shadow: float) -> TextureRect:
	var own := CardPictures.of(code)
	var window := CardPictures.window(own) if own else Hud.window_of(code)
	var picture := TextureRect.new()
	picture.texture = CardArt.figure(code)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	picture.mouse_filter = MOUSE_FILTER_IGNORE
	picture.position = window.position * size
	picture.size = window.size * size
	picture.pivot_offset = picture.size * Vector2(0.5, 1.0)
	var look := ShaderMaterial.new()
	look.shader = LOOK
	look.set_shader_parameter("shadow", shadow)
	picture.material = look
	add_child(picture)
	return picture


## The monster grows out of the artwork to `grown` times its size there.
func step_out(grown: float, delay := 0.0) -> void:
	_show_out(0.0, grown)
	var tween := create_tween()
	tween.tween_interval(maxf(delay, 0.01))
	tween.tween_method(_show_out.bind(grown), 0.0, 1.0, STEP_TIME).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func _show_out(share: float, grown: float) -> void:
	_out = share
	_monster.scale = Vector2.ONE * lerpf(1.0, grown, share)
	_shadow.scale = _monster.scale
	_shadow.modulate.a = clampf(share, 0.0, 1.0)
	_monster.material.set_shader_parameter("burst", sin(clampf(share, 0.0, 1.0) * PI))


func _process(delta: float) -> void:
	_tilt = _tilt.lerp(_wanted_tilt(), minf(delta * FOLLOW, 1.0))
	var shift := _tilt * DEPTH * size.x * _out
	_monster.position = _rest + shift
	_shadow.position = _rest - shift * 0.5 + SHADOW_OFFSET * size.x * _out


# From -1 to 1: how the phone is held compared to when the card appeared, or a slow sway without a sensor.
func _wanted_tilt() -> Vector2:
	var gravity := Input.get_gravity() / GRAVITY
	if gravity.is_zero_approx():
		var time := Time.get_ticks_msec() / 1000.0
		return Vector2(sin(time * 1.1), cos(time * 0.8) * 0.5) * SWAY
	var held := Vector2(gravity.x, -gravity.y)
	if _rest_tilt == Vector2.INF:
		_rest_tilt = held
	return ((held - _rest_tilt) * 2.0).limit_length(1.0)
