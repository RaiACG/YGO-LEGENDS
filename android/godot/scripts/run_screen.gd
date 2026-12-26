class_name RunScreen
extends Control
## A screen of the roguelike, drawn from the host's message (android/web/src/duel-link/campaign-screens.js): the run's
## numbers at the top, sections of items to scroll through and the buttons at the foot. Tapping an item opens a closer
## look (run_sheet.gd) unless it is a plain choice. The page "deck" lets the player move cards in and out of the deck.

signal asked(action: String, value: Variant)
signal tapped

const GAP := Hud.MARGIN
const HEAD := Vector2(56, 50)
const CHIP := Vector2(96, 44)
const FOOT_BUTTON := 54.0
const FOOT_WIDTH := 210.0
## Buttons may be this narrow when that puts all of them in one row, which leaves the list more room.
const FOOT_LEAST := 160.0
## A line of the note with some air: a Label leaves out a line it has not quite the height for.
const NOTE_LINE := 26.0
## About how many points a letter of the note takes.
const NOTE_LETTER := 7.8
const HEADING_HEIGHT := 28.0
const LINE_HEIGHT := 26.0
const SEARCH_HEIGHT := 42.0
const HERO_SHARE := 0.36
## About how wide an item is, by kind, in an ordinary and in a "big" section.
const WIDTHS := {"card": 88.0, "relic": 104.0, "pack": 92.0, "person": 142.0, "word": 150.0}
const BIG_WIDTHS := {"card": 150.0, "relic": 150.0, "pack": 130.0, "person": 168.0, "word": 180.0}
## Items are this much larger on a wide display.
const WIDE_SCALE := 1.35
# Relics may be this narrow when that puts all of them side by side.
const RELIC_LEAST := 80.0
## A search shows this many items; typing narrows it down.
const SEARCH_LIMIT := 60
const MORE_BUTTON := Vector2(190, 32)
## A section counts as in sight once this much of it shows.
const SECTION_PEEK := 70.0
const SHARED_GAP := 28.0 # between two sections in one row
const SCROLL_TIME := 0.35
const POP_CELLS := 20
const POP_STEP := 0.022

var _hud: Hud
var _screen: Dictionary
var _area: Rect2
var _color: Color
var _scroll: ScrollContainer
var _content: Control
var _more: CutButton
# Where each titled section starts in the list: [title, top].
var _marks: Array = []
var _search := ""
# The items around the display, on a page that lists very many.
var _near := []
var _field: LineEdit
var _animated := true


func _init(hud: Hud, screen: Dictionary, area: Rect2, scrolled := 0, animated := true) -> void:
	_hud = hud
	_screen = screen
	_area = area
	_animated = animated
	_color = Hud.RED if screen.get("danger") else Hud.BLUE
	mouse_filter = MOUSE_FILTER_IGNORE
	_build_head()
	var top := HEAD.y + GAP * 2
	# On a narrow display the run's numbers stand below the title.
	if _is_narrow():
		top += _build_chips(HEAD.y + GAP * 2, area.size.x)
	var body := Rect2(area.position + Vector2(0, top), area.size - Vector2(0, top))
	body.size.y -= _build_foot()
	if screen.get("hero"):
		body = _build_hero(body)
	if screen.get("note"):
		var height := NOTE_LINE * ceilf(screen.note.length() * NOTE_LETTER / body.size.x)
		var note := _line(self, screen.note, 15, Rect2(body.position, Vector2(body.size.x, height)), Color(1, 1, 1, 0.8))
		note.text_overrun_behavior = TextServer.OVERRUN_NO_TRIMMING
		note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		note.add_theme_constant_override("line_spacing", -2)
		body = body.grow_side(SIDE_TOP, -height - 6)
	if screen.get("search") or screen.get("find"):
		_build_search(Rect2(body.position, Vector2(body.size.x, SEARCH_HEIGHT)))
		body = body.grow_side(SIDE_TOP, -SEARCH_HEIGHT - GAP)
	_build_scroll(body)
	_fill()
	if scrolled:
		_scroll.ready.connect(func() -> void: _scroll.set_deferred("scroll_vertical", scrolled))


