class_name DeckPicker
extends Control
## Choosing a deck: the duelists on one side, the chosen one's decks with their strongest cards on the other.

signal chosen(id: String)
## The player wants to change the deck, or a copy of it.
signal edit_asked(id: String)

const GAP := Hud.MARGIN
const GOLD := Hud.GOLD
const CELL := 118.0
const NAME_HEIGHT := 46.0
const CARDS_SHOWN := 6
const CONFIRM_HEIGHT := 62.0
const EDIT_SHARE := 0.36
const CHIP_HEIGHT := 40.0
const NUMERALS := ["I", "II", "III", "IV", "V", "VI"]
const POP_CELLS := 24
const POP_STEP := 0.022

var _hud: Hud
var _confirm := ""
var _accent := GOLD
## The decks by duelist, in the order they came.
var _duelists := {}
var _cells := {}
var _panel_place := Rect2()
var _panel: CutPanel
var _deck := {}
var _editable := false


func _init(hud: Hud, decks: Array, selected: String, confirm: String, accent: Color, area: Rect2) -> void:
	_hud = hud
	_confirm = confirm
	_accent = accent
	mouse_filter = MOUSE_FILTER_IGNORE
	for deck: Dictionary in decks:
		_duelists.get_or_add(deck.title, []).append(deck)
		if deck.id == selected:
			_deck = deck
	if _deck.is_empty():
		_deck = decks[0]
	var tall := area.size.y > area.size.x
	var list := Rect2(area.position, area.size * (Vector2(1, 0.44) if tall else Vector2(0.5, 1)))
	if tall:
		_panel_place = Rect2(area.position.x, list.end.y + GAP, area.size.x, area.size.y - list.size.y - GAP)
	else:
		_panel_place = Rect2(list.end.x + GAP, area.position.y, area.size.x - list.size.x - GAP, area.size.y)
	_add_list(list)
	_show_deck(_deck)


## Offers to change the shown deck.
func allow_editing() -> void:
	_editable = true
	_show_deck(_deck)


func _add_list(place: Rect2) -> void:
	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = int(Hud.TAP_SLOP)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	scroll.position = place.position
	scroll.size = place.size
	var grid := GridContainer.new()
	grid.columns = maxi(int(place.size.x / CELL), 3)
	grid.add_theme_constant_override("h_separation", int(GAP))
	grid.add_theme_constant_override("v_separation", int(GAP))
	var width := (place.size.x - GAP * (grid.columns - 1)) / grid.columns
	for duelist: String in _duelists:
		var cell := _cell(_duelists[duelist][0], width)
		_cells[duelist] = cell
		grid.add_child(cell)
	scroll.add_child(grid)
	add_child(scroll)
	for i in mini(grid.get_child_count(), POP_CELLS):
		_pop_in(grid.get_child(i), i * POP_STEP)


## Lets a control grow into view after `delay`.
static func _pop_in(cell: Control, delay: float) -> void:
	cell.pivot_offset = cell.custom_minimum_size / 2
	cell.scale = Vector2.ONE * 0.75
	cell.modulate.a = 0
	cell.ready.connect(func() -> void:
		var tween := cell.create_tween().set_parallel()
		tween.tween_property(cell, "scale", Vector2.ONE, 0.3).set_delay(delay) \
				.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tween.tween_property(cell, "modulate:a", 1.0, 0.2).set_delay(delay))


func _cell(deck: Dictionary, width: float) -> Portrait:
	var cell := Portrait.new(_hud, int(deck.ace))
	cell.custom_minimum_size = Vector2(width, width * 1.12)
	cell.mouse_filter = MOUSE_FILTER_PASS
	var label := _hud.text_label(deck.title, 14)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.add_theme_constant_override("line_spacing", -4)
	label.size = Vector2(width - 12, NAME_HEIGHT)
	label.position = Vector2(6, width * 1.12 - NAME_HEIGHT - 7)
	cell.add_child(label)
	_hud.on_tap(cell, func() -> void: _show_deck(deck))
	return cell


