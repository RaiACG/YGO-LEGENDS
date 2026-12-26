class_name Screens
extends Control
## The full screens around a duel: title, main menu (home.gd), deck choice (deck_picker.gd), the decks face to face, the
## Over-Frame gallery, free duels (free_duel.gd) and the deck builder (deck_builder.gd), the roguelike's pages (run_screen.gd), settings, pause and result. One shows at a time; `layout` builds it again for another display size.

signal started(player: String, cpu: String)
signal menu_asked
signal rematch_asked
signal title_asked
## A picture is wanted from "photos" or "clipboard"; take_picture() takes the answer.
signal picture_asked(from: String)
signal music_asked(piece: String)
signal music_changed
## The deck book changed: the rules engine must hear of it.
signal decks_changed
## A search among all cards; show_found() takes the answer.
signal card_searched(wish: Dictionary)
## A deck shared as text; take_shared_deck() takes the answer.
signal deck_pasted(text: String)
signal tapped
signal card_shown(code: int)
signal setting_changed(key: String)
signal surrendered
## A boss has made their entrance.
signal boss_entered
signal run_asked(action: String, value: Variant)

## The action of a button of own-duelist-screens.js.
const PICK_LOOK := "pick-look"
const CROP := "crop"
const VERSUS := preload("res://shaders/versus.gdshader")
const LOGO := preload("res://shaders/logo.gdshader")
const GOLD := Hud.GOLD
const BLUE := Hud.BLUE
const RED := Hud.RED
const SHADE := Color(0.008, 0.012, 0.03, 0.62)
## Behind the lists, where the key art must not distract.
const DEEP_SHADE := Color(0.008, 0.012, 0.03, 0.7)
const MARGIN := Hud.MARGIN
const TITLE_HEIGHT := 76.0
## The share of a setting's line for its name.
const SETTING_NAME := 0.3
const MAX_TITLE := 54.0
## How wide a letter is for its size.
const LETTER := 0.62
const HEAD_LETTERS := 32.0
const BACK_SIZE := Vector2(56, 50)
const CARD_WIDTH := 128.0
const DECK_BUTTON := Vector2(124, 46)
## The same where the display is too narrow for the heading beside two of them; it shows the first word only.
const SHORT_DECK_BUTTON := Vector2(74, 46)
const PASTED_TITLE := "Shared Deck"
const FIRST_FOE := "dark-magician"
## Where the logo stands (share of the height), how many of its letters fill the display and how large they may be.
const LOGO_SHARE := 0.7
const LOGO_LETTERS := 5.6
const MAX_LOGO := 128.0
const VERSUS_TIME := 1.9
const PROGRESS := Vector2(260, 5)
const VERSUS_LETTERS := 96
const NEWS_TIME := 2.4
const POP_CELLS := 24
const POP_STEP := 0.025

var decks: Array = []
var version := ""
## What the search offers and how large a deck may be (the engine's "ready" message).
var filters := {}
var limits := {}
var _hud: Hud
var _safe := Rect2()
var _build := Callable()
var _back := Callable()
var _during_duel := false
var _picture_cards: PictureCards
var _picture_wish := {}
# Keeps the picture just picked and tells whether it could; the page that asked for it sets this.
var _keep_picture := Callable()
var _last_foe := FIRST_FOE
var _clash: ShaderMaterial
var _fighters := {}
var _run: RunScreen
var _run_title := ""
var _result_is_new := false
var _progress: ColorRect
var _builder: DeckBuilder
var _wish := {}
# What to do once the engine has the changed decks.
var _after_paste := Callable()
var _after_decks := Callable()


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


# Darkens the lower half, so that the logo stands out from the monster.
func _add_foot_shade() -> void:
	var fade := GradientTexture2D.new()
	fade.fill_to = Vector2(0, 1)
	fade.gradient = Gradient.new()
	fade.gradient.colors = PackedColorArray([Color(SHADE, 0.0), Color(SHADE, 0.92)])
	var shade := TextureRect.new()
	shade.texture = fade
	shade.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	shade.position = Vector2(0, size.y * 0.35)
	shade.size = Vector2(size.x, size.y * 0.65)
	shade.mouse_filter = MOUSE_FILTER_IGNORE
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


