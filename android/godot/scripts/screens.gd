class_name Screens
extends Control
## The full screens around a duel: loading, main menu, deck choice, the two decks face to face, Over-Frame gallery, settings, pause and result. One
## shows at a time; `layout` builds it again for another display size.

signal started(player: String, cpu: String)
signal menu_asked
signal rematch_asked
signal tapped
signal setting_changed(key: String)

const VERSUS := preload("res://shaders/versus.gdshader")
const RAYS := preload("res://shaders/rays.gdshader")
const LOGO := preload("res://shaders/logo.gdshader")
const GOLD := Hud.GOLD
const BLUE := Hud.BLUE
const RED := Hud.RED
const VIOLET := Color(0.72, 0.5, 1.0)
const SHADE := Color(0.01, 0.02, 0.06, 0.62)
const MARGIN := Hud.MARGIN
const TITLE_HEIGHT := 76.0
const MAX_TITLE := 54.0
## How wide a letter is for its size.
const LETTER := 0.72
const DECK_WIDTH := 170.0
const DECK_SHAPE := 0.72
const DECK_LABEL := 48.0
const CARD_WIDTH := 128.0
const VERSUS_TIME := 1.9
const VERSUS_LETTERS := 96
const POP_CELLS := 24
const POP_STEP := 0.025
const ENTRANCE := 0.42
const ENTRANCE_STEP := 0.07
## The main menu's tiles: [title, line below, card on the tile, colour, which screen it opens].
const MENU := [
	["DUEL", "Choose a deck and an opponent", 89631139, BLUE, "decks"],
	["ROGUELIKE", "Your campaign is coming here next", 46986414, VIOLET, ""],
	["OVER-FRAME", "Cards that break the frame", 37818794, GOLD, "gallery"],
	["SETTINGS", "Speed, scenes, sound", 5318639, Color(0.55, 0.75, 0.85), "settings"],
]

var decks: Array = []
var version := ""
var _hud: Hud
var _safe := Rect2()
var _build := Callable()
var _back := Callable()
var _clash: ShaderMaterial
var _fighters := {}


func _init(hud: Hud) -> void:
	_hud = hud
	theme = hud.look
	hud.art.changed.connect(_on_art_changed)
	mouse_filter = MOUSE_FILTER_IGNORE


func layout(area: Rect2, view: Vector2) -> void:
	_safe = area
	size = view
	if _build.is_valid():
		_show(_build, false)


func is_open() -> bool:
	return _build.is_valid()


func close() -> void:
	_clear()
	_build = Callable()


func _clear() -> void:
	for child in get_children():
		child.queue_free()


# Shows a screen; `build` makes its controls and stays known for the next display size.
func _show(build: Callable, animated := true) -> void:
	_clear()
	_build = build
	build.call()
	if animated:
		modulate.a = 0
		create_tween().tween_property(self, "modulate:a", 1.0, 0.18)


# --- parts ---


func _tall() -> bool:
	return _safe.size.y > _safe.size.x


func _shade(color := SHADE) -> void:
	var shade := ColorRect.new()
	shade.color = color
	shade.size = size
	# Taps must not reach the table below.
	shade.mouse_filter = MOUSE_FILTER_STOP
	add_child(shade)


func _title(text: String, color: Color, top := 0.0, room := _safe.size.x) -> Label:
	var letters := minf(room / (text.length() * LETTER), MAX_TITLE)
	var title := _hud.text_label(text, int(letters), color.lightened(0.6))
	title.add_theme_font_override("font", _hud.headline)
	title.add_theme_constant_override("outline_size", 12)
	title.add_theme_color_override("font_outline_color", Color(color.darkened(0.7), 0.9))
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	title.size = Vector2(room, TITLE_HEIGHT)
	title.position = _safe.get_center() * Vector2(1, 0) + Vector2(-room / 2, _safe.position.y + top)
	add_child(title)
	return title