func _show_deck(deck: Dictionary) -> void:
	_cells[_deck.title].choose(false)
	_deck = deck
	_cells[deck.title].choose(true)
	if _panel:
		_panel.queue_free()
	_panel = CutPanel.new(Color(_accent, 0.95), 18.0)
	_panel.position = _panel_place.position
	_panel.size = _panel_place.size
	add_child(_panel)
	var inner := _panel.size - Vector2(24, 24)
	var wide := inner.x > inner.y * 1.25
	var card_height := minf((inner.x - GAP * (CARDS_SHOWN - 1) * 0.6) / CARDS_SHOWN * Places.CARD.y, inner.y * 0.26)
	var several: bool = _duelists[deck.title].size() > 1
	var below := card_height + CONFIRM_HEIGHT + GAP * 2 + (CHIP_HEIGHT + GAP if several else 0.0)
	var art := Portrait.new(_hud, int(deck.ace), 0.55, 14.0, true)
	art.position = Vector2(12, 12)
	art.size = Vector2(inner.x, inner.y - below)
	_panel.add_child(art)
	var title := _hud.text_label(deck.title, 24 if not wide else 20)
	title.add_theme_font_override("font", _hud.headline)
	var line := "%s  ·  %d cards" % [deck.subtitle, int(deck.size)]
	var subtitle := _hud.text_label(line, 14, _accent.lightened(0.45))
	for row: Array in [[title, 58.0], [subtitle, 28.0]]:
		row[0].position = Vector2(14, art.size.y - row[1])
		row[0].size = Vector2(art.size.x - 28, 34)
		row[0].clip_text = true
		art.add_child(row[0])
	var top := art.position.y + art.size.y + GAP
	if several:
		_add_chips(top, inner.x)
		top += CHIP_HEIGHT + GAP
	_add_cards(deck.cards, Vector2(12, top), Vector2(inner.x, card_height))
	var missing := int(deck.get("missing", 0))
	var confirm := CutButton.new("FINISH THIS DECK" if missing and _editable else "NOT FINISHED" if missing else _confirm, GOLD)
	confirm.primary = not missing
	confirm.face = _hud.headline
	confirm.font_size = 24
	confirm.size = Vector2(inner.x, CONFIRM_HEIGHT)
	confirm.position = Vector2(12, _panel.size.y - 12 - CONFIRM_HEIGHT)
	if not missing:
		confirm.pressed.connect(func() -> void: chosen.emit(_deck.id))
	elif _editable:
		confirm.pressed.connect(func() -> void: edit_asked.emit(_deck.id))
	_panel.add_child(confirm)
	if _editable and not missing:
		var edit := CutButton.new("EDIT" if deck.get("custom") else "COPY & EDIT", Hud.BLUE)
		edit.size = Vector2(inner.x * EDIT_SHARE - GAP, CONFIRM_HEIGHT)
		edit.position = confirm.position
		edit.pressed.connect(func() -> void: edit_asked.emit(_deck.id))
		_panel.add_child(edit)
		confirm.size.x -= edit.size.x + GAP
		confirm.position.x += edit.size.x + GAP
		confirm.font_size = 20


# The duelist's decks, from the first to the strongest.
func _add_chips(top: float, room: float) -> void:
	var decks: Array = _duelists[_deck.title]
	var width := (room - GAP * (decks.size() - 1)) / decks.size()
	for i in decks.size():
		var current: bool = decks[i].id == _deck.id
		var chip := CutButton.new(NUMERALS[i] if i < NUMERALS.size() else str(i + 1), GOLD if current else Hud.BLUE)
		chip.face = _hud.headline
		if current:
			chip.fill_end = GOLD.darkened(0.6)
		chip.size = Vector2(width, CHIP_HEIGHT)
		chip.position = Vector2(12 + i * (width + GAP), top)
		chip.pressed.connect(_show_deck.bind(decks[i]))
		_panel.add_child(chip)


func _add_cards(codes: Array, at: Vector2, room: Vector2) -> void:
	var width := room.y / Places.CARD.y
	var count := mini(codes.size(), CARDS_SHOWN)
	var step := minf(width + GAP, (room.x - width) / maxf(count - 1, 1))
	var left := at.x + (room.x - width - step * (count - 1)) / 2
	for i in count:
		var picture := _hud.card_picture(int(codes[i]))
		picture.custom_minimum_size = Vector2(width, room.y)
		picture.size = picture.custom_minimum_size
		picture.position = Vector2(left + i * step, at.y)
		_pop_in(picture, i * 0.05)
		_panel.add_child(picture)
