class_name RelicSheet
extends Control
## Every relic of one side in a duel, for when there are more than its bar (relic_bar.gd) has room for.

signal tapped(item: Dictionary)

const GAP := Hud.MARGIN
const CELL := 104.0
const LARGEST := Vector2(760, 520)
const HEADING := 34.0


func _init(hud: Hud, relics: Array, area: Rect2) -> void:
	var shade := ColorRect.new()
	shade.color = RunSheet.SHADE
	shade.position = -area.position - area.size
	shade.size = area.size * 4
	hud.on_tap(shade, queue_free)
	add_child(shade)
	var room := (area.size - Vector2.ONE * GAP * 2).min(LARGEST)
	var columns := maxi(int((room.x - GAP) / (CELL + GAP)), 2)
	var width := (room.x - GAP * (columns + 1)) / columns
	var rows := ceili(relics.size() / float(columns))
	room.y = minf(room.y, HEADING + GAP * 2 + rows * (RunCell.height_of({"kind": "relic"}, width) + GAP))
	var panel := CutPanel.new(RunCell.RELIC, 16.0)
	panel.size = room
	panel.position = area.get_center() - room / 2
	panel.mouse_filter = MOUSE_FILTER_STOP
	add_child(panel)
	var heading := hud.text_label("RELICS", 18, RunCell.RELIC.lightened(0.6))
	heading.add_theme_font_override("font", hud.headline)
	heading.position = Vector2(GAP * 1.5, GAP)
	panel.add_child(heading)
	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = int(Hud.TAP_SLOP)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	scroll.position = Vector2(GAP, HEADING + GAP)
	scroll.size = room - scroll.position - Vector2(GAP, GAP)
	panel.add_child(scroll)
	var grid := GridContainer.new()
	grid.columns = columns
	grid.add_theme_constant_override("h_separation", int(GAP))
	grid.add_theme_constant_override("v_separation", int(GAP))
	scroll.add_child(grid)
	for item: Dictionary in relics:
		var cell := RunCell.new(hud, item, width, RunCell.RELIC)
		cell.tapped.connect(func() -> void:
			queue_free()
			tapped.emit(item))
		grid.add_child(cell)
