class_name TargetLock
extends Control
## Shows which cards an effect picks: a line of light shoots from its card to each of them and brackets close around it.
## It stays until the display takes it away.

const LOCK := preload("res://shaders/target_lock.gdshader")
const SHOOT_TIME := 0.13
const CLOSE_TIME := 0.24
const LINE_FADE := 0.4
const LINE_WIDTH := 7.0
const LINE_BEND := 0.16 # how far the line bows out, as a share of its length
const LINE_POINTS := 24
## The picture of a lock, as a multiple of the card's diagonal.
const PICTURE := 3.2

var _color: Color


func _init(color: Color) -> void:
	_color = color
	mouse_filter = MOUSE_FILTER_IGNORE


## `from`: the acting card's place on the display, or not finite when it has none.
func play(from: Vector2, targets: Array[Rect2]) -> void:
	for target in targets:
		if from.is_finite():
			_shoot(from, target.get_center())
		_close_around(target)


func _shoot(from: Vector2, to: Vector2) -> void:
	var line := Line2D.new()
	line.width = LINE_WIDTH
	line.default_color = _color.lightened(0.55)
	line.width_curve = _taper()
	line.material = CanvasItemMaterial.new()
	line.material.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	line.antialiased = true
	add_child(line)
	var middle := (from + to) / 2 + (to - from).orthogonal() * LINE_BEND
	var tween := create_tween()
	tween.tween_method(func(reach: float) -> void:
		var points := PackedVector2Array()
		for i in LINE_POINTS + 1:
			var t := reach * i / LINE_POINTS
			points.append(from.lerp(middle, t).lerp(middle.lerp(to, t), t))
		line.points = points, 0.0, 1.0, SHOOT_TIME)
	tween.tween_property(line, "modulate:a", 0.0, LINE_FADE)
	tween.tween_callback(line.queue_free)


# Thin where it starts, full at its tip.
static func _taper() -> Curve:
	var curve := Curve.new()
	curve.add_point(Vector2(0, 0.15))
	curve.add_point(Vector2(1, 1))
	return curve


func _close_around(target: Rect2) -> void:
	var lock := ColorRect.new()
	lock.mouse_filter = MOUSE_FILTER_IGNORE
	lock.size = Vector2.ONE * target.size.length() * PICTURE
	lock.position = target.get_center() - lock.size / 2
	var look := ShaderMaterial.new()
	look.shader = LOCK
	look.set_shader_parameter("size", lock.size)
	look.set_shader_parameter("card", target.size / 2)
	look.set_shader_parameter("tint", _color)
	look.set_shader_parameter("closed", 0.0)
	lock.material = look
	add_child(lock)
	var tween := create_tween()
	tween.tween_interval(SHOOT_TIME)
	tween.tween_method(func(share: float) -> void: look.set_shader_parameter("closed", share), 0.0, 1.0, CLOSE_TIME) \
			.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
