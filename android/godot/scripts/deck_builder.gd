class_name DeckBuilder
extends Control
## Building a deck from every card of the game: the deck on one side, the search on the other. A tap on a found card adds
## a copy, a tap on a card of the deck takes one out, and a finger that stays shows the card. Every change is kept at once.

signal tapped
## A search for the rules engine (android/web/src/duel-link/card-finder.js); show_found() takes the answer.
signal searched(wish: Dictionary)
signal finished
signal duel_asked
signal picture_asked(code: int)
signal refused(why: String)

const GAP := Hud.MARGIN
const HEAD := Vector2(56, 50)
const FIELD_HEIGHT := 44.0
const LINE := 26.0
const PAGER := Vector2(64, 40)
const CARD_WIDTH := 72.0
const WIDE_SCALE := 1.2
## The share the deck takes, beside the search or below it.
const DECK_SHARE_WIDE := 0.5
const DECK_SHARE_TALL := 0.31
const TOOL_WIDTH := 104.0
const TYPING_PAUSE := 0.25
const LONGEST_TITLE := 28
const HINT := "Tap a card to add it.\nTap it here to take it out.\nHold any card to read it or change its picture."
## The filters: [key in the search, heading and word when it is off].
const FILTERS := [["kind", "CARD"], ["attribute", "ATTRIBUTE"], ["race", "TYPE"], ["level", "LEVEL"], ["order", "SORT"]]
const FILTER_LETTERS := 13.0

var _hud: Hud
var _deck: Dictionary
var _wish: Dictionary
var _choices: Dictionary
var _limits: Dictionary
var _area: Rect2
var _count: Label
var _hint: Label
var _place_line: Label
var _deck_list: ScrollContainer
var _found_list: ScrollContainer
var _found := {}
# The cells of the cards found, by code.
var _found_cells := {}
var _pager: Array[CutButton] = []
var _typing := 0


## `deck` and `wish` (the search) are changed in place, so that the page can be built again for another display size.
## `choices` and `limits` come with the engine's "ready" message.
func _init(hud: Hud, deck: Dictionary, wish: Dictionary, choices: Dictionary, limits: Dictionary, area: Rect2) -> void:
	_hud = hud
	_deck = deck
	_wish = wish
	_choices = choices
	_limits = limits
	_area = area
	mouse_filter = MOUSE_FILTER_IGNORE
	var tall := area.size.y > area.size.x
	var body := area.grow_side(SIDE_TOP, -HEAD.y - GAP)
	_build_head(tall)
	if tall:
		body = body.grow_side(SIDE_BOTTOM, -FIELD_HEIGHT - GAP)
		var deck_height := body.size.y * DECK_SHARE_TALL
		_build_deck(Rect2(body.position.x, body.end.y - deck_height, body.size.x, deck_height))
		# The search is on top, where the keyboard does not cover it.
		_build_search(body.grow_side(SIDE_BOTTOM, -deck_height - GAP))
	else:
		var deck_width := body.size.x * DECK_SHARE_WIDE
		_build_deck(Rect2(body.position, Vector2(deck_width - GAP, body.size.y)))
		_build_search(body.grow_side(SIDE_LEFT, -deck_width - GAP))
	_fill_deck()


func _ready() -> void:
	searched.emit(_wish)


# --- the parts ---


func _build_head(tall: bool) -> void:
	var back := IconButton.new("back", Hud.GOLD)
	back.position = _area.position + Vector2(0, 2)
	back.size = HEAD
	back.pressed.connect(func() -> void:
		tapped.emit()
		finished.emit())
	add_child(back)
	var tools := [["CLEAR", Hud.BLUE, _clear], ["DUEL", Hud.GOLD, _ask_duel]]
	var tools_width := _area.size.x if tall else tools.size() * (TOOL_WIDTH + GAP) - GAP
	var width := (tools_width - GAP * (tools.size() - 1)) / tools.size()
	var top := _area.end.y - FIELD_HEIGHT if tall else _area.position.y + 4
	for i in tools.size():
		var place := Rect2(_area.end.x - tools_width + i * (width + GAP), top, width, FIELD_HEIGHT)
		var tool := RunScreen.make_button({"label": tools[i][0], "primary": tools[i][1] == Hud.GOLD}, tools[i][1], place, tools[i][2])
		add_child(tool)
	var left := _area.position.x + HEAD.x + GAP
	var room := _area.end.x - left - (0.0 if tall else tools_width + GAP)
	var title := _field("Name of your deck", Rect2(left, _area.position.y + 4, room, FIELD_HEIGHT))
	title.text = _deck.title
	title.max_length = LONGEST_TITLE
	title.text_changed.connect(func(text: String) -> void:
		_deck.title = text.strip_edges() if text.strip_edges() else DeckBook.NEW_TITLE
		DeckBook.put(_deck))


