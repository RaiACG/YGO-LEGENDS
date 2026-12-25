class_name PictureCards
extends Control
## The page that chooses a card to give an own artwork: a search among all cards and, before one is typed, the cards that
## have one already.

signal chosen(code: int)
## A search for the rules engine (android/web/src/duel-link/card-finder.js); show_found() takes the answer.
signal searched(wish: Dictionary)

const GAP := Hud.MARGIN
const FIELD_HEIGHT := 44.0
const LINE := 28.0
const CARD_WIDTH := 92.0
const TYPING_PAUSE := 0.25
const EMPTY := "Search a card to change its picture."
const CHANGED := "Cards with your own pictures"

var _hud: Hud
var _wish: Dictionary
var _list := ScrollContainer.new()
var _line: Label
var _typing := 0


## `wish` (the search) is changed in place, so that the page can be built again for another display size.
func _init(hud: Hud, wish: Dictionary, area: Rect2) -> void:
	_hud = hud
	_wish = wish
	mouse_filter = MOUSE_FILTER_IGNORE
	var field := LineEdit.new()
	field.placeholder_text = "Search every card"
	field.position = area.position
	field.size = Vector2(area.size.x, FIELD_HEIGHT)
	field.add_theme_font_size_override("font_size", 18)
	field.text = wish.get("text", "")
	field.text_changed.connect(_on_typed)
	add_child(field)
	_line = hud.text_label("", 15, Color(1, 1, 1, 0.8))
	_line.position = area.position + Vector2(0, FIELD_HEIGHT + 4)
	_line.size = Vector2(area.size.x, LINE)
	add_child(_line)
	_list.scroll_deadzone = int(Hud.TAP_SLOP)
	_list.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_list.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	var top := FIELD_HEIGHT + LINE + GAP
	_list.position = area.position + Vector2(0, top)
	_list.size = area.size - Vector2(0, top)
	add_child(_list)


func _ready() -> void:
	_search()


# Waits until the typing pauses.
func _on_typed(text: String) -> void:
	_wish.text = text
	_typing += 1
	var typing := _typing
	await get_tree().create_timer(TYPING_PAUSE).timeout
	if typing == _typing:
		_search()


func _search() -> void:
	if _wish.get("text", "").strip_edges():
		searched.emit(_wish)
	else:
		var codes := CardPictures.codes()
		_line.text = CHANGED if codes else EMPTY
		_fill(codes)


## The answer to a search: {total, cards: [{id}]}.
func show_found(found: Dictionary) -> void:
	if not _wish.get("text", "").strip_edges():
		return
	var codes: Array = found.cards.map(func(card: Dictionary) -> int: return int(card.id))
	_line.text = "%d found" % int(found.total)
	if found.total > codes.size():
		_line.text = "The first %d of %d. Type more of its name to find others." % [codes.size(), int(found.total)]
	_fill(codes)


func _fill(codes: Array) -> void:
	for old in _list.get_children():
		_list.remove_child(old)
		old.queue_free()
	var grid := GridContainer.new()
	grid.columns = maxi(int((_list.size.x + 4) / (CARD_WIDTH + 4)), 3)
	grid.add_theme_constant_override("h_separation", 4)
	grid.add_theme_constant_override("v_separation", 4)
	var width := (_list.size.x + 4) / grid.columns - 4
	for code: int in codes:
		var cell := RunCell.new(_hud, {"kind": "card", "id": code, "small": true}, width, Hud.GOLD)
		cell.tapped.connect(chosen.emit.bind(code))
		grid.add_child(cell)
	_list.add_child(grid)
	_list.scroll_vertical = 0
	_hud.thumbs.preload_cards(codes)