# A screen's head: the way back, its title beside it and a fine line below. `taken`: room for a button at its end.
func _head(text: String, color: Color, back: Callable, taken := 0.0) -> void:
	_shade(DEEP_SHADE)
	_add_back(back)
	var left := BACK_SIZE.x + MARGIN * 1.6
	var room := _safe.size.x - left - taken
	var title := _hud.text_label(text, int(minf(room / (text.length() * LETTER), HEAD_LETTERS)))
	title.add_theme_font_override("font", _hud.headline)
	title.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	title.position = _safe.position + Vector2(left, 0)
	title.size = Vector2(room, BACK_SIZE.y + 4)
	add_child(title)
	for part: Array in [[_safe.size.x, Color(1, 1, 1, 0.14)], [minf(_safe.size.x * 0.3, 220.0), color]]:
		var line := ColorRect.new()
		line.color = part[1]
		line.position = _safe.position + Vector2(0, BACK_SIZE.y + MARGIN)
		line.size = Vector2(part[0], 1.5)
		add_child(line)


func _add_back(action: Callable) -> void:
	var back := IconButton.new("back", GOLD)
	back.position = _safe.position + Vector2(0, 2)
	back.size = BACK_SIZE
	back.pressed.connect(tapped.emit)
	back.pressed.connect(action)
	add_child(back)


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


# --- title and main menu ---


func loading() -> void:
	_show(_build_title.bind("Preparing the arena"))


## The title, waiting for a tap.
func title() -> void:
	_show(func() -> void:
		_build_title("Tap to begin")
		var cover := Control.new()
		cover.size = size
		_hud.on_tap(cover, func() -> void:
			tapped.emit()
			menu_asked.emit())
		add_child(cover), false)


## Where the monster stands behind the title: in the middle, larger than the display.
static func title_spot(view: Vector2) -> Rect2:
	var side := maxf(view.x * 1.05, view.y * 0.95)
	return Rect2(Vector2(view.x - side, (view.y - side) * 0.3) / Vector2(2, 1), Vector2.ONE * side)


func _build_title(line: String) -> void:
	_add_foot_shade()
	var middle := Vector2(_safe.get_center().x, _safe.position.y + _safe.size.y * LOGO_SHARE)
	var letters := int(minf(_safe.size.x / LOGO_LETTERS, MAX_LOGO))
	var logo := _hud.text_label("LEGENDS", letters)
	var gold := ShaderMaterial.new()
	gold.shader = LOGO
	logo.material = gold
	var above := _hud.text_label("ROGUE DUELIST", int(letters * 0.26), Color(0.85, 0.92, 1.0))
	var letters_of := Hud.grand_font()
	for label: Label in [logo, above]:
		label.add_theme_font_override("font", letters_of)
		add_child(label)
		label.reset_size()
		label.position = middle - label.size / 2
	above.position.y -= letters * 0.72
	gold.set_shader_parameter("size", logo.size)
	var hint := _hud.text_label(line, 20, Color(1, 1, 1, 0.92))
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.size = Vector2(_safe.size.x, 30)
	hint.position = Vector2(_safe.position.x, _safe.position.y + _safe.size.y * 0.88)
	add_child(hint)
	var breathe := hint.create_tween().set_loops()
	breathe.tween_property(hint, "modulate:a", 0.25, 1.1).set_trans(Tween.TRANS_SINE)
	breathe.tween_property(hint, "modulate:a", 1.0, 1.1).set_trans(Tween.TRANS_SINE)
	if version:
		var label := _hud.text_label("v%s" % version, 12, Color(1, 1, 1, 0.6))
		label.position = Vector2(_safe.position.x + 2, _safe.end.y - 16)
		add_child(label)


