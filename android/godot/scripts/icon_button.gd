class_name IconButton
extends CutButton
## A small square button with a drawn symbol: "menu", "gear" or "back".

const TEETH := 8

var icon := ""


func _init(symbol: String, color := Hud.BLUE) -> void:
	super("", color)
	icon = symbol


func _draw() -> void:
	var middle := size / 2
	var reach := size.y * 0.24
	match icon:
		"menu":
			for i: int in [-1, 0, 1]:
				draw_line(middle + Vector2(-reach, i * reach * 0.75), middle + Vector2(reach, i * reach * 0.75), ink, 2.2, true)
		"back":
			draw_polyline([middle + Vector2(reach * 0.4, -reach), middle + Vector2(-reach * 0.5, 0),
					middle + Vector2(reach * 0.4, reach)], ink, 2.6, true)
		"gear":
			draw_arc(middle, reach * 0.8, 0, TAU, 40, ink, reach * 0.4, true)
			for i in TEETH:
				var way := Vector2.from_angle(i * TAU / TEETH)
				draw_line(middle + way * reach * 0.8, middle + way * reach * 1.32, ink, reach * 0.42, true)
