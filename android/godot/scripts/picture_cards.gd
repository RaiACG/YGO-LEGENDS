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
var _list: CardWall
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
	var top := FIELD_HEIGHT + LINE + GAP
	_list = CardWall.new(hud, area.grow_side(SIDE_TOP, -top), CARD_WIDTH)
	_list.chosen.connect(chosen.emit)
	_list.moved.connect(func(_first: int) -> void: hud.thumbs.preload_cards(_list.seen()))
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
		var codes: Array[int] = []
		codes.assign(CardPictures.codes())
		_line.text = CHANGED if codes else EMPTY
		_list.show_cards(codes)


## The answer to a search: {cards}, the codes of the cards found.
func show_found(found: Dictionary) -> void:
	if not _wish.get("text", "").strip_edges():
		return
	var codes: Array[int] = []
	codes.assign(found.cards)
	_line.text = "%d found" % codes.size()
	_list.show_cards(codes)