## How far the list is scrolled, for the same page shown again.
func scrolled() -> int:
	return _scroll.scroll_vertical


# --- the frame around the list ---


func _build_head() -> void:
	var back := IconButton.new("back", Hud.GOLD)
	back.position = _area.position + Vector2(0, 2)
	back.size = HEAD
	back.visible = _screen.has("back")
	back.pressed.connect(func() -> void: _send(_screen.back))
	add_child(back)
	var left := HEAD.x + GAP * 1.6 if back.visible else 4.0
	var chips_width := 0.0
	if not _is_narrow():
		chips_width = _screen.get("stats", []).size() * (CHIP.x + 6)
		_build_chips(4, chips_width)
	var room := _area.size.x - left - chips_width
	var letters := minf(room / (_screen.title.length() * Screens.LETTER), Screens.HEAD_LETTERS)
	var title := _line(self, _screen.title, int(letters), Rect2(_area.position + Vector2(left, 0), Vector2(room, HEAD.y + 4)))
	title.add_theme_font_override("font", _hud.headline)
	title.add_theme_color_override("font_color", _color.lightened(0.7))
	for part: Array in [[_area.size.x, Color(1, 1, 1, 0.14)], [minf(_area.size.x * 0.3, 220.0), _color]]:
		var line := ColorRect.new()
		line.color = part[1]
		line.position = _area.position + Vector2(0, HEAD.y + GAP)
		line.size = Vector2(part[0], 1.5)
		add_child(line)


func _is_narrow() -> bool:
	return _area.size.x < Hud.NARROW


# The run's numbers in a row that ends at the right; returns the height they take.
func _build_chips(top: float, width: float) -> float:
	var chips: Array = _screen.get("stats", [])
	for i in chips.size():
		var each := width / chips.size()
		_build_chip(chips[i], Rect2(_area.end.x - width + i * each, _area.position.y + top, each - 6, CHIP.y))
	return CHIP.y + GAP if chips else 0.0


# A number of the run: [label, value].
func _build_chip(chip: Array, place: Rect2) -> void:
	var pane := CutPanel.new(Color(Hud.GOLD if chip[0] == "COINS" else Hud.BLUE, 0.7), 8.0)
	pane.position = place.position
	pane.size = place.size
	add_child(pane)
	var value: String = chip[1] if chip[1] is String else str(int(chip[1]))
	for line: Array in [[chip[0], 10, 2.0, 14.0, Color(1, 1, 1, 0.6)], [value, 18, 15.0, 27.0, Color.WHITE]]:
		var label := _line(pane, line[0], line[1], Rect2(2, line[2], pane.size.x - 4, line[3]), line[4])
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER


# The buttons at the foot, as many in a row as fit; returns the height they take.
func _build_foot() -> float:
	var buttons: Array = _screen.get("buttons", [])
	if buttons.is_empty():
		return 0.0
	var columns := mini(buttons.size(), maxi(int(_area.size.x / FOOT_WIDTH), 2))
	if (_area.size.x + GAP) / buttons.size() - GAP >= FOOT_LEAST:
		columns = buttons.size()
	var rows := ceili(buttons.size() / float(columns))
	var height := rows * (FOOT_BUTTON + GAP)
	var width := minf((_area.size.x - GAP * (columns - 1)) / columns, FOOT_WIDTH * 1.5)
	for i in buttons.size():
		var column := i % columns
		var in_row := mini(columns, buttons.size() - (i - column))
		# The last row fills the width, so that the main button is easy to hit.
		var each := width if in_row == columns else minf((_area.size.x - GAP * (in_row - 1)) / in_row, FOOT_WIDTH * 1.5)
		var left := (_area.size.x - in_row * each - (in_row - 1) * GAP) / 2 + column * (each + GAP)
		var place := Rect2(_area.position.x + left, _area.end.y - height + GAP + floori(i / float(columns)) * (FOOT_BUTTON + GAP), each, FOOT_BUTTON)
		add_child(make_button(buttons[i], _color, place, _press.bind(buttons[i])))
	return height


