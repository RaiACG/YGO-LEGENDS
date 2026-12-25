class_name CardWall
extends ScrollContainer
## A list of any number of cards that scrolls without pages. Only the rows in sight, and a few around them, exist: the
## game has more cards than a phone could show at once. The bar at the side is wide enough to drag through all of them.

signal chosen(code: int)
signal held(code: int)
## Other rows came into sight; `first` is the place of the first card in sight.
signal moved(first: int)

const GAP := 4.0
const RAIL := 14.0
const GRIP := 30.0 # half the least height of the bar's handle
const SPARE_ROWS := 2

var _hud: Hud
var _codes: Array[int] = []
## code -> the number on the card, 0 for none.
var _count_of: Callable
var _content := Control.new()
var _columns := 0
var _cell_width := 0.0
var _row_height := 0.0
# The cells that exist, by the card's place in the list.
var _cells := {}


func _init(hud: Hud, place: Rect2, card_width: float, count_of := func(_code: int) -> int: return 0) -> void:
	_hud = hud
	_count_of = count_of
	position = place.position
	size = place.size
	scroll_deadzone = int(Hud.TAP_SLOP)
	horizontal_scroll_mode = SCROLL_MODE_DISABLED
	vertical_scroll_mode = SCROLL_MODE_SHOW_ALWAYS
	var room := place.size.x - RAIL
	_columns = maxi(int(room / (card_width + GAP)), 3)
	_cell_width = room / _columns - GAP
	_row_height = RunCell.height_of({"kind": "card"}, _cell_width) + GAP
	_content.mouse_filter = MOUSE_FILTER_PASS
	add_child(_content)
	_dress_bar()
	get_v_scroll_bar().value_changed.connect(func(_value: float) -> void: _refill())


func _dress_bar() -> void:
	var bar := get_v_scroll_bar()
	bar.custom_minimum_size.x = RAIL
	for part: String in ["scroll", "grabber", "grabber_highlight", "grabber_pressed"]:
		var look := StyleBoxFlat.new()
		look.bg_color = Color(1, 1, 1, 0.07) if part == "scroll" else Color(Hud.BLUE, 1.0 if part == "grabber_pressed" else 0.7)
		look.set_corner_radius_all(3)
		look.content_margin_top = GRIP
		look.content_margin_bottom = GRIP
		# The rail looks slimmer than the room a finger has.
		look.border_color = Color.TRANSPARENT
		look.border_width_left = int(RAIL / 2)
		bar.add_theme_stylebox_override(part, look)


## Shows these cards, with the one at `first` in the top row.
func show_cards(codes: Array[int], first := 0) -> void:
	_codes = codes
	_drop_cells(func(_at: int) -> bool: return true)
	_content.custom_minimum_size = Vector2(0, ceili(codes.size() / float(_columns)) * _row_height)
	var top := floori(first / float(_columns)) * _row_height
	# The list learns its new length at the end of the frame.
	await get_tree().process_frame
	scroll_vertical = int(top)
	_refill()


## Makes a card's cell again after its number changed.
func refresh(code: int) -> void:
	_drop_cells(func(at: int) -> bool: return _codes[at] == code)
	_refill()


## The cards whose cells exist.
func seen() -> Array[int]:
	var codes: Array[int] = []
	for at: int in _cells:
		codes.append(_codes[at])
	return codes


func _drop_cells(is_old: Callable) -> void:
	for at: int in _cells.keys():
		if is_old.call(at):
			_cells[at].queue_free()
			_cells.erase(at)


func _refill() -> void:
	var top := floori(scroll_vertical / _row_height)
	var from := maxi(top - SPARE_ROWS, 0) * _columns
	var to := mini((top + ceili(size.y / _row_height) + SPARE_ROWS + 1) * _columns, _codes.size())
	_drop_cells(func(at: int) -> bool: return at < from or at >= to)
	var fresh := false
	for at in range(from, to):
		if not _cells.has(at):
			_cells[at] = _add_cell(at)
			fresh = true
	if fresh or _codes.is_empty():
		moved.emit(mini(top * _columns, _codes.size()))


func _add_cell(at: int) -> RunCell:
	var code := _codes[at]
	var item := {"kind": "card", "id": code, "small": true, "owned": _count_of.call(code)}
	var cell := RunCell.new(_hud, item, _cell_width, Hud.GOLD)
	cell.position = Vector2(at % _columns * (_cell_width + GAP), floori(at / float(_columns)) * _row_height)
	cell.tapped.connect(chosen.emit.bind(code))
	cell.held.connect(held.emit.bind(code))
	_content.add_child(cell)
	return cell