func _field(hint: String, place: Rect2) -> LineEdit:
	var field := LineEdit.new()
	field.placeholder_text = hint
	field.position = place.position
	field.size = place.size
	field.add_theme_font_size_override("font_size", 18)
	add_child(field)
	return field


func _label(place: Rect2, color: Color) -> Label:
	var label := _hud.text_label("", 15, color)
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.position = place.position
	label.size = place.size
	add_child(label)
	return label


func _list(place: Rect2) -> ScrollContainer:
	var list := ScrollContainer.new()
	list.scroll_deadzone = int(Hud.TAP_SLOP)
	list.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	list.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	list.position = place.position
	list.size = place.size
	add_child(list)
	return list


func _build_deck(place: Rect2) -> void:
	var pane := CutPanel.new(Color(Hud.GOLD, 0.6), 14.0)
	pane.position = place.position
	pane.size = place.size
	pane.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(pane)
	var inner := place.grow(-GAP)
	_count = _label(Rect2(inner.position, Vector2(inner.size.x, LINE)), Hud.GOLD.lightened(0.3))
	_deck_list = _list(inner.grow_side(SIDE_TOP, -LINE - 4))
	_hint = _label(inner.grow_side(SIDE_TOP, -LINE), Color(1, 1, 1, 0.55))
	_hint.text = HINT
	_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER


func _build_search(place: Rect2) -> void:
	var field := _field("Search every card", Rect2(place.position, Vector2(place.size.x, FIELD_HEIGHT)))
	field.text = _wish.get("text", "")
	field.text_changed.connect(_on_typed)
	var top := place.position.y + FIELD_HEIGHT + 6
	var width := (place.size.x - 4 * (FILTERS.size() - 1)) / FILTERS.size()
	for i in FILTERS.size():
		var button := CutButton.new("", Hud.BLUE)
		button.position = Vector2(place.position.x + i * (width + 4), top)
		button.size = Vector2(width, PAGER.y)
		button.pressed.connect(_open_filter.bind(FILTERS[i], button))
		add_child(button)
		_name_filter(FILTERS[i], button)
	top += PAGER.y + 6
	var foot := place.end.y - PAGER.y
	_found_list = _list(Rect2(place.position.x, top, place.size.x, foot - top - 6))
	for way: int in [-1, 1]:
		var button := CutButton.new("◀" if way < 0 else "▶", Hud.BLUE)
		button.size = PAGER
		button.position = Vector2(place.position.x if way < 0 else place.end.x - PAGER.x, foot)
		button.pressed.connect(_turn_page.bind(way))
		add_child(button)
		_pager.append(button)
	_place_line = _label(Rect2(place.position.x + PAGER.x, foot, place.size.x - PAGER.x * 2, PAGER.y), Color(1, 1, 1, 0.8))
	_place_line.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER


# --- the search ---


# Waits until the typing pauses.
func _on_typed(text: String) -> void:
	_wish.text = text
	_typing += 1
	var typing := _typing
	await get_tree().create_timer(TYPING_PAUSE).timeout
	if typing == _typing:
		_search_from(0)


func _search_from(first: int) -> void:
	_wish.from = first
	searched.emit(_wish)


func _turn_page(way: int) -> void:
	tapped.emit()
	var next: int = int(_found.from) + way * int(_limits.page)
	if next >= 0 and next < _found.total:
		_search_from(next)


func _name_filter(filter: Array, button: CutButton) -> void:
	var value: Variant = _wish.get(filter[0])
	var word: String = filter[1]
	for choice: Array in _choices[filter[0]]:
		if value != null and choice[0] == value:
			word = choice[1]
	button.text = word
	button.font_size = int(minf(FILTER_LETTERS, button.size.x * 1.55 / word.length()))
	button.rim = Color(Hud.GOLD if value != null else Hud.BLUE, 0.9)


func _open_filter(filter: Array, button: CutButton) -> void:
	tapped.emit()
	var any := "" if filter[0] == "order" else "Any"
	var sheet := ChoiceSheet.new(_hud, filter[1], _choices[filter[0]], _wish.get(filter[0]), any, _area)
	sheet.chosen.connect(func(value: Variant) -> void:
		tapped.emit()
		if value == null:
			_wish.erase(filter[0])
		else:
			_wish[filter[0]] = value
		_name_filter(filter, button)
		_search_from(0))
	add_child(sheet)


## The answer to a search: {total, from, cards: [{id, extra}]}.
func show_found(found: Dictionary) -> void:
	_found = found
	var first := int(found.from)
	var last: int = first + found.cards.size()
	_place_line.text = "%d–%d of %d" % [first + 1, last, int(found.total)] if found.total else "No card found"
	_pager[0].modulate.a = 1.0 if first > 0 else 0.35
	_pager[1].modulate.a = 1.0 if last < found.total else 0.35
	_found_cells.clear()
	_fill(_found_list, found.cards.map(_to_found_item), _found_cells)
	_found_list.scroll_vertical = 0
	_load_pictures()