## A button of the host: {label, primary, disabled}.
static func make_button(what: Dictionary, color: Color, place: Rect2, action: Callable) -> CutButton:
	var made := CutButton.new(what.label, Hud.GOLD if what.get("primary") else color)
	made.position = place.position
	made.size = place.size
	made.primary = what.get("primary", false)
	made.font_size = int(minf(19, place.size.x * 1.75 / what.label.length()))
	if what.get("disabled"):
		made.primary = false
		made.modulate = Color(1, 1, 1, 0.4)
		made.mouse_filter = MOUSE_FILTER_IGNORE
	else:
		made.pressed.connect(action)
	return made


func _press(what: Dictionary) -> void:
	if what.get("confirm"):
		_open_sheet({"kind": "word", "name": "ARE YOU SURE?", "text": what.confirm, "verb": what.label, "send": what.send})
	elif what.get("typed"):
		_send([what.send[0], _field.text])
	else:
		_send(what.send)


# The duelist the page is about: beside the list, or above it on a tall display. Returns the room left.
func _build_hero(body: Rect2) -> Rect2:
	var tall := _area.size.y > _area.size.x
	var place := Rect2(body.position, body.size * (Vector2(1, HERO_SHARE) if tall else Vector2(HERO_SHARE, 1)))
	var picture := RunCell.make_picture(_screen.hero, _color, _hud)
	picture.position = place.position
	picture.size = place.size
	# A wide band would cut the head off.
	if OwnLook.is_own(_screen.hero.get("picture", "")) and not tall:
		OwnLook.fill(picture, _screen.hero.picture)
	else:
		picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	add_child(picture)
	var text: String = _screen.hero.get("text", "") if _screen.hero.get("text") else ""
	var foot := _line(self, text, 15, Rect2(place.position + Vector2(8, place.size.y - 30), Vector2(place.size.x - 16, 26)))
	foot.add_theme_constant_override("outline_size", 8)
	foot.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	if tall:
		return body.grow_side(SIDE_TOP, -place.size.y - GAP)
	return body.grow_side(SIDE_LEFT, -place.size.x - GAP * 1.5)


func _build_search(place: Rect2) -> void:
	var field := LineEdit.new()
	field.placeholder_text = "Search"
	field.position = place.position
	field.size = place.size
	field.add_theme_font_size_override("font_size", 18)
	if _screen.get("find"):
		# The host searches, among more cards than the page holds.
		field.placeholder_text = _screen.get("hint", "Type a card's name")
		field.text = _screen.get("text", "")
		field.text_submitted.connect(func(text: String) -> void: asked.emit(_screen.find, text))
	else:
		field.text_changed.connect(func(text: String) -> void:
			_search = text.to_lower()
			_animated = false
			_fill())
	add_child(field)
	_field = field


func _build_scroll(place: Rect2) -> void:
	_scroll = ScrollContainer.new()
	_scroll.scroll_deadzone = int(Hud.TAP_SLOP)
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	_scroll.position = place.position
	_scroll.size = place.size
	add_child(_scroll)
	_more = CutButton.new("", Hud.GOLD)
	_more.size = MORE_BUTTON
	_more.position = Vector2(place.get_center().x - MORE_BUTTON.x / 2, place.end.y - MORE_BUTTON.y)
	_more.font_size = 15
	_more.pressed.connect(_show_more)
	add_child(_more)
	_scroll.get_v_scroll_bar().value_changed.connect(func(_value: float) -> void:
		_point_below()
		_show_near())


# The next section out of sight, or null.
func _next_mark() -> Variant:
	var end := _scroll.scroll_vertical + _scroll.size.y - SECTION_PEEK
	var hidden := _marks.filter(func(mark: Array) -> bool: return mark[1] > end)
	return hidden[0] if hidden else null


# Names what waits below the end of the screen, so that nobody misses it.
func _point_below() -> void:
	var next: Variant = _next_mark()
	_more.visible = _content.custom_minimum_size.y > _scroll.scroll_vertical + _scroll.size.y + SECTION_PEEK
	_more.text = "▼  " + (str(next[0]).get_slice("  ·  ", 0).to_upper() if next else "MORE")
	_more.queue_redraw()


