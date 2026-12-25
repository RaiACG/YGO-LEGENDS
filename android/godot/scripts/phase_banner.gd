class_name PhaseBanner
extends Control
## The slanted band that tells a turn, a phase or a short message: it shoots over the table, its letters come one by one,
## and it leaves the way it came.

const SHADER := preload("res://shaders/phase_banner.gdshader")
const OPEN_TIME := 0.14
const LETTER_TIME := 0.016
const CLOSE_TIME := 0.16
const HEIGHT := 1.35 # of the band, by the size of its letters
const PLACE := 0.45 # of its middle, as a share of the display's height
const FILL := 0.86 # the most of the display's width that the letters take
const SLIDE := 26.0 # how far the letters still move while they come

var _look := ShaderMaterial.new()
var _label: Label
var _from_right := false


## `from_right`: the opponent's band comes from the other side.
func _init(label: Label, color: Color, from_right: bool) -> void:
	_label = label
	_from_right = from_right
	mouse_filter = MOUSE_FILTER_IGNORE
	_look.shader = SHADER
	_look.set_shader_parameter("tint", color)
	_look.set_shader_parameter("mirrored", float(from_right))


## Shows itself for `time` seconds with letters of the size `letters`, smaller when they would not fit.
func play(letters: int, time: float) -> void:
	var view := get_parent_control().size
	var font := _label.get_theme_font("font")
	var width := font.get_string_size(_label.text, HORIZONTAL_ALIGNMENT_LEFT, -1, letters).x
	var fitting := int(letters * minf(1.0, view.x * FILL / width))
	_label.add_theme_font_size_override("font_size", fitting)
	size = Vector2(view.x, letters * HEIGHT)
	position = Vector2(0, view.y * PLACE - size.y / 2)
	var band := ColorRect.new()
	band.material = _look
	band.size = size
	band.mouse_filter = MOUSE_FILTER_IGNORE
	_look.set_shader_parameter("size", size)
	add_child(band)
	_label.size = size
	_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_label.visible_characters_behavior = TextServer.VC_CHARS_AFTER_SHAPING
	_label.visible_characters = 0
	_label.position.x = SLIDE if _from_right else -SLIDE
	add_child(_label)
	var typing := LETTER_TIME * _label.text.length()
	var tween := create_tween().set_parallel()
	tween.tween_method(_set_open, 0.0, 1.0, OPEN_TIME).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	tween.tween_property(_label, "visible_characters", _label.text.length(), typing).set_delay(OPEN_TIME * 0.6)
	tween.tween_property(_label, "position:x", 0.0, typing + OPEN_TIME).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tween.tween_method(_set_gone, 0.0, 1.0, CLOSE_TIME).set_delay(time - CLOSE_TIME)
	tween.tween_property(_label, "modulate:a", 0.0, CLOSE_TIME * 0.7).set_delay(time - CLOSE_TIME)
	tween.chain().tween_callback(queue_free)


func _set_open(share: float) -> void:
	_look.set_shader_parameter("open", share)


func _set_gone(share: float) -> void:
	_look.set_shader_parameter("gone", share)
