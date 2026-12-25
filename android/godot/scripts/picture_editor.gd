class_name PictureEditor
extends Control
## The page of one card's own artwork: the card with the picture on it, which a finger moves, and what to do with it.

## "photos" or "clipboard": where a new picture comes from.
signal pick_asked(from: String)
signal tapped
## The card looks different now.
signal changed

const GAP := Hud.MARGIN
const BUTTON := 50.0
const HINT_HEIGHT := 26.0
const HINT := "Drag the picture to move it."
const PREVIEW_SHARE := 0.45

var _hud: Hud
var _code: int
var _entry: Dictionary
var _card: TextureRect
var _picture: TextureRect


func _init(hud: Hud, code: int, area: Rect2) -> void:
	_hud = hud
	_code = code
	_entry = CardPictures.of(code)
	mouse_filter = MOUSE_FILTER_IGNORE
	var buttons := _buttons()
	var rows := ceili(buttons.size() / 2.0)
	var foot := rows * (BUTTON + GAP) + HINT_HEIGHT
	var tall := area.size.y > area.size.x
	var room := area.grow_side(SIDE_BOTTOM, -foot)
	var controls := area.grow_side(SIDE_TOP, foot - area.size.y)
	if not tall:
		room = Rect2(area.position, area.size * Vector2(PREVIEW_SHARE, 1))
		controls = Rect2(room.end.x, area.get_center().y - foot / 2, area.end.x - room.end.x, foot)
	_add_card(room)
	_add_controls(buttons, controls)


func _add_card(room: Rect2) -> void:
	var height := minf(room.size.y, room.size.x * Places.CARD.y / Places.CARD.x)
	_card = _hud.card_picture(_code)
	_card.size = Vector2(height * Places.CARD.x / Places.CARD.y, height)
	_card.position = room.get_center() - _card.size / 2
	add_child(_card)
	if not _entry:
		return
	# Lies on the card and follows the finger at once. The card itself is made anew when the finger lets go, and then
	# lives under it.
	var window := CardPictures.window(_entry)
	_picture = TextureRect.new()
	_picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_picture.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	_picture.position = window.position * _card.size
	_picture.size = window.size * _card.size
	_picture.mouse_default_cursor_shape = CURSOR_DRAG
	_picture.gui_input.connect(_on_dragged)
	_card.add_child(_picture)
	_cover(_hud.art.is_renewing(_code))
	_hud.art.changed.connect(func(code: int) -> void:
		if code == _code and not _hud.art.is_renewing(code):
			_cover(false))
	PictureBook.fetch(_entry.file, _show_picture)


func _cover(covering: bool) -> void:
	_picture.self_modulate.a = float(covering)


func _show_picture(texture: Texture2D) -> void:
	var crop := AtlasTexture.new()
	crop.atlas = texture
	_picture.texture = crop
	_fit()


func _fit() -> void:
	var crop: AtlasTexture = _picture.texture
	if crop:
		crop.region = CardPictures.part(_entry, crop.atlas.get_size(), _picture.size)


func _on_dragged(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
		_cover(true)
		_move(event.relative)
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
		_keep()


func _move(way: Vector2) -> void:
	var crop: AtlasTexture = _picture.texture
	if not crop:
		return
	var pixels := way * crop.region.size / _picture.size
	var hidden := crop.atlas.get_size() - crop.region.size
	var at: Vector2 = _entry.at
	for axis in 2:
		if hidden[axis] >= 1.0:
			at[axis] = clampf(at[axis] - pixels[axis] / hidden[axis], 0.0, 1.0)
	_entry.at = at
	_fit()


func _keep() -> void:
	CardPictures.change(_code, _entry)
	changed.emit()


# Every button as [label, what it does]; the last one is as wide as two.
func _buttons() -> Array:
	var buttons := [["FROM PHOTOS", pick_asked.emit.bind("photos")], ["PASTE", pick_asked.emit.bind("clipboard")]]
	if _entry:
		var whole: bool = _entry.style == CardPictures.WHOLE
		buttons.append_array([
			["ZOOM OUT", _zoom.bind(-1)], ["ZOOM IN", _zoom.bind(1)],
			["IN THE FRAME" if whole else "WHOLE CARD", _restyle.bind(CardPictures.IN_FRAME if whole else CardPictures.WHOLE)],
			["ORIGINAL ART", _remove],
		])
	buttons.append(["FINISH:  %s" % Finish.NAMES[Finish.of(_code)], _refinish])
	return buttons


func _add_controls(buttons: Array, area: Rect2) -> void:
	var width := (area.size.x - GAP) / 2
	for i in buttons.size():
		var last := i == buttons.size() - 1
		var room := Vector2(area.size.x if last else width, BUTTON)
		var place := Rect2(area.position + Vector2(i % 2 * (width + GAP), i / 2 * (BUTTON + GAP) + HINT_HEIGHT), room)
		var button := RunScreen.make_button({"label": buttons[i][0]}, Hud.BLUE, place, buttons[i][1])
		button.pressed.connect(tapped.emit)
		add_child(button)
	if _entry:
		var hint := _hud.text_label(HINT, 14, Color(1, 1, 1, 0.75))
		hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		hint.position = area.position
		hint.size = Vector2(area.size.x, HINT_HEIGHT)
		add_child(hint)


func _zoom(way: int) -> void:
	var step := CardPictures.ZOOMS.find(float(_entry.zoom)) + way
	_entry.zoom = CardPictures.ZOOMS[clampi(step, 0, CardPictures.ZOOMS.size() - 1)]
	_fit()
	_keep()


func _refinish() -> void:
	Finish.choose_next(_code)
	changed.emit()


func _restyle(style: String) -> void:
	_entry.style = style
	_keep()


func _remove() -> void:
	CardPictures.remove(_code)
	changed.emit()