func menu() -> void:
	_show(func() -> void:
		var home := Home.new(_hud, _safe, deck(Profile.deck), version)
		home.asked.connect(_open)
		add_child(home))


func _open(what: String) -> void:
	tapped.emit()
	match what:
		"duel":
			choose_opponent()
		"free":
			free_duel()
		"run":
			run_asked.emit("open", null)
		"decks":
			choose_deck()
		"gallery":
			gallery()
		"settings":
			settings(menu_asked.emit)


# --- decks ---


## `back`: the page to return to, the main menu if there is none.
func choose_deck(back := menu_asked.emit, selected := "") -> void:
	var chosen := func(id: String) -> void:
		Profile.use_deck(id)
		back.call()
	_show(func() -> void:
		var picker := _build_picker("YOUR DECK", BLUE, selected if selected else Profile.deck, "USE THIS DECK", chosen, back, 2 * (_deck_button_size().x + MARGIN))
		picker.allow_editing()
		picker.edit_asked.connect(_edit.bind(back))
		_deck_button("NEW DECK", 0, build_deck.bind(DeckBook.start(), back))
		_deck_button("PASTE CODE", 1, _paste_deck.bind(func(id: String) -> void: choose_deck(back, id))))


# A button beside a deck list's heading; `order` counts from the right.
func _deck_button(text: String, order: int, action: Callable) -> void:
	var size := _deck_button_size()
	var left := _safe.end.x - size.x - order * (size.x + MARGIN)
	var label := text if size == DECK_BUTTON else text.get_slice(" ", 0)
	_button(label, GOLD, Rect2(Vector2(left, _safe.position.y + 2), size), action).font_size = 16


func _deck_button_size() -> Vector2:
	return SHORT_DECK_BUTTON if _safe.size.x < Hud.NARROW else DECK_BUTTON


# Reads the deck the player copied elsewhere; `next` gets its id once it is among the decks.
func _paste_deck(next: Callable) -> void:
	_after_paste = next
	var text := DisplayServer.clipboard_get()
	if text.strip_edges():
		deck_pasted.emit(text)
	else:
		say("Copy a deck code first, then tap here.")


## The answer to a pasted deck: {main, extra, unknown}.
func take_shared_deck(read: Dictionary) -> void:
	if not read.main and not read.extra:
		say("That is no deck code. It reads ydke:// codes, YGO Omega codes and deck lists.")
		return
	var added := DeckBook.add(PASTED_TITLE, read.main, read.extra)
	var line := "%s added with %d cards." % [added.title, added.main.size() + added.extra.size()]
	if read.unknown:
		line += " %d are not in this game." % int(read.unknown)
	_finish_deck(func() -> void:
		_after_paste.call(added.id)
		say(line))


func choose_opponent() -> void:
	_show(_build_picker.bind("CHOOSE YOUR OPPONENT", RED, _last_foe, "DUEL", func(id: String) -> void:
		_last_foe = id
		_start_duel(), menu_asked.emit))


func _start_duel() -> void:
	started.emit(playable(Profile.deck).id, playable(_last_foe).id)


## The player's deck and the opponent's, side by side.
func free_duel() -> void:
	_show(func() -> void:
		_head("FREE DUEL", RED, menu_asked.emit)
		var area := Rect2(_safe.position + Vector2(0, TITLE_HEIGHT), _safe.size - Vector2(0, TITLE_HEIGHT))
		var page := FreeDuel.new(_hud, playable(Profile.deck), playable(_last_foe), area)
		page.asked.connect(_on_free_duel)
		add_child(page))


func _on_free_duel(what: String) -> void:
	tapped.emit()
	match what:
		"own":
			choose_deck(free_duel)
		"foe":
			_choose_rival(_last_foe)
		"random":
			_last_foe = decks.filter(func(one: Dictionary) -> bool: return not one.get("missing") and one.id != _last_foe).pick_random().id
			free_duel()
		"build":
			build_deck(DeckBook.start(), free_duel)
		"duel":
			_start_duel()


