class_name RunSheet
extends Control
## A closer look at an item of a roguelike screen: its picture in full size, what it does and what can be done with it.

signal sent(send: Array)

const GAP := Hud.MARGIN
const LARGEST := Vector2(760, 480)
const BUTTON := 50.0
const SHADE := Color(0.004, 0.008, 0.02, 0.78)
const SETTLE := 0.2

var _hud: Hud
var _item: Dictionary
var _panel: CutPanel
var _text := RichTextLabel.new()


func _init(hud: Hud, item: Dictionary, area: Rect2, color: Color) -> void:
	_hud = hud
	_item = item
	var shade := ColorRect.new()
	shade.color = SHADE
	shade.size = area.end * 2
	shade.position = -area.size / 2
	shade.mouse_filter = MOUSE_FILTER_STOP
	hud.on_tap(shade, queue_free)
	add_child(shade)
	var tall := area.size.y > area.size.x
	var picture_size := _picture_size(area, tall)
	var buttons := _buttons()
	_panel = CutPanel.new(RunCell.RELIC if item.kind == "relic" else color, 16.0)
	_panel.size = _panel_size(area, tall, picture_size, buttons.size())
	_panel.position = area.get_center() - _panel.size / 2
	_panel.mouse_filter = MOUSE_FILTER_STOP
	add_child(_panel)
	if picture_size != Vector2.ZERO:
		_add_picture(picture_size, tall, color)
	var room := Rect2(Vector2(GAP * 1.6, GAP), _panel.size - Vector2(GAP * 3.2, GAP * 2))
	if tall:
		room = room.grow_side(SIDE_TOP, -picture_size.y - GAP if picture_size.y else 0.0)
	else:
		room = room.grow_side(SIDE_LEFT, -picture_size.x - GAP if picture_size.x else 0.0)
	var buttons_height := _add_buttons(buttons, room, color)
	_text.bbcode_enabled = true
	_text.position = room.position
	_text.size = room.size - Vector2(0, buttons_height)
	_text.add_theme_font_size_override("normal_font_size", 15)
	_panel.add_child(_text)
	_write()


func _ready() -> void:
	_panel.pivot_offset = _panel.size / 2
	_panel.scale = Vector2.ONE * 0.9
	modulate.a = 0
	var tween := create_tween().set_parallel()
	tween.tween_property(_panel, "scale", Vector2.ONE, SETTLE).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_property(self, "modulate:a", 1.0, SETTLE * 0.7)
	if _item.kind == "card":
		_hud.learned.connect(func(_code: int) -> void: _write())
		_hud.card_text(int(_item.id))


func _picture_size(area: Rect2, tall: bool) -> Vector2:
	if _item.kind == "word":
		return Vector2.ZERO
	var shape: float = RunCell.SHAPES[_item.kind]
	var height := minf(area.size.y * (0.34 if tall else 0.86), LARGEST.y - GAP * 3)
	var width := minf(height / shape, area.size.x * (0.8 if tall else 0.4))
	return Vector2(width, width * shape)


func _panel_size(area: Rect2, tall: bool, picture: Vector2, buttons: int) -> Vector2:
	if picture == Vector2.ZERO:
		return Vector2(minf(area.size.x - GAP, 420), 210)
	if tall:
		return Vector2(area.size.x - GAP, minf(area.size.y - GAP, picture.y + 210 + ceili(buttons / 2.0) * (BUTTON + GAP)))
	return Vector2(minf(area.size.x, LARGEST.x), minf(area.size.y, picture.y + GAP * 3))


func _add_picture(picture_size: Vector2, tall: bool, color: Color) -> void:
	var picture := _hud.card_picture(int(_item.id)) if _item.kind == "card" else RunCell.make_picture(_item, color, _hud)
	picture.size = picture_size
	picture.position = Vector2((_panel.size.x - picture_size.x) / 2 if tall else GAP * 1.5, GAP * 1.5)
	_panel.add_child(picture)


# The item's own action first, then its extras, last the way back.
func _buttons() -> Array:
	var buttons := []
	if _item.has("verb"):
		var label: String = _item.verb
		if _item.has("price"):
			label += "  ·  " + _item.price
		buttons.append({
			"label": label, "send": _item.send, "primary": true, "disabled": _item.get("dear", false) or _item.get("sold", false),
		})
	if not _item.get("sold"):
		buttons.append_array(_item.get("extras", []).filter(func(what: Dictionary) -> bool:
			return not what.has("rarity") or Finish.can_become(int(_item.id), what.rarity)))
	buttons.append({"label": "BACK"})
	return buttons


# In rows of two, a main button over the full width; returns the height they take.
func _add_buttons(buttons: Array, room: Rect2, color: Color) -> float:
	var rows := [[]]
	for what: Dictionary in buttons:
		if what.get("primary"):
			rows[0].append(what)
			rows.append([])
		else:
			if rows[-1].size() == 2:
				rows.append([])
			rows[-1].append(what)
	var height := rows.size() * (BUTTON + GAP)
	for row in rows.size():
		var width: float = (room.size.x - GAP * (rows[row].size() - 1)) / rows[row].size()
		for i in rows[row].size():
			var what: Dictionary = rows[row][i]
			var place := Rect2(room.position.x + i * (width + GAP), room.end.y - height + GAP + row * (BUTTON + GAP), width, BUTTON)
			_panel.add_child(RunScreen.make_button(what, color, place, _press.bind(what)))
	return height


func _press(what: Dictionary) -> void:
	queue_free()
	if what.has("send"):
		sent.emit(what.send)


func _write() -> void:
	var parts := PackedStringArray()
	if _item.kind == "card":
		var info := _hud.card_text(int(_item.id))
		if info:
			parts.append(Hud.card_words(info))
	else:
		parts.append("[font_size=23]%s[/font_size]" % _item.name)
		if _item.get("tags"):
			parts.append("[color=#ffd37a]Reward: %s[/color]" % ", ".join(_item.tags))
		if _item.get("text"):
			parts.append(_item.text)
		if _item.has("unlock"):
			var task: Dictionary = _item.unlock
			parts.append("[color=#ffd37a]How to unlock  ·  %d / %d[/color]\n%s" % [task.value, task.target, task.text])
		for curse: Dictionary in _item.get("curses", []):
			parts.append("[color=#ff8088]%s[/color]\n%s" % [curse.name, curse.text])
	_text.text = "\n\n".join(parts)