func _button(text: String, color: Color, place: Rect2, action: Callable) -> CutButton:
	var button := CutButton.new(text, color)
	button.position = place.position
	button.size = place.size
	button.pressed.connect(tapped.emit)
	button.pressed.connect(action)
	add_child(button)
	return button


# A screen's head: its title between a way back and nothing.
func _head(text: String, color: Color, back: Callable) -> void:
	_shade()
	_title(text, color, 0.0, _safe.size.x - 2 * 100.0)
	_button("Back", BLUE, Rect2(_safe.position + Vector2(0, 16), Vector2(84, 44)), back)


func _grid(cell_width: float) -> GridContainer:
	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = int(Hud.TAP_SLOP)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.position = _safe.position + Vector2(0, TITLE_HEIGHT + MARGIN)
	scroll.size = _safe.size - Vector2(0, TITLE_HEIGHT + MARGIN)
	var grid := GridContainer.new()
	grid.columns = maxi(int(_safe.size.x / cell_width), 2)
	grid.add_theme_constant_override("h_separation", int(MARGIN))
	grid.add_theme_constant_override("v_separation", int(MARGIN))
	scroll.add_child(grid)
	add_child(scroll)
	return grid


# The first cells appear one after the other.
func _pop_in(grid: GridContainer) -> void:
	for i in mini(grid.get_child_count(), POP_CELLS):
		var cell: Control = grid.get_child(i)
		cell.pivot_offset = cell.custom_minimum_size / 2
		cell.scale = Vector2.ONE * 0.7
		cell.modulate.a = 0
		var tween := cell.create_tween().set_parallel()
		tween.tween_property(cell, "scale", Vector2.ONE, 0.3).set_delay(i * POP_STEP) \
				.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tween.tween_property(cell, "modulate:a", 1.0, 0.2).set_delay(i * POP_STEP)


func _cell_width(grid: GridContainer) -> float:
	return (_safe.size.x - MARGIN * (grid.columns + 1)) / grid.columns


# --- loading and main menu ---


func loading() -> void:
	_show(func() -> void:
		_shade(Color(0.0, 0.005, 0.02, 0.8))
		var middle := Vector2(_safe.get_center().x, _safe.position.y + _safe.size.y * 0.4 + TITLE_HEIGHT / 2)
		add_child(_hud.seal(middle, minf(_safe.size.x, _safe.size.y) * 0.8, Color(BLUE, 0.7), 5.0))
		_title("LOADING", BLUE, _safe.size.y * 0.4))


func menu() -> void:
	_show(_build_menu)


## Where the main menu leaves room for the showcase card.
func showcase_area() -> Rect2:
	if _tall():
		return Rect2(_safe.position + Vector2(0, _safe.size.y * 0.15), _safe.size * Vector2(1, 0.4))
	return Rect2(_safe.position + _safe.size * Vector2(0.5, 0.06), _safe.size * Vector2(0.5, 0.88))


func _build_menu() -> void:
	var tall := _tall()
	var width := _safe.size.x if tall else _safe.size.x * 0.48
	var logo_height := _add_logo(width)
	var gap := MARGIN
	var top := _safe.position.y + (_safe.size.y * 0.57 if tall else logo_height + gap * 2)
	var height := _safe.end.y - top - 22
	# DUEL is the largest, the campaign next, and two small ones share the last row.
	var rows := [height * 0.4 - gap, height * 0.33 - gap, height * 0.27]
	var half := (width - gap) / 2
	var places := [
		Rect2(0, 0, width, rows[0]), Rect2(0, rows[0] + gap, width, rows[1]),
		Rect2(0, rows[0] + rows[1] + gap * 2, half, rows[2]), Rect2(half + gap, rows[0] + rows[1] + gap * 2, half, rows[2]),
	]
	for i in MENU.size():
		var entry: Array = MENU[i]
		var tile := MenuTile.new(_hud, entry[0], entry[1], entry[2], entry[3], entry[4] == "")
		add_child(tile)
		tile.size = places[i].size
		var rest: Vector2 = places[i].position + Vector2(_safe.position.x, top)
		tile.position = rest - Vector2(width * 0.5, 0)
		tile.modulate.a = 0
		var tween := tile.create_tween().set_parallel()
		tween.tween_property(tile, "position", rest, ENTRANCE).set_delay(i * ENTRANCE_STEP) \
				.set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
		tween.tween_property(tile, "modulate:a", 1.0, ENTRANCE).set_delay(i * ENTRANCE_STEP)
		tile.pressed.connect(tapped.emit)
		tile.pressed.connect(_open.bind(entry[4]))
	var label := _hud.text_label("v%s" % version, 11, Color(1, 1, 1, 0.55))
	label.position = Vector2(_safe.position.x + 2, _safe.end.y - 15)
	add_child(label)