func _choose_rival(selected: String) -> void:
	_show(func() -> void:
		_build_picker("THE OPPONENT", RED, selected, "USE THIS DECK", func(id: String) -> void:
			_last_foe = id
			free_duel(), free_duel, _deck_button_size().x + MARGIN)
		_deck_button("PASTE CODE", 0, _paste_deck.bind(_choose_rival)))


# The player's own deck opens as it is, one of the game as a copy.
func _edit(id: String, back: Callable) -> void:
	var own: Variant = DeckBook.open(id)
	build_deck(own if own else DeckBook.start(deck(id)), back)


func build_deck(built: Dictionary, back: Callable) -> void:
	tapped.emit()
	_wish = {}
	_show(func() -> void:
		_shade(DEEP_SHADE)
		_builder = DeckBuilder.new(_hud, built, _wish, filters, limits, _safe)
		_builder.tapped.connect(tapped.emit)
		_builder.searched.connect(card_searched.emit)
		_builder.news.connect(say)
		_builder.picture_asked.connect(func(code: int) -> void: _edit_picture(code, _show.bind(_build)))
		_builder.finished.connect(_finish_deck.bind(choose_deck.bind(back, built.id)))
		_builder.duel_asked.connect(_finish_deck.bind(func() -> void:
			Profile.use_deck(built.id)
			free_duel()))
		add_child(_builder))


# The engine learns of the changed deck before the next page lists it.
func _finish_deck(next: Callable) -> void:
	_after_decks = next
	decks_changed.emit()


func take_decks(list: Array) -> void:
	decks = list
	if _after_decks.is_valid():
		var next := _after_decks
		_after_decks = Callable()
		next.call()


func show_found(found: Dictionary) -> void:
	if _is_shown(_builder):
		_builder.show_found(found)
	elif _is_shown(_picture_cards):
		_picture_cards.show_found(found)


# Untyped: a page that is gone is not even a Control any more.
func _is_shown(page: Variant) -> bool:
	return is_instance_valid(page) and not page.is_queued_for_deletion()


func _build_picker(heading: String, color: Color, selected: String, confirm: String, chosen: Callable, back: Callable, taken := 0.0) -> DeckPicker:
	_head(heading, color, back, taken)
	var area := Rect2(_safe.position + Vector2(0, TITLE_HEIGHT), _safe.size - Vector2(0, TITLE_HEIGHT))
	var picker := DeckPicker.new(_hud, decks, selected, confirm, color, area)
	picker.chosen.connect(func(_id: String) -> void: tapped.emit())
	picker.chosen.connect(chosen)
	add_child(picker)
	return picker


# An unknown deck (it may have left the game) is the first of the game's own.
func deck(id: String) -> Dictionary:
	for wanted: String in [id, Profile.FIRST_DECK]:
		var at := decks.find_custom(func(one: Dictionary) -> bool: return one.id == wanted)
		if at >= 0:
			return decks[at]
	return decks[0]


## The deck of that id, or the first of the game's own while it is unfinished.
func playable(id: String) -> Dictionary:
	var wanted := deck(id)
	return deck(Profile.FIRST_DECK) if wanted.get("missing") else wanted


