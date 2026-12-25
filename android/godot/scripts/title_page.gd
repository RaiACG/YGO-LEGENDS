class_name TitlePage
extends Control
## The page of the pictures behind the title: the player's own, each with a way to remove it, and ways to add more.

## "photos" or "clipboard": where a new picture comes from.
signal add_asked(from: String)
signal remove_asked(file: String)
signal look_asked

const GAP := Hud.MARGIN
const FOOT := 54.0
const TILE := Vector2(150, 200)
const REMOVE_HEIGHT := 40.0
const EMPTY := "The title shows the game's card art.\nAdd a picture of your own to show it instead."
const FULL := "There is no room for more pictures. Remove one first."


func _init(hud: Hud, files: Array[String], area: Rect2) -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	_add_foot(area)
	var body := area.grow_side(SIDE_BOTTOM, -FOOT * 2 - GAP * 2)
	if files:
		_add_tiles(files, body)
	else:
		var words := hud.text_label(EMPTY, 18, Color(1, 1, 1, 0.8))
		words.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		words.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		words.position = body.position
		words.size = body.size
		add_child(words)


func _add_foot(area: Rect2) -> void:
	var half := (area.size.x - GAP) / 2
	var top := area.end.y - FOOT * 2 - GAP
	_button("ADD FROM PHOTOS", Rect2(area.position.x, top, half, FOOT), add_asked.emit.bind("photos"))
	_button("PASTE A PICTURE", Rect2(area.position.x + half + GAP, top, half, FOOT), add_asked.emit.bind("clipboard"))
	_button("SHOW THE TITLE", Rect2(area.position.x, area.end.y - FOOT, area.size.x, FOOT), look_asked.emit, true)


func _button(label: String, place: Rect2, action: Callable, primary := false) -> void:
	add_child(RunScreen.make_button({"label": label, "primary": primary}, Hud.BLUE, place, action))


func _add_tiles(files: Array[String], body: Rect2) -> void:
	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = int(Hud.TAP_SLOP)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	scroll.position = body.position
	scroll.size = body.size
	add_child(scroll)
	var grid := GridContainer.new()
	grid.columns = maxi(int((body.size.x + GAP) / (TILE.x + GAP)), 2)
	grid.add_theme_constant_override("h_separation", int(GAP))
	grid.add_theme_constant_override("v_separation", int(GAP))
	scroll.add_child(grid)
	for file in files:
		grid.add_child(_tile(file))


func _tile(file: String) -> Control:
	var tile := Control.new()
	tile.custom_minimum_size = TILE
	tile.mouse_filter = MOUSE_FILTER_PASS
	var picture := TextureRect.new()
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	picture.size = TILE - Vector2(0, REMOVE_HEIGHT + GAP / 2)
	picture.mouse_filter = MOUSE_FILTER_IGNORE
	tile.add_child(picture)
	PictureBook.fetch(file, picture.set_texture)
	var remove := CutButton.new("REMOVE", Hud.RED)
	remove.position = Vector2(0, TILE.y - REMOVE_HEIGHT)
	remove.size = Vector2(TILE.x, REMOVE_HEIGHT)
	remove.pressed.connect(remove_asked.emit.bind(file))
	tile.add_child(remove)
	return tile