func _add_logo(width: float) -> float:
	var letters := int(minf(width / 5.4, 76))
	var small := _hud.text_label("Y G O", int(letters * 0.3), BLUE.lightened(0.4))
	small.position = _safe.position + Vector2(4, 0)
	add_child(small)
	var logo := _hud.text_label("LEGENDS", letters)
	logo.add_theme_font_override("font", _hud.headline)
	add_child(logo)
	logo.reset_size()
	logo.position = _safe.position + Vector2(0, letters * 0.22)
	var gold := ShaderMaterial.new()
	gold.shader = LOGO
	gold.set_shader_parameter("size", logo.size)
	logo.material = gold
	return letters * 1.45


func _open(screen: String) -> void:
	match screen:
		"decks":
			choose_decks()
		"gallery":
			gallery()
		"settings":
			settings(menu_asked.emit)


# --- decks ---


## Choose your deck, then your opponent's. `decks` are {id, title, subtitle, ace}.
func choose_decks() -> void:
	_show(_build_decks.bind("CHOOSE YOUR DECK", BLUE, menu_asked.emit, func(own: String) -> void:
		_show(_build_decks.bind("CHOOSE YOUR OPPONENT", RED, choose_decks, func(foe: String) -> void:
			started.emit(own, foe)))))


func _build_decks(title: String, color: Color, back: Callable, chosen: Callable) -> void:
	_head(title, color, back)
	var grid := _grid(DECK_WIDTH)
	var width := _cell_width(grid)
	for deck: Dictionary in decks:
		var panel := _deck_panel(deck, Vector2(width, width * DECK_SHAPE + DECK_LABEL))
		_hud.on_tap(panel, func() -> void: chosen.call(deck.id))
		grid.add_child(panel)
	_pop_in(grid)


func _deck_panel(deck: Dictionary, shape: Vector2) -> CutPanel:
	var panel := CutPanel.new(Color(GOLD, 0.8), 14.0)
	panel.custom_minimum_size = shape
	panel.mouse_filter = Control.MOUSE_FILTER_PASS
	var picture := TextureRect.new()
	picture.texture = _hud.artwork(int(deck.ace))
	_hud.follow(picture, int(deck.ace), true)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	picture.position = Vector2(3, 3)
	picture.size = Vector2(shape.x - 6, shape.y - DECK_LABEL)
	picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(picture)
	var title := _hud.text_label(deck.title, 14)
	title.position = Vector2(8, shape.y - DECK_LABEL + 5)
	var subtitle := _hud.text_label(deck.subtitle, 11, GOLD)
	subtitle.position = Vector2(8, shape.y - DECK_LABEL + 24)
	for label: Label in [title, subtitle]:
		label.size = Vector2(shape.x - 16, 20)
		label.clip_text = true
		label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		panel.add_child(label)
	return panel

func deck(id: String) -> Dictionary:
	return decks[decks.find_custom(func(one: Dictionary) -> bool: return one.id == id)]


