class_name ChoiceSheet
extends Control
## A panel of words to choose one from, over the page it belongs to.

## The value of the word chosen, or null for the first one, "any".
signal chosen(value: Variant)

const GAP := Hud.MARGIN
const WORD_WIDTH := 138.0
const LARGEST := Vector2(760, 520)
const HEADING := 34.0


## `choices`: [value, label] each. `any`: the word that chooses none of them, or "" when one must be chosen.
func _init(hud: Hud, title: String, choices: Array, current: Variant, any: String, area: Rect2) -> void:
	var shade := ColorRect.new()
	shade.color = RunSheet.SHADE
	shade.position = -area.position - area.size
	shade.size = area.size * 4
	hud.on_tap(shade, queue_free)
	add_child(shade)
	var words := choices.duplicate()
	if any:
		words.push_front([null, any])
	var room := (area.size - Vector2.ONE * GAP * 2).min(LARGEST)
	var columns := maxi(int((room.x - GAP) / WORD_WIDTH), 2)
	var width := (room.x - GAP * (columns + 1)) / columns
	var rows := ceili(words.size() / float(columns))
	room.y = minf(room.y, HEADING + GAP * 2 + rows * (RunCell.WORD_HEIGHT + GAP))
	var panel := CutPanel.new(Hud.BLUE, 16.0)
	panel.size = room
	panel.position = area.get_center() - room / 2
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
	scroll.size = room - scroll.position - Vector2(GAP, GAP)
	panel.add_child(scroll)
	var grid := GridContainer.new()
	grid.columns = columns
	grid.add_theme_constant_override("h_separation", int(GAP))
	grid.add_theme_constant_override("v_separation", int(GAP))
	scroll.add_child(grid)
	for word: Array in words:
		var cell := RunCell.new(hud, {"kind": "word", "name": word[1], "chosen": word[0] == current}, width, Hud.BLUE)
		cell.tapped.connect(func() -> void:
			queue_free()
			chosen.emit(word[0]))
		grid.add_child(cell)
