class_name FreeDuel
extends Control
## The page of a free duel: the player's deck against the opponent's, either of them any deck of the game or one the
## player built.

signal asked(what: String)

const GAP := Hud.MARGIN
const FOOT := 58.0
const VS_LETTERS := 40
const LINES := 84.0


func _init(hud: Hud, own: Dictionary, foe: Dictionary, area: Rect2) -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	var tall := area.size.y > area.size.x
	var foot_rows := 2 if tall else 1
	var body := area.grow_side(SIDE_BOTTOM, -foot_rows * (FOOT + GAP))
	var share := Vector2(1, 0.5) if tall else Vector2(0.5, 1)
	var step := body.size * (Vector2(0, 0.5) if tall else Vector2(0.5, 0))
	var sides := [[own, "YOUR DECK", Hud.BLUE, "own"], [foe, "OPPONENT", Hud.RED, "foe"]]
	for i in sides.size():
		var place := Rect2(body.position + step * i, body.size * share).grow(-GAP / 2)
		add_child(_plate(hud, sides[i], place))
	var sign_of := hud.text_label("VS", VS_LETTERS, Hud.GOLD.lightened(0.4))
	sign_of.add_theme_font_override("font", hud.headline)
	sign_of.add_theme_constant_override("outline_size", 14)
	sign_of.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	sign_of.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sign_of.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	sign_of.size = Vector2.ONE * VS_LETTERS * 2
	sign_of.position = body.get_center() - sign_of.size / 2
	add_child(sign_of)
	var buttons := [
		{"label": "BUILD A DECK", "send": "build"}, {"label": "RANDOM RIVAL", "send": "random"},
		{"label": "DUEL", "send": "duel", "primary": true},
	]
	var half := (area.size.x - GAP) / 2
	var third := (area.size.x - GAP * 2) / 3
	for i in buttons.size():
		var place := Rect2(area.position.x + i * (third + GAP), area.end.y - FOOT, third, FOOT)
		if tall:
			place = Rect2(area.position.x + i * (half + GAP), area.end.y - FOOT * 2 - GAP, half, FOOT)
			if i == 2:
				place = Rect2(area.position.x, area.end.y - FOOT, area.size.x, FOOT)
		add_child(RunScreen.make_button(buttons[i], Hud.BLUE, place, asked.emit.bind(buttons[i].send)))


# One side: [deck, heading, colour, what a tap asks for].
func _plate(hud: Hud, side: Array, place: Rect2) -> Portrait:
	var deck: Dictionary = side[0]
	var plate := Portrait.new(hud, int(deck.ace), 0.55, 14.0, true)
	plate.position = place.position
	plate.size = place.size
	plate.mouse_filter = MOUSE_FILTER_STOP
	hud.on_tap(plate, asked.emit.bind(side[3]))
	var color: Color = side[2]
	var room := place.size.x - 28
	var lines := [
		[side[1], 14, color.lightened(0.5), 0.0, 22.0], [deck.title, 24, Color.WHITE, 20.0, 34.0],
		["%s  ·  tap to change" % deck.subtitle, 13, Color(1, 1, 1, 0.75), 52.0, 22.0],
	]
	for line: Array in lines:
		var label := hud.text_label(line[0], line[1], line[2])
		if line[1] == 24:
			label.add_theme_font_override("font", hud.headline)
		label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		label.add_theme_constant_override("outline_size", 6)
		label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.75))
		label.position = Vector2(14, place.size.y - LINES + line[3])
		label.size = Vector2(room, line[4])
		plate.add_child(label)
	return plate