func _to_found_item(card: Dictionary) -> Dictionary:
	return _item(int(card.id), _copies(int(card.id)), _add.bind(int(card.id), card.extra))


# --- the lists ---


# `count` is the mark on the card, 0 for none; `act` is what a tap does.
func _item(code: int, count: int, act: Callable) -> Dictionary:
	return {"kind": "card", "id": code, "small": true, "owned": count, "act": act}


func _copies(code: int) -> int:
	return _deck.main.count(code) + _deck.extra.count(code)


# Puts cards in rows; `cells`, if any, learns which cell shows which card.
func _fill(list: ScrollContainer, items: Array, cells := {}) -> void:
	for old in list.get_children():
		list.remove_child(old)
		old.queue_free()
	var room := list.size.x
	var wish := CARD_WIDTH * (1.0 if _area.size.x < Hud.NARROW else WIDE_SCALE)
	var grid := GridContainer.new()
	grid.columns = maxi(int((room + 4) / (wish + 4)), 3)
	grid.add_theme_constant_override("h_separation", 4)
	grid.add_theme_constant_override("v_separation", 4)
	var width := (room + 4) / grid.columns - 4
	for item: Dictionary in items:
		var cell := _cell(item, width)
		cells[item.id] = cell
		grid.add_child(cell)
	list.add_child(grid)


func _cell(item: Dictionary, width: float) -> RunCell:
	var cell := RunCell.new(_hud, item, width, Hud.GOLD)
	cell.tapped.connect(item.act)
	cell.held.connect(_read.bind(item.id))
	return cell


func _fill_deck() -> void:
	var items := []
	for part: Array in [_deck.main, _deck.extra]:
		var seen := {}
		for code: int in part:
			if not seen.has(code):
				seen[code] = true
				var copies := _copies(code)
				items.append(_item(code, copies if copies > 1 else 0, _take_out.bind(code)))
	var scrolled := _deck_list.scroll_vertical
	_fill(_deck_list, items)
	_deck_list.set_deferred("scroll_vertical", scrolled)
	_hint.visible = items.is_empty()
	_count.text = "MAIN  %d  (%d–%d)      EXTRA  %d / %d" % [
		_deck.main.size(), int(_limits.min), int(_limits.max), _deck.extra.size(), int(_limits.extra),
	]
	_load_pictures()


# Only what is on the page stays in memory: there are far too many cards for all of them.
func _load_pictures() -> void:
	_hud.thumbs.preload_cards(_deck.main + _deck.extra + _found.get("cards", []).map(func(card: Dictionary) -> int: return int(card.id)))


# --- changes ---


func _add(code: int, extra: bool) -> void:
	tapped.emit()
	var part: Array = _deck.extra if extra else _deck.main
	if _copies(code) >= int(_limits.copies):
		refused.emit("%d copies of a card are the most." % int(_limits.copies))
	elif part.size() >= int(_limits.extra if extra else _limits.max):
		refused.emit("Your %s is full." % ("Extra Deck" if extra else "Main Deck"))
	else:
		part.append(code)
		_on_changed(code)


func _take_out(code: int) -> void:
	tapped.emit()
	for part: Array in [_deck.main, _deck.extra]:
		part.erase(code)
	_on_changed(code)


func _on_changed(code: int) -> void:
	DeckBook.put(_deck)
	_fill_deck()
	var old: RunCell = _found_cells.get(code)
	if not old:
		return
	var item := old.item.duplicate()
	item.owned = _copies(code)
	var cell := _cell(item, old.size.x)
	var grid := old.get_parent()
	grid.add_child(cell)
	grid.move_child(cell, old.get_index())
	grid.remove_child(old)
	old.queue_free()
	_found_cells[code] = cell


func _clear() -> void:
	tapped.emit()
	var sheet := RunSheet.new(_hud, {
		"kind": "word", "name": "EMPTY THIS DECK?", "text": "All its cards are taken out. An empty deck is gone when you leave.", "verb": "CLEAR", "send": ["clear"],
	}, _area, Hud.RED)
	sheet.sent.connect(func(_send: Array) -> void:
		_deck.main.clear()
		_deck.extra.clear()
		DeckBook.put(_deck)
		_fill_deck()
		searched.emit(_wish))
	add_child(sheet)


func _ask_duel() -> void:
	tapped.emit()
	var missing: int = int(_limits.min) - _deck.main.size()
	if missing > 0:
		refused.emit("Your Main Deck needs %d more %s." % [missing, "card" if missing == 1 else "cards"])
	else:
		duel_asked.emit()


func _read(code: int) -> void:
	tapped.emit()
	var item := {"kind": "card", "id": code, "extras": [{"label": "CHANGE PICTURE", "send": ["picture"]}]}
	var sheet := RunSheet.new(_hud, item, _area, Hud.BLUE)
	sheet.sent.connect(func(_send: Array) -> void: picture_asked.emit(code))
	add_child(sheet)