## Both decks' main cards crash into each other across the display. Done once the screen covers everything.
func versus(own: String, foe: String) -> void:
	_show(func() -> void:
		_shade(Color.BLACK)
		var clash := ColorRect.new()
		clash.size = size
		var look := ShaderMaterial.new()
		look.shader = VERSUS
		look.set_shader_parameter("size", size)
		var window := Hud.ART_WINDOW
		look.set_shader_parameter("window", Vector4(window.position.x, window.position.y, window.size.x, window.size.y))
		clash.material = look
		add_child(clash)
		var fighters := [deck(own), deck(foe)]
		for i in fighters.size():
			var name_of := "near" if i == 0 else "far"
			_fighters[name_of] = int(fighters[i].ace)
			_name_fighter(fighters[i], i)
		_clash = look
		_show_fighters()
		clash.create_tween().tween_method(
				func(age: float) -> void: look.set_shader_parameter("age", age), 0.0, 1.0, VERSUS_TIME)
		var clash_sign := _title("VS", GOLD, _safe.size.y / 2 - TITLE_HEIGHT / 2)
		clash_sign.add_theme_font_size_override("font_size", VERSUS_LETTERS)
		clash_sign.pivot_offset = clash_sign.size / 2
		clash_sign.scale = Vector2.ONE * 5
		clash_sign.modulate.a = 0
		var tween := clash_sign.create_tween().set_parallel()
		tween.tween_property(clash_sign, "scale", Vector2.ONE, 0.25).set_delay(0.3).set_ease(Tween.EASE_IN)
		tween.tween_property(clash_sign, "modulate:a", 1.0, 0.2).set_delay(0.3), false)


func _show_fighters() -> void:
	for side: String in _fighters:
		_clash.set_shader_parameter(side, _hud.art.texture(_fighters[side]))


# A scan may arrive while the two face each other.
func _on_art_changed(code: int) -> void:
	if code in _fighters.values():
		_show_fighters()


# The player's deck is named at the bottom left, the CPU's at the top right.
func _name_fighter(deck: Dictionary, index: int) -> void:
	var color := BLUE if index == 0 else RED
	var align := HORIZONTAL_ALIGNMENT_LEFT if index == 0 else HORIZONTAL_ALIGNMENT_RIGHT
	var top := _safe.end.y - 72 if index == 0 else _safe.position.y + 8
	var toward := -1.0 if index == 0 else 1.0
	for line: Array in [[deck.title, 28, Color.WHITE, 0.0], [deck.subtitle, 14, color.lightened(0.4), 36.0]]:
		var label := _hud.text_label(line[0], line[1], line[2])
		label.add_theme_constant_override("outline_size", 8)
		label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
		label.horizontal_alignment = align
		label.size = Vector2(_safe.size.x - 2 * MARGIN, 30)
		var rest := Vector2(_safe.position.x + MARGIN, top + line[3])
		label.position = rest + Vector2(toward * _safe.size.x, 0)
		add_child(label)
		label.create_tween().tween_property(label, "position", rest, 0.4).set_delay(0.15) \
				.set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)


# --- Over-Frame gallery ---


func gallery() -> void:
	_show(func() -> void:
		_head("OVER-FRAME", GOLD, menu_asked.emit)
		var grid := _grid(CARD_WIDTH)
		var width := _cell_width(grid)
		for code: int in _hud.art.overframe_codes():
			var picture := _hud.card_picture(code)
			picture.custom_minimum_size = Vector2(width, width * Places.CARD.y)
			picture.mouse_filter = MOUSE_FILTER_PASS
			_hud.on_tap(picture, _enlarge.bind(code))
			grid.add_child(picture)
		_pop_in(grid))


