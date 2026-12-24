class_name CutPanel
extends Control
## A dark glass panel with two cut corners and a bright rim, the shape every panel and button of the duel shares.

var fill := Color(0.03, 0.045, 0.085, 0.92)
var fill_end := Color(0.05, 0.08, 0.15, 0.92)
var rim := Color(0.35, 0.75, 1.0, 0.75)
var cut := 10.0
var thickness := 1.5


func _init(rim_color := Color(0.35, 0.75, 1.0, 0.75), corner := 10.0) -> void:
	rim = rim_color
	cut = corner


func _shape() -> PackedVector2Array:
	var c := minf(cut, minf(size.x, size.y) / 2)
	return PackedVector2Array([
		Vector2(c, 0), Vector2(size.x, 0), Vector2(size.x, size.y - c),
		Vector2(size.x - c, size.y), Vector2(0, size.y), Vector2(0, c),
	])


func _draw() -> void:
	if size.x < 2 or size.y < 2:
		return
	var points := _shape()
	var colors := PackedColorArray()
	for point in points:
		colors.append(fill.lerp(fill_end, point.y / size.y))
	draw_polygon(points, colors)
	points.append(points[0])
	draw_polyline(points, rim, thickness, true)
