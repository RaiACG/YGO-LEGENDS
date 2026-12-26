class_name LookEditor
extends Control
## The page where the player cuts the look of their own duelist out of a picture (own_look.gd): a square to move the
## picture in with a finger and to zoom with two, beside it how a duel will show it.

## The part chosen: {at, zoom}, as CardPictures.part reads them.
signal saved(view: Dictionary)

const GAP := Hud.MARGIN
const BUTTON := 54.0
const HINT := "Drag to move it, pinch to zoom. Duels and lists show this square."
const PREVIEW := Vector2(96, 78) # shaped like the portrait beside the Life Points
const MOST_ZOOM := 5.0
const ZOOM_STEP := 1.2

var _hud: Hud
var _view: Dictionary
var _shown := AtlasTexture.new()
var _window: TextureRect
# The fingers on the display, by number.
var _fingers := {}


func _init(hud: Hud, file: String, area: Rect2) -> void:
	_hud = hud
	_view = OwnLook.view(file)
	mouse_filter = MOUSE_FILTER_IGNORE
	var foot := BUTTON * 2 + PREVIEW.y + GAP * 3
	var tall := area.size.y > area.size.x
	var side := minf(area.size.x, area.size.y - foot) if tall else minf(area.size.y, area.size.x * 0.55)
	var spot := Vector2(area.get_center().x - side / 2, area.position.y) if tall else area.position
	_add_window(Rect2(spot, Vector2.ONE * side))
	var controls := Rect2(area.position.x, area.position.y + side + GAP, area.size.x, foot)
	if not tall:
		controls = Rect2(spot.x + side + GAP * 2, area.position.y, area.end.x - spot.x - side - GAP * 2, foot)
	_add_controls(controls)
	PictureBook.fetch(OwnLook.whole(file), func(texture: Texture2D) -> void:
		_shown.atlas = texture
		_fit())


func _add_window(place: Rect2) -> void:
	var frame := CutPanel.new(Hud.GOLD, 0.0)
	frame.position = place.position - Vector2.ONE * 2
	frame.size = place.size + Vector2.ONE * 4
	frame.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(frame)
	_window = _picture(place)
	_window.mouse_filter = MOUSE_FILTER_STOP
	_window.gui_input.connect(_on_dragged)


func _picture(place: Rect2) -> TextureRect:
	var picture := TextureRect.new()
	picture.texture = _shown
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	picture.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	picture.mouse_filter = MOUSE_FILTER_IGNORE
	picture.position = place.position
	picture.size = place.size
	picture.clip_contents = true
	add_child(picture)
	return picture


func _add_controls(area: Rect2) -> void:
	_picture(Rect2(area.position, PREVIEW))
	var hint := _hud.text_label(HINT, 15, Color(1, 1, 1, 0.8))
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	hint.position = area.position + Vector2(PREVIEW.x + GAP, 0)
	hint.size = Vector2(area.size.x - PREVIEW.x - GAP, PREVIEW.y)
	add_child(hint)
	var half := (area.size.x - GAP) / 2
	var top := area.position.y + PREVIEW.y + GAP
	for part: Array in [
		["ZOOM OUT", Rect2(area.position.x, top, half, BUTTON), _zoom.bind(1.0 / ZOOM_STEP), false],
		["ZOOM IN", Rect2(area.position.x + half + GAP, top, half, BUTTON), _zoom.bind(ZOOM_STEP), false],
		["SAVE", Rect2(area.position.x, top + BUTTON + GAP, area.size.x, BUTTON), func() -> void: saved.emit(_view), true],
	]:
		add_child(RunScreen.make_button({"label": part[0], "primary": part[3]}, Hud.BLUE, part[1], part[2]))


func _fit() -> void:
	if _shown.atlas:
		_shown.region = CardPictures.part(_view, _shown.atlas.get_size(), Vector2.ONE)


func _on_dragged(event: InputEvent) -> void:
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT and _fingers.size() < 2:
		_move(event.relative)


func _move(way: Vector2) -> void:
	if not _shown.atlas:
		return
	var pixels := way * _shown.region.size / _window.size
	_look_at(_shown.region.get_center() - pixels)


# Puts a point of the picture, in its pixels, into the middle as far as the picture reaches.
func _look_at(middle: Vector2) -> void:
	var size := _shown.atlas.get_size()
	var shown := CardPictures.part(_view, size, Vector2.ONE).size
	var hidden := size - shown
	for axis in 2:
		if hidden[axis] >= 1.0:
			_view.at[axis] = clampf((middle[axis] - shown[axis] / 2) / hidden[axis], 0.0, 1.0)
	_fit()


func _zoom(times: float) -> void:
	if not _shown.atlas:
		return
	var middle := _shown.region.get_center()
	_view.zoom = clampf(_view.zoom * times, 1.0, MOST_ZOOM)
	_look_at(middle)


# Two fingers zoom by how far they move apart.
func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed:
			_fingers[event.index] = event.position
		else:
			_fingers.erase(event.index)
	elif event is InputEventScreenDrag and event.index in _fingers:
		var before := _spread()
		_fingers[event.index] = event.position
		if before > 0.0 and _spread() > 0.0:
			_zoom(_spread() / before)


func _spread() -> float:
	var spots := _fingers.values()
	return spots[0].distance_to(spots[1]) if spots.size() == 2 else 0.0