func _show_more() -> void:
	var next: Variant = _next_mark()
	var target: float = next[1] if next else _scroll.scroll_vertical + _scroll.size.y * 0.8
	create_tween().tween_property(_scroll, "scroll_vertical", int(target), SCROLL_TIME) \
			.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)


# --- the list ---


func _fill() -> void:
	if _content:
		_content.queue_free()
	_content = Control.new()
	_content.mouse_filter = MOUSE_FILTER_PASS
	_scroll.add_child(_content)
	var sections: Array = _deck_sections() if _screen.page == "deck" else _screen.sections
	var top := 0.0
	var row_top := 0.0
	var shown := 0
	_marks.clear()
	for i in sections.size():
		var section: Dictionary = sections[i]
		var place := Rect2(0, top, _scroll.size.x, 0)
		var second: bool = _shares_row(sections, i)
		if second or _shares_row(sections, i + 1):
			place.size.x = (_scroll.size.x - SHARED_GAP) / 2
		if second:
			place.position = Vector2(place.size.x + SHARED_GAP, row_top)
		row_top = place.position.y
		top = maxf(top, _add_section(section, place, shown))
		shown += section.get("items", []).size()
	_content.custom_minimum_size = Vector2(_scroll.size.x, top)
	_point_below()
	_near.clear()
	_show_near()


# Hundreds of relics would fill the memory with their pictures: on a page with `all` only those around the display have one.
func _show_near() -> void:
	if not _screen.get("all"):
		return
	var top := _scroll.scroll_vertical - _scroll.size.y
	var end := _scroll.scroll_vertical + _scroll.size.y * 2
	var near := _content.get_children().filter(func(cell: Node) -> bool:
		return cell is RunCell and cell.position.y < end and cell.position.y + cell.size.y > top)
	if near == _near:
		return
	_near = near
	_hud.art.preload_cards(near.map(func(cell: RunCell) -> int: return int(cell.item.get("art", 0))))
	for cell: Node in _content.get_children():
		if cell is RunCell:
			cell.show_picture(cell in near)


# On a wide display a section marked `beside` stands next to the one before it.
func _shares_row(sections: Array, index: int) -> bool:
	return index > 0 and index < sections.size() and not _is_narrow() and sections[index].get("beside", false)


# Lists a section in `place`, whose height is open; returns where the next section starts.
func _add_section(section: Dictionary, place: Rect2, before: int) -> float:
	var left := place.position.x
	var top := place.position.y
	if section.get("title"):
		_marks.append([section.title, top])
		var heading := _line(_content, section.title, 17, Rect2(left + 2, top, place.size.x - 4, HEADING_HEIGHT), _color.lightened(0.6))
		heading.add_theme_font_override("font", _hud.headline)
		top += HEADING_HEIGHT + 4
	for line: Array in section.get("lines", []):
		_line(_content, line[0], 15, Rect2(left + 4, top, place.size.x * 0.75, LINE_HEIGHT), Color(1, 1, 1, 0.8))
		var value := _line(_content, line[1], 15, Rect2(left + 4, top, minf(place.size.x, 420.0) - 8, LINE_HEIGHT), Hud.GOLD)
		value.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		top += LINE_HEIGHT
	for task: Dictionary in section.get("tasks", []):
		var row := TaskRow.new(_hud, task, place.size.x, _color)
		row.position = Vector2(left, top)
		_content.add_child(row)
		top += row.size.y + 6
	return _add_cells(section, Rect2(left, top, place.size.x, 0), before) + GAP


