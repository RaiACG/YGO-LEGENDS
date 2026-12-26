class_name TaskRow
extends Control
## One task of a roguelike page (campaign-screens.js `tasks`): what to do, what it gives, and how far the player is.

const PAD := Vector2(14, 7)
const LETTER := 7.6 # about how wide a letter of the text is, in points
const LINE := 21.0
const REWARD_HEIGHT := 18.0
const COUNT_WIDTH := 62.0
const BAR := 3.0
const DONE := Color(1.0, 0.8, 0.35)


func _init(hud: Hud, task: Dictionary, width: float, color: Color) -> void:
	var done: bool = task.value >= task.target
	var room := width - PAD.x * 2 - COUNT_WIDTH
	var lines := ceilf(task.text.length() * LETTER / room)
	size = Vector2(width, PAD.y * 2 + lines * LINE + REWARD_HEIGHT)
	mouse_filter = MOUSE_FILTER_PASS
	var pane := CutPanel.new(Color(DONE if done else color, 0.85), 10.0)
	pane.size = size
	pane.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(pane)
	var text := _line(hud, task.text, 15, Rect2(PAD, Vector2(room, lines * LINE)), Color(1, 1, 1, 0.95 if done else 0.8))
	text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text.add_theme_constant_override("line_spacing", -3)
	_line(hud, task.reward, 12, Rect2(PAD.x, size.y - PAD.y - REWARD_HEIGHT, room, REWARD_HEIGHT), Color(DONE, 0.9))
	var count := _line(hud, "DONE" if done else "%d / %d" % [task.value, task.target], 16,
			Rect2(width - PAD.x - COUNT_WIDTH, 0, COUNT_WIDTH, size.y), DONE if done else Color.WHITE)
	count.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	if not done and task.value:
		var bar := ColorRect.new()
		bar.color = DONE
		bar.mouse_filter = MOUSE_FILTER_IGNORE
		bar.position = Vector2(PAD.x, size.y - BAR - 1)
		bar.size = Vector2((width - PAD.x * 2) * task.value / task.target, BAR)
		add_child(bar)


func _line(hud: Hud, what: String, letters: int, place: Rect2, color: Color) -> Label:
	var label := hud.text_label(what, letters, color)
	label.position = place.position
	label.size = place.size
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(label)
	return label