## The player's and the CPU's {title, subtitle, ace or picture} crash into each other across the display.
func versus(fighters: Array) -> void:
	_show(func() -> void:
		_shade(Color.BLACK)
		var clash := ColorRect.new()
		clash.size = size
		var look := ShaderMaterial.new()
		look.shader = VERSUS
		look.set_shader_parameter("size", size)
		clash.material = look
		add_child(clash)
		for i in fighters.size():
			var name_of := "near" if i == 0 else "far"
			_fighters[name_of] = fighters[i]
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


## A boss {title, subtitle, picture, champion} steps up alone; boss_entered follows.
func boss(foe: Dictionary, sounds: Sounds) -> void:
	_show(func() -> void:
		_shade(Color.BLACK)
		var entrance := BossEntrance.new(_hud, sounds, foe)
		entrance.finished.connect(boss_entered.emit)
		add_child(entrance)
		entrance.play(_safe, size), false)


func _show_fighters() -> void:
	for side: String in _fighters:
		var fighter: Dictionary = _fighters[side]
		if fighter.has("picture"):
			var look := _clash
			look.set_shader_parameter(side + "_cut", 1.0)
			PictureBook.fetch(fighter.picture, func(picture: Texture2D) -> void: look.set_shader_parameter(side, picture))
		else:
			_clash.set_shader_parameter(side, _hud.art.portrait(int(fighter.ace)))
			_clash.set_shader_parameter(side + "_window", Hud.portrait_uniform(int(fighter.ace)))


# A scan may arrive while the two face each other.
func _on_art_changed(code: int) -> void:
	if _fighters.values().any(func(fighter: Dictionary) -> bool: return fighter.get("ace", 0) == code):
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


# The card itself hangs in space behind the screen (showcase.gd).
func _enlarge(code: int) -> void:
	tapped.emit()
	card_shown.emit(code)
	_show(_add_back.bind(gallery))


# --- roguelike ---


func waiting(line: String) -> void:
	_show(func() -> void:
		_shade(DEEP_SHADE)
		_title(line, BLUE, _safe.size.y * 0.42))


## How far the work the player waits for has come, below its line: 0 to 1.
func show_progress(share: float) -> void:
	if not is_instance_valid(_progress) or not _progress.is_inside_tree():
		_progress = ColorRect.new()
		_progress.color = GOLD
		_progress.position = Vector2(_safe.get_center().x - PROGRESS.x / 2, _safe.position.y + _safe.size.y * 0.56)
		add_child(_progress)
	_progress.size = Vector2(PROGRESS.x * share, PROGRESS.y)


## A page of the run. The same page shown again stays where it was scrolled to.
func run_page(screen: Dictionary) -> void:
	var same: bool = _run and is_instance_valid(_run) and _run_title == screen.title
	var scrolled := _run.scrolled() if same else 0
	_run_title = screen.title
	_show(func() -> void:
		_shade(DEEP_SHADE)
		_run = RunScreen.new(_hud, screen, _safe, scrolled, not same)
		_run.tapped.connect(tapped.emit)
		_run.asked.connect(_on_run_asked)
		add_child(_run), not same)


# The run's own page answers everything but the wish for a picture of the player's own, which their duelist then wears.
func _on_run_asked(action: String, value: Variant) -> void:
	if action != PICK_LOOK:
		run_asked.emit(action, value)
		return
	if value.from == CROP:
		_crop_look(value.look, value.worn)
		return
	_keep_picture = func() -> bool:
		var file := OwnLook.keep(value.worn)
		if file:
			_crop_look.call_deferred(file, value.worn)
		return file != ""
	picture_asked.emit(value.from)


# The player chooses which part of their picture everybody sees.
func _crop_look(file: String, worn: Array) -> void:
	_keep_picture = Callable()
	_show(func() -> void:
		_head("CROP YOUR PICTURE", BLUE, func() -> void: run_asked.emit("show", "own-look"))
		var editor := LookEditor.new(_hud, file, _safe.grow_side(SIDE_TOP, -TITLE_HEIGHT - MARGIN))
		editor.saved.connect(func(view: Dictionary) -> void:
			tapped.emit()
			run_asked.emit("own-duelist", {"look": OwnLook.crop(file, view, worn)}))
		add_child(editor))


## A line of news over the page, such as why something was refused.
func say(text: String) -> void:
	var pane := CutPanel.new(GOLD, 12.0)
	pane.size = Vector2(minf(_safe.size.x - MARGIN * 2, 460), 58)
	pane.position = Vector2(_safe.get_center().x - pane.size.x / 2, _safe.position.y + TITLE_HEIGHT)
	pane.mouse_filter = MOUSE_FILTER_IGNORE
	var label := _hud.text_label(text, 16)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.size = pane.size
	pane.add_child(label)
	add_child(pane)
	var tween := pane.create_tween()
	tween.tween_interval(NEWS_TIME)
	tween.tween_property(pane, "modulate:a", 0.0, 0.3)
	tween.tween_callback(pane.queue_free)


# --- settings, pause and result ---


func settings(back: Callable, during_duel := false) -> void:
	_back = back
	_during_duel = during_duel
	_show(_build_settings)


func _build_settings() -> void:
	_head("SETTINGS", BLUE, _back)
	var width := minf(_safe.size.x, 620.0)
	var left := _safe.get_center().x - width / 2
	var top := _safe.position.y + TITLE_HEIGHT + MARGIN * 2
	var row := minf((_safe.end.y - top - MARGIN) / (Settings.CHOICES.size() + 1), 68.0)
	for key: String in Settings.CHOICES:
		var choice: Array = Settings.CHOICES[key]
		var high := minf(row - 10, 48)
		var label := _hud.text_label(choice[0], 16, BLUE.lightened(0.5))
		label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		label.position = Vector2(left, top)
		label.size = Vector2(width * SETTING_NAME, high)
		add_child(label)
		var room := width * (1 - SETTING_NAME)
		var each: float = (room - MARGIN * (choice[1].size() - 1)) / choice[1].size()
		for i in choice[1].size():
			var value: Variant = choice[1][i][1]
			var chosen: bool = Settings.value(key) == value
			var place := Rect2(left + width - room + i * (each + MARGIN), top, each, high)
			var button := _button(choice[1][i][0], GOLD if chosen else BLUE.darkened(0.35), place, _choose.bind(key, value))
			if chosen:
				button.fill_end = GOLD.darkened(0.68)
		top += row
	if not _during_duel:
		var pages := [["Menu pictures", title_pictures], ["Card pictures", card_pictures], ["My music", own_music]]
		var each := (width - MARGIN * (pages.size() - 1)) / pages.size()
		var place := Rect2(left, top + MARGIN, each, minf(row - MARGIN, 48))
		for page: Array in pages:
			_button(page[0], BLUE, place, page[1])
			place.position.x += each + MARGIN


func _choose(key: String, value: Variant) -> void:
	Settings.change(key, value)
	setting_changed.emit(key)
	_show(_build_settings, false)


## The player's own songs in place of the game's music.
func own_music() -> void:
	_show(_build_own_music)


func _build_own_music() -> void:
	_head("MY MUSIC", BLUE, settings.bind(_back))
	var page := MusicPage.new(_hud, _safe.grow_side(SIDE_TOP, -TITLE_HEIGHT - MARGIN))
	page.add_asked.connect(func(piece: String) -> void:
		tapped.emit()
		music_asked.emit(piece))
	page.clear_asked.connect(func(piece: String) -> void:
		tapped.emit()
		OwnMusic.clear(piece)
		music_changed.emit()
		_show(_build_own_music, false))
	add_child(page)


## New songs arrived from the picker, or could not be read.
func take_music(added: int, failed: int) -> void:
	if added:
		music_changed.emit()
	if _build == _build_own_music:
		_show(_build_own_music, false)
	if failed:
		say("%d of the files could not be read." % failed)


## The player's own pictures behind the title.
func title_pictures() -> void:
	_keep_picture = TitlePictures.keep
	_show(_build_title_pictures)


func _build_title_pictures() -> void:
	_head("MENU PICTURES", BLUE, _leave_pictures)
	var page := TitlePage.new(_hud, TitlePictures.all(), _safe.grow_side(SIDE_TOP, -TITLE_HEIGHT - MARGIN))
	page.add_asked.connect(func(from: String) -> void:
		tapped.emit()
		if TitlePictures.is_full():
			say(TitlePage.FULL)
		else:
			picture_asked.emit(from))
	page.remove_asked.connect(func(file: String) -> void:
		tapped.emit()
		TitlePictures.remove(file)
		_show(_build_title_pictures, false))
	page.look_asked.connect(func() -> void:
		_keep_picture = Callable()
		title_asked.emit())
	add_child(page)


# A picture that arrives after this belongs to no page any more.
func _leave_pictures() -> void:
	_keep_picture = Callable()
	settings(_back)


## The player's own artworks: which card gets one.
func card_pictures() -> void:
	_show(func() -> void:
		_head("CARD PICTURES", BLUE, _leave_pictures)
		_picture_cards = PictureCards.new(_hud, _picture_wish, _safe.grow_side(SIDE_TOP, -TITLE_HEIGHT - MARGIN))
		_picture_cards.searched.connect(card_searched.emit)
		_picture_cards.chosen.connect(func(code: int) -> void:
			tapped.emit()
			_edit_picture(code, card_pictures))
		add_child(_picture_cards))


func _edit_picture(code: int, back: Callable) -> void:
	_keep_picture = func() -> bool:
		var kept := CardPictures.keep(code)
		_hud.renew_card(code)
		return kept
	_show(func() -> void:
		_head("CARD PICTURE", BLUE, func() -> void:
			_keep_picture = Callable()
			back.call())
		var editor := PictureEditor.new(_hud, code, _safe.grow_side(SIDE_TOP, -TITLE_HEIGHT - MARGIN))
		editor.tapped.connect(tapped.emit)
		editor.pick_asked.connect(picture_asked.emit)
		editor.changed.connect(func() -> void:
			_hud.renew_card(code)
			_show(_build, false))
		add_child(editor))


## `found`: a picture arrived; otherwise there was none to take.
func take_picture(found: bool) -> void:
	if not _keep_picture.is_valid():
		return
	var kept: bool = found and _keep_picture.call()
	_show(_build, false)
	if not kept:
		say("No picture was found there.")


## A duel of a run can also be left for later.
func pause(in_run: bool) -> void:
	_show(func() -> void:
		_shade()
		_title("PAUSED", BLUE, _safe.size.y * 0.16)
		var rows := [["Resume", GOLD, close], ["Settings", BLUE, settings.bind(pause.bind(in_run), true)]]
		if in_run:
			rows.append(["Save and leave", BLUE, menu_asked.emit])
		rows.append(["Surrender", RED, surrendered.emit])
		_buttons(rows, _below_title()))


## `winner`: 0 the player, 1 the CPU, else nobody. `fighter`: whose artwork is shown. `rows`: the ways on, as _buttons()
## takes them; the ones of a free duel when there are none.
func result(winner: int, fighter: Dictionary, facts: String, rows: Array) -> void:
	_result_is_new = true
	_show(func() -> void:
		var outcome := Outcome.new(_hud, _safe, size, winner, fighter, facts)
		add_child(outcome)
		_buttons(rows if rows else [
			["Rematch", GOLD, rematch_asked.emit], ["Change decks", BLUE, free_duel], ["Main menu", BLUE, menu_asked.emit],
		], outcome.room_for_ways)
		# Only once: not again when the phone is unfolded.
		if _result_is_new:
			_result_is_new = false
			outcome.play(), false)


# The room of _buttons() below a screen's title.
func _below_title() -> Rect2:
	var top := _safe.position.y + _safe.size.y * 0.16 + TITLE_HEIGHT + MARGIN * 3
	return Rect2(_safe.position.x, top, _safe.size.x, _safe.end.y - top)


# A column of buttons in the middle of `room`: [text, colour, action].
func _buttons(rows: Array, room: Rect2) -> void:
	var high := minf(56, room.size.y / rows.size() - MARGIN - 4)
	var button := Vector2(minf(room.size.x * 0.7, 300), high)
	var top := room.position.y
	for row: Array in rows:
		var made := _button(row[0], row[1], Rect2(Vector2(room.get_center().x - button.x / 2, top), button), row[2])
		made.font_size = 20
		made.primary = row[1] == GOLD
		top += button.y + MARGIN + 4