# Puts the section's items in rows, in the middle when they do not fill one; returns where the next section starts.
func _add_cells(section: Dictionary, place: Rect2, before: int) -> float:
	var top := place.position.y
	var wide := place.size.x
	var items: Array = section.get("items", [])
	if _search:
		items = items.filter(func(item: Dictionary) -> bool: return _search in str(item.get("name", "")).to_lower())
	if _screen.get("search") and not _screen.get("all"):
		items = items.slice(0, SEARCH_LIMIT)
	if items.is_empty():
		return top
	var wish: float = (BIG_WIDTHS if section.get("big") else WIDTHS)[items[0].kind] * (1.0 if _is_narrow() else WIDE_SCALE)
	var columns := maxi(int((wide + GAP) / (wish + GAP)), 2)
	if items[0].kind == "relic" and (wide + GAP) / items.size() - GAP >= RELIC_LEAST:
		columns = maxi(columns, items.size())
	var fitting := (wide + GAP) / columns - GAP
	# A few large cells grow into the free width, but never taller than the list.
	if section.get("big") and items.size() < columns:
		columns = items.size()
		fitting = minf((wide + GAP) / columns - GAP, wish * 1.5)
	var tallest := func(width: float) -> float:
		return items.map(func(item: Dictionary) -> float: return RunCell.height_of(item, width)).max()
	while section.get("big") and items.size() <= columns and tallest.call(fitting) > _scroll.size.y and fitting > wish * 0.7:
		fitting -= 4
	var row_height: float = tallest.call(fitting) + GAP
	for i in items.size():
		var row := floori(i / float(columns))
		var in_row := mini(columns, items.size() - row * columns) if section.get("big") else columns
		var left := (wide - in_row * (fitting + GAP) + GAP) / 2
		var cell := RunCell.new(_hud, items[i], fitting, _color)
		cell.position = Vector2(place.position.x + left + (i % columns) * (fitting + GAP), top + row * row_height)
		cell.tapped.connect(_on_cell.bind(items[i]))
		cell.held.connect(_open_sheet.bind(items[i]))
		_content.add_child(cell)
		if _animated:
			_pop_in(cell, before + i)
	return top + ceili(items.size() / float(columns)) * row_height


func _pop_in(cell: Control, order: int) -> void:
	if order >= POP_CELLS:
		return
	var light := cell.modulate
	cell.pivot_offset = cell.size / 2
	cell.scale = Vector2.ONE * 0.75
	cell.modulate = Color(light, 0)
	var tween := cell.create_tween().set_parallel()
	tween.tween_property(cell, "scale", Vector2.ONE, 0.3).set_delay(order * POP_STEP) \
			.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_property(cell, "modulate", light, 0.2).set_delay(order * POP_STEP)


# The deck and the rest of the collection, copies of a card side by side; a tap moves a card over.
func _deck_sections() -> Array:
	var selected: Array = _screen.selected
	var main := []
	var extra := []
	var rest := []
	for card: Dictionary in _screen.pool:
		var item := {"kind": "card", "id": card.id, "send": ["toggle", card.at], "fresh": card.fresh}
		if card.at not in selected:
			rest.append(item)
		elif card.extra:
			extra.append(item)
		else:
			main.append(item)
	for list: Array in [main, extra, rest]:
		list.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.id < b.id)
	return [
		{"title": "MAIN DECK  ·  %d  (%d to %d)" % [main.size(), _screen.min, _screen.max], "items": main},
		{"title": "EXTRA DECK  ·  %d" % extra.size() if extra else "", "items": extra},
		{"title": "COLLECTION  ·  %d  ·  tap to add, hold to read" % rest.size(), "items": rest},
	]


func _on_cell(item: Dictionary) -> void:
	tapped.emit()
	if item.get("send") and not item.has("verb") and not item.get("locked"):
		asked.emit(item.send[0], item.send[1] if item.send.size() > 1 else null)
	elif item.kind != "word":
		_open_sheet(item)


func _send(send: Array) -> void:
	tapped.emit()
	asked.emit(send[0], send[1] if send.size() > 1 else null)


func _open_sheet(item: Dictionary) -> void:
	var sheet := RunSheet.new(_hud, item, _area, _color)
	sheet.sent.connect(_send)
	add_child(sheet)


func _line(on: Node, text: String, letters: int, place: Rect2, color := Color.WHITE) -> Label:
	var label := _hud.text_label(text, letters, color)
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	label.position = place.position
	label.size = place.size
	on.add_child(label)
	return label