func _enlarge(code: int) -> void:
	_show(func() -> void:
		_shade(Color(0, 0.005, 0.02, 0.86))
		var height := minf(_safe.size.y, _safe.size.x * Places.CARD.y)
		var picture := _hud.card_picture(code)
		picture.size = Vector2(height / Places.CARD.y, height)
		picture.position = _safe.get_center() - picture.size / 2
		picture.mouse_filter = MOUSE_FILTER_STOP
		_hud.on_tap(picture, gallery)
		add_child(picture)
		_button("Back", BLUE, Rect2(_safe.position + Vector2(0, 16), Vector2(84, 44)), gallery))


# --- settings, pause and result ---


func settings(back: Callable) -> void:
	_back = back
	_show(_build_settings)


func _build_settings() -> void:
	_head("SETTINGS", BLUE, _back)
	var width := minf(_safe.size.x, 620.0)
	var left := _safe.get_center().x - width / 2
	var top := _safe.position.y + TITLE_HEIGHT + MARGIN * 2
	var row := minf((_safe.end.y - top) / Settings.CHOICES.size(), 104.0)
	for key: String in Settings.CHOICES:
		var choice: Array = Settings.CHOICES[key]
		var label := _hud.text_label(choice[0], 16, BLUE.lightened(0.5))
		label.position = Vector2(left, top)
		add_child(label)
		var each: float = (width - MARGIN * (choice[1].size() - 1)) / choice[1].size()
		for i in choice[1].size():
			var value: Variant = choice[1][i][1]
			var chosen: bool = Settings.value(key) == value
			var place := Rect2(left + i * (each + MARGIN), top + 28, each, minf(row - 42, 48))
			var button := _button(choice[1][i][0], GOLD if chosen else BLUE.darkened(0.35), place, _choose.bind(key, value))
			if chosen:
				button.fill_end = GOLD.darkened(0.68)
		top += row


func _choose(key: String, value: Variant) -> void:
	Settings.change(key, value)
	setting_changed.emit(key)
	_show(_build_settings, false)


func pause() -> void:
	_show(func() -> void:
		_shade()
		_title("PAUSED", BLUE, _safe.size.y * 0.16)
		_buttons([
			["Resume", BLUE, close], ["Settings", BLUE, settings.bind(pause)], ["Surrender", RED, menu_asked.emit],
		]))


func result(title: String, color: Color) -> void:
	_show(func() -> void:
		_shade()
		var middle := Vector2(_safe.get_center().x, _safe.position.y + _safe.size.y * 0.16 + TITLE_HEIGHT / 2)
		_add_rays(middle, color)
		add_child(_hud.seal(middle, _safe.size.y * 0.4, Color(color, 0.55), 5.0))
		var words := _title(title, color, _safe.size.y * 0.16)
		words.pivot_offset = words.size / 2
		words.scale = Vector2.ONE * 2.4
		words.create_tween().tween_property(words, "scale", Vector2.ONE, 0.45).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		_buttons([
			["Rematch", GOLD, rematch_asked.emit], ["Change decks", BLUE, choose_decks], ["Main menu", BLUE, menu_asked.emit],
		]))


func _add_rays(middle: Vector2, color: Color) -> void:
	var rays := ColorRect.new()
	rays.size = Vector2.ONE * maxf(size.x, size.y) * 1.3
	rays.position = middle - rays.size / 2
	rays.mouse_filter = MOUSE_FILTER_IGNORE
	var look := ShaderMaterial.new()
	look.shader = RAYS
	look.set_shader_parameter("tint", color)
	rays.material = look
	add_child(rays)


# A column of buttons in the middle: [text, colour, action].
func _buttons(rows: Array) -> void:
	var button := Vector2(minf(_safe.size.x * 0.7, 300), 56)
	var top := _safe.position.y + _safe.size.y * 0.16 + TITLE_HEIGHT + MARGIN * 3
	for row: Array in rows:
		_button(row[0], row[1], Rect2(Vector2(_safe.get_center().x - button.x / 2, top), button), row[2]).font_size = 19
		top += button.y + MARGIN + 4
