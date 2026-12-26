class_name CardSheet
extends Control
## Cards to look through during a duel, over everything else; a tap on one shows what it does beside them. Nothing is
## chosen here, and a question that waits stays as it is.

signal tapped(code: int)
signal closed

const GAP := Hud.MARGIN
const CELL := 92.0
const SMALL_CELL := 70.0 # on an upright display
const HEADING := 34.0
const CLOSE := Vector2(96, 38)
## The room of the tapped card's text (Hud.show_card): beside the cards, or above them on an upright display.
const TEXT_WIDTH := 236.0
const TEXT_HEIGHT := 240.0


func _init(hud: Hud, title: String, codes: Array, area: Rect2) -> void:
	theme = hud.look
	var shade := ColorRect.new()
	shade.color = RunSheet.SHADE
	shade.position = -area.position - area.size
	shade.size = area.size * 4
	hud.on_tap(shade, closed.emit)
	add_child(shade)
	var tall := area.size.y > area.size.x
	area = area.grow_side(SIDE_TOP if tall else SIDE_LEFT, -(TEXT_HEIGHT if tall else TEXT_WIDTH + GAP))
	var least := SMALL_CELL if tall else CELL
	var columns := clampi(int((area.size.x - GAP) / (least + GAP)), 2, maxi(codes.size(), 4))
	var width := minf((area.size.x - GAP) / columns - GAP, CELL * 1.2)
	var cell := Vector2(width, width * RunCell.SHAPES.card)
	var rows := ceili(codes.size() / float(columns))
	var foot := CLOSE.y + GAP * 2
	var wanted := Vector2(columns * (cell.x + GAP) + GAP, HEADING + GAP + rows * (cell.y + GAP) + foot)
	var panel := CutPanel.new(Hud.BLUE, 16.0)
	panel.fill = Color(0.02, 0.03, 0.065, 0.97)
	panel.size = wanted.min(area.size)
	panel.position = area.get_center() - panel.size / 2
	panel.mouse_filter = MOUSE_FILTER_STOP
	add_child(panel)
	var heading := hud.text_label(title, 18, Hud.BLUE.lightened(0.6))
	heading.add_theme_font_override("font", hud.headline)
	heading.position = Vector2(GAP * 1.5, GAP)
	panel.add_child(heading)
	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = int(Hud.TAP_SLOP)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	scroll.position = Vector2(GAP, HEADING + GAP)
	scroll.size = panel.size - scroll.position - Vector2(GAP, foot)
	panel.add_child(scroll)
	var grid := GridContainer.new()
	grid.columns = columns
	grid.add_theme_constant_override("h_separation", int(GAP))
	grid.add_theme_constant_override("v_separation", int(GAP))
	scroll.add_child(grid)
	for code: float in codes:
		var picture := hud.card_picture(int(code))
		picture.custom_minimum_size = cell
		picture.mouse_filter = MOUSE_FILTER_PASS
		hud.on_tap(picture, tapped.emit.bind(int(code)))
		grid.add_child(picture)
	var close := CutButton.new("CLOSE", Hud.BLUE)
	close.size = CLOSE
	close.position = panel.size - CLOSE - Vector2(panel.size.x / 2 - CLOSE.x / 2, GAP)
	close.pressed.connect(closed.emit)
	panel.add_child(close)
