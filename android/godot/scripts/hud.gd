class_name Hud
extends CanvasLayer
## Everything drawn flat over the table: Life Points, phase button, card panel, questions, summon cut-ins and banners.

signal answered(picks: Variant)
signal command(option: int)
## The player wants to see everything they can activate.
signal effects_tapped
signal paused
signal wants_card(code: int)
## A card's text has come (learn()).
signal learned(code: int)
## A relic's tile was tapped: whose, and the item (campaign-items.js).
signal relic_tapped(player: int, item: Dictionary)

const PICTURES := "card_pictures"
const FONT := preload("res://art/SairaSemiCondensed-SemiBold.woff2")
const HEADLINE_FONT := preload("res://art/SairaSemiCondensed-ExtraBold.woff2")
## How far the letters of headlines lean.
const HEADLINE_LEAN := 0.16
const CUT_IN := preload("res://shaders/cut_in.gdshader")
const SEAL := preload("res://shaders/seal.gdshader")
const SLANT := preload("res://shaders/slant.gdshader")
const BLUE := Color(0.3, 0.72, 1.0)
const RED := Color(1.0, 0.36, 0.42)
const GOLD := Color(1.0, 0.8, 0.38)
const GREEN := Color(0.4, 1.0, 0.65)
const PHASES := {1: "DRAW", 2: "STANDBY", 4: "MAIN 1", 8: "BATTLE", 256: "MAIN 2", 512: "END"}
const ACTION_NAMES := {
	"summon": "Summon", "special": "Special", "pendulum": "Pendulum Summon", "set": "Set",
	"activate": "Activate", "effect": "Effect", "scale": "Pendulum",
	"position": "Turn", "attack": "Attack",
	"battle-phase": "Battle Phase", "main-2": "Main Phase 2", "end-turn": "End Turn",
}
const ACTION_COLORS := {"attack": RED, "activate": GOLD, "effect": GOLD, "scale": GREEN, "special": GREEN, "pendulum": GREEN}
## Where cards to choose from come from, by place.
const ORIGINS := {
	Places.DECK: "DECK", Places.HAND: "HAND", Places.MONSTERS: "FIELD", Places.SPELLS: "FIELD", Places.GRAVE: "GRAVE",
	Places.BANISHED: "BANISHED", Places.EXTRA: "EXTRA DECK", Places.OVERLAY: "MATERIAL",
}
const ORIGIN_COLORS := {
	Places.DECK: GOLD, Places.HAND: GREEN, Places.GRAVE: Color(0.72, 0.55, 1.0), Places.BANISHED: Color(0.72, 0.76, 0.84),
}
const ORIGIN_HEIGHT := 22.0
## The least cards side by side in a sheet to choose from.
const PICKER_COLUMNS := 3
const PHASE_BUTTON := Vector2(104, 46)
const ACTION_WIDTH := 92.0
const ACTION_HEIGHT := 40.0
const ACTION_GAP := 6.0
## A name of more letters gets a button of this width.
const LONG_NAME := 12
const LONG_ACTION := 160.0
## The artwork's window on a card scan, as shares of its width and height.
const ART_WINDOW := Rect2(0.115, 0.185, 0.77, 0.525)
## The same for an Over-Frame card, whose monster reaches beyond that window.
const OVERFRAME_WINDOW := Rect2(0.08, 0.125, 0.84, 0.577)
## The same for a card the player covered with a picture.
const WHOLE_WINDOW := Rect2(0, 0.06, 1, 0.686)
const PLATE := Vector2(232, 62)
const SMALL_PLATE := Vector2(190, 58)
## The seal behind an activated card, by the card's height.
const ACTIVATION_SEAL := 1.35
const NARROW := 560.0
## The height of the relics' row on an upright display.
const RELIC_ROW := RelicBar.TILE + 17.0
## How much taller a question is that names the relic it comes from.
const RELIC_LINE := 26.0
const MENU_BUTTON := Vector2(46, 42)
const MARGIN := 10.0
const FAR_HAND := 56.0 # height of the CPU's hand cards
## How far from the card panel a tapped card's buttons still fit.
const DETAIL_ROOM := 60.0
## How far above a tapped card its buttons reach.
const ACTIONS_ROOM := 78.0
const ABOVE_PANELS := 2
## How far a finger may move and still tap instead of scroll.
const TAP_SLOP := 12.0
## The height of an Over-Frame card or a monster itself in the summoning band, as a share of the band.
const OVERFRAME_BURST := 1.4
## How long a card in the summoning band rests before its monster bursts out.
const BURST_DELAY := 0.34
## The height of that card, as a share of the display, that leaves room for the monster above it.
const BURST_ROOM := 0.76

var art: CardArt
## Small pictures of the same cards, for the deck builder.
var thumbs := CardArt.new(true)
var look: Theme
## The letters of titles and banners.
var headline := FontVariation.new()
var safe := Rect2()
var chain: ChainScene
var _root := Control.new()
var _plates: Array[LifePlate] = []
var _relics: Array[RelicBar] = []
var _phase: CutButton
var _turn_label: Label
# Opens the sheet of everything the player can activate now.
var _effects_button: CutButton
var _effects_offered := false
var _tools: Array[Control] = []
var _question: Control
var _detail: Control
var _detail_code := 0
var _detail_tap := Vector2.INF
var _texts := {}
var _activation: Control
var _phase_options: Array = []
var _stats := {}
var _menu_button: CutButton


func _ready() -> void:
	var theme := Theme.new()
	theme.default_font = FONT
	headline.base_font = HEADLINE_FONT
	headline.variation_transform = Transform2D(Vector2(1, 0), Vector2(HEADLINE_LEAN, 1), Vector2.ZERO)
	art.changed.connect(_on_art_changed)
	thumbs.changed.connect(_on_art_changed.bind(true))
	add_child(thumbs)
	theme.default_font_size = 15
	_root.theme = theme
	look = theme
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_root)
	chain = ChainScene.new(art, headline)
	_root.add_child(chain)
	_plates = [LifePlate.new("YOU", BLUE, false), LifePlate.new("CPU", RED, true)]
	_relics = [RelicBar.new(self, false), RelicBar.new(self, true)]
	for player in 2:
		_relics[player].tapped.connect(func(item: Dictionary) -> void: relic_tapped.emit(player, item))
		_relics[player].all_asked.connect(_show_all_relics.bind(player))
	_phase = CutButton.new("", BLUE)
	_phase.font_size = 17
	_phase.pips = PHASES.size()
	_phase.pressed.connect(_open_phases)
	_turn_label = text_label("", 12, Color(1, 1, 1, 0.7))
	_effects_button = CutButton.new("", GOLD)
	_effects_button.font_size = 15
	_effects_button.visible = false
	_effects_button.size = Vector2(PHASE_BUTTON.x, 38)
	_effects_button.pressed.connect(effects_tapped.emit)
	_menu_button = IconButton.new("menu", BLUE)
	_menu_button.size = MENU_BUTTON
	_menu_button.pressed.connect(paused.emit)
	for node in _duel_parts():
		node.visible = false
		_root.add_child(node)
	_root.add_child(_effects_button)


func text_label(text: String, size: int, color := Color.WHITE) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return label


## The same for CardArt.portrait().
static func portrait_uniform(code: int) -> Vector4:
	return Vector4(0, 0, 1, 1) if CardArt.has_hero(code) else window_uniform(code)


static func window_of(code: int) -> Rect2:
	var own := CardPictures.of(code)
	if own:
		return WHOLE_WINDOW if own.style == CardPictures.WHOLE else CardPictures.window(own)
	return OVERFRAME_WINDOW if CardArt.is_overframe(code) else ART_WINDOW


## window_of() as the shaders want it.
static func window_uniform(code: int) -> Vector4:
	var window := window_of(code)
	return Vector4(window.position.x, window.position.y, window.size.x, window.size.y)


func card_picture(code: int, small := false) -> TextureRect:
	var picture := TextureRect.new()
	picture.texture = (thumbs if small else art).texture(code)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	picture.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	follow(picture, code, false)
	picture.set_meta("small", small)
	if not small:
		picture.material = Finish.flat(code)
	return picture


## A card shown large: its monster steps out of the frame when there is a clean cut-out of it.
func large_card(code: int, width: float) -> Control:
	if CardArt.can_break_out(code):
		var living := LivingCard.new(self, code, width)
		living.step_out(LivingCard.GROWN)
		return living
	var picture := card_picture(code)
	picture.size = Vector2(width, width * Places.CARD.y)
	return picture


## Keeps a picture up to date when its scan arrives late.
func follow(picture: TextureRect, code: int, cropped: bool) -> void:
	picture.set_meta("code", code)
	picture.set_meta("cropped", cropped)
	picture.add_to_group(PICTURES)


## Shows a card anew after its own artwork changed.
func renew_card(code: int) -> void:
	art.renew(code)
	thumbs.renew(code)


func _on_art_changed(code: int, small := false) -> void:
	for picture: TextureRect in get_tree().get_nodes_in_group(PICTURES):
		if picture.get_meta("code") == code and picture.get_meta("small", false) == small:
			picture.texture = artwork(code) if picture.get_meta("cropped") else (thumbs if small else art).texture(code)
			if picture.material is ShaderMaterial and picture.material.shader == Finish.FLAT:
				Finish.dress(picture.material, code)


func artwork(code: int) -> AtlasTexture:
	var texture := art.texture(code)
	var crop := AtlasTexture.new()
	crop.atlas = texture
	var size := texture.get_size()
	crop.region = Rect2(window_of(code).position * size, window_of(code).size * size)
	return crop


# --- layout ---


func layout(area: Rect2) -> void:
	safe = area
	var tall := safe.size.y > safe.size.x
	var plate := PLATE if safe.size.x > NARROW else SMALL_PLATE
	_plates[0].size = plate
	_plates[1].size = plate
	_plates[1].position = Vector2(safe.end.x - plate.x, safe.position.y)
	_plates[0].position = Vector2(safe.position.x, safe.end.y - plate.y)
	_menu_button.position = safe.position
	_phase.size = PHASE_BUTTON
	_phase.position = Vector2(safe.end.x - _phase.size.x, safe.end.y - _phase.size.y)
	if tall:
		# The hand needs the whole width: the plate and the phase button move above it.
		_plates[0].position.y -= hand_room() + MARGIN
		_phase.position.y -= hand_room() + MARGIN
	_turn_label.position = _phase.position - Vector2(-4, 19)
	_effects_button.position = Vector2(safe.end.x, _turn_label.position.y - 4) - _effects_button.size
	_place_relics(tall)
	if _question:
		_place_question()


# The player's relics stand in a row above the plate on an upright display, else in a column; the CPU's below its plate.
func _place_relics(tall: bool) -> void:
	var own := _plates[0].get_rect()
	if tall:
		_relics[0].place(own.position - Vector2(0, RELIC_ROW - RelicBar.GAP), safe.size.x, true, 1)
	else:
		var bottom := own.position.y - MARGIN
		_relics[0].place(Vector2(own.position.x, bottom), bottom - _menu_button.get_rect().end.y - MARGIN, false, -1)
	var foe := _plates[1].get_rect()
	_relics[1].place(Vector2(foe.end.x, foe.end.y + RelicBar.GAP), foe.size.x, true, -1)


## How high the player's hand is, in points.
func hand_room() -> float:
	return clampf(safe.size.y * 0.2, 92.0, 150.0)


## Where the CPU's hand goes: between the menu button and its plate.
func far_hand_area() -> Rect2:
	var gap := _plates[1].position.x - _menu_button.get_rect().end.x - 2 * MARGIN
	var width := minf(gap, safe.size.x * 0.4)
	var middle := safe.get_center().x if safe.size.x > NARROW else _menu_button.get_rect().end.x + MARGIN + gap / 2
	return Rect2(middle - width / 2, safe.position.y, width, FAR_HAND)


## Where the camera may put the field.
func field_area() -> Rect2:
	var tall := safe.size.y > safe.size.x
	var top := safe.position.y + (72.0 if tall else FAR_HAND + MARGIN)
	var bottom := safe.end.y - hand_room() * (1.0 if tall else 0.92) - (PLATE.y + MARGIN if tall else 0.0)
	if tall and _relics[0].relics:
		bottom -= RELIC_ROW
	return Rect2(safe.position.x, top, safe.size.x, bottom - top)


# --- the duel's numbers ---


func _duel_parts() -> Array[Control]:
	return [_relics[0], _relics[1], _plates[0], _plates[1], _phase, _turn_label, _menu_button]


func _show_duel(shown: bool) -> void:
	for node in _duel_parts():
		node.visible = shown


func end_duel() -> void:
	_show_duel(false)
	end_activation()


func start_duel() -> void:
	_show_duel(true)


## Shows whose decks these are: {title, ace or picture} of the player's and the CPU's.
func show_fighters(own: Dictionary, foe: Dictionary) -> void:
	_plates[1].title = foe.title
	for i in 2:
		_plates[i].show_portrait(self, [own, foe][i])
		_plates[i].start_life([own, foe][i].get("life", LifePlate.START))
		_relics[i].show_relics([own, foe][i].get("relics", []))


func plate_centre(player: int) -> Vector2:
	return _plates[player].get_rect().get_center()


func sync(state: Dictionary) -> void:
	for player in 2:
		_plates[player].set_life(state.lp[player])
	_turn_label.text = "TURN %d" % state.turn
	show_phase(int(state.phase))
	_phase.rim = BLUE if state.player == 0 else RED


func show_phase(phase: int) -> void:
	# The Battle Phase has several steps (8 to 128).
	_phase.text = PHASES.get(phase, "BATTLE" if phase < 256 else "")
	_phase.lit = PHASES.values().find(_phase.text) + 1


# --- relics ---


## The player's relics that can be used now, by key.
func offer_relics(keys: Array) -> void:
	_relics[0].offer(keys)


func relic_acts(player: int, key: String) -> void:
	_relics[player].act(key)


## A relic of either side as an item (campaign-items.js), or empty.
func relic(key: String) -> Dictionary:
	for bar in _relics:
		for item: Dictionary in bar.relics:
			if item.id == key:
				return item
	return {}


## A closer look at a relic; `sent` hears of the option the player takes there.
func show_relic(item: Dictionary, sent: Callable) -> void:
	var sheet := RunSheet.new(self, item, safe, RunCell.RELIC)
	sheet.z_index = ABOVE_PANELS
	sheet.sent.connect(sent)
	_root.add_child(sheet)
	_tools.append(sheet)


func _show_all_relics(player: int) -> void:
	clear_tools()
	var sheet := RelicSheet.new(self, _relics[player].relics, safe)
	sheet.z_index = ABOVE_PANELS
	sheet.tapped.connect(func(item: Dictionary) -> void: relic_tapped.emit(player, item))
	_root.add_child(sheet)
	_tools.append(sheet)


# --- the field's numbers ---


## ATK and DEF under the monsters: `stats` maps a place to {text, at, color}.
func show_stats(stats: Dictionary) -> void:
	# Neighbouring zones are too close for one line there.
	var narrow := safe.size.x < NARROW
	for key: String in _stats.keys():
		if not stats.has(key):
			_stats[key].queue_free()
			_stats.erase(key)
	for key: String in stats:
		if not _stats.has(key):
			var label := text_label("", 14)
			label.add_theme_constant_override("line_spacing", -2)
			label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			label.add_theme_constant_override("outline_size", 5)
			label.add_theme_color_override("font_outline_color", Color(0.01, 0.02, 0.05, 0.95))
			label.size = Vector2(110, 18)
			_root.add_child(label)
			_root.move_child(label, 0)
			_stats[key] = label
		_stats[key].text = stats[key].text.replace(" / ", "\n") if narrow else stats[key].text
		_stats[key].position = stats[key].at - Vector2(55, 10)


## The share of a player's Life Points that is gone, once `more` are lost too.
func life_lost(player: int, more := 0.0) -> float:
	return _plates[player].lost(more)


func life_change(player: int, amount: int) -> void:
	var plate := _plates[player]
	var label := text_label("%+d" % amount, 34, GREEN if amount > 0 else Color(1.0, 0.45, 0.35))
	label.add_theme_constant_override("outline_size", 8)
	label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	_root.add_child(label)
	label.reset_size()
	label.pivot_offset = label.size / 2
	var toward := -1.0 if player == 0 else 1.0
	label.position = plate.position + Vector2((plate.size.x - label.size.x) / 2, plate.size.y * toward * 0.95)
	label.scale = Vector2.ONE * 1.9
	var tween := label.create_tween()
	tween.tween_property(label, "scale", Vector2.ONE, 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_interval(0.7)
	tween.tween_property(label, "modulate:a", 0.0, 0.3)
	tween.tween_callback(label.queue_free)


# --- banners ---


func _banner(text: String, color: Color, size: int, time: float) -> void:
	var band := ColorRect.new()
	var view := _root.size
	band.size = Vector2(view.x, size * 2.0)
	band.position = Vector2(0, view.y * 0.44 - size)
	band.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var material := ShaderMaterial.new()
	material.shader = CUT_IN
	material.set_shader_parameter("tint", color)
	band.material = material
	_root.add_child(band)
	var label := text_label(text, size)
	label.add_theme_font_override("font", headline)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.size = band.size
	band.add_child(label)
	label.position.x = -view.x * 0.3
	label.modulate.a = 0
	var tween := band.create_tween()
	tween.tween_method(func(v: float) -> void: material.set_shader_parameter("open", v), 0.0, 1.0, 0.16)
	tween.parallel().tween_property(label, "position:x", 0.0, 0.24).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.parallel().tween_property(label, "modulate:a", 1.0, 0.15)
	tween.tween_interval(time)
	tween.tween_property(band, "modulate:a", 0.0, 0.2)
	tween.tween_callback(band.queue_free)


func turn_banner(own: bool) -> void:
	_banner("YOUR TURN" if own else "OPPONENT'S TURN", BLUE if own else RED, 42, 0.45)


func note(text: String, color: Color) -> void:
	_banner(text, color, 30, 0.5)


## An ace monster's entrance: its artwork sweeps across a band of speed lines with its name.
func cut_in(code: int, title: String, color: Color, time: float, from_right: bool) -> void:
	var view := _root.size
	var band := ColorRect.new()
	band.mouse_filter = Control.MOUSE_FILTER_IGNORE
	band.size = Vector2(view.x, minf(view.y * 0.62, view.x * 0.8))
	band.position.y = (view.y - band.size.y) / 2
	var material := ShaderMaterial.new()
	material.shader = CUT_IN
	material.set_shader_parameter("tint", color)
	band.material = material
	_root.add_child(band)
	var picture := _entering(code, band.size.y)
	var overhang := picture.size.x * (LivingCard.OVERHANG if picture is LivingCard else 0.0)
	picture.position.y = (band.size.y - picture.size.y) / 2 + overhang / 2
	band.add_child(picture)
	var label := text_label(title.to_upper(), int(clampf(view.x / 24.0, 20, 40)))
	label.add_theme_font_override("font", headline)
	label.add_theme_constant_override("outline_size", 10)
	label.add_theme_color_override("font_outline_color", Color(color.darkened(0.75), 0.95))
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.size = Vector2(view.x * 0.5, band.size.y)
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	band.add_child(label)
	var rest := view.x * 0.06 + overhang
	var text_rest := rest + picture.size.x * 0.92 + overhang * 2
	label.size.x = minf(label.size.x, view.x - text_rest - 2 * MARGIN)
	if from_right:
		rest = view.x * 0.94 - picture.size.x - overhang
		text_rest = rest - label.size.x + picture.size.x * 0.08 - overhang * 2
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	if view.y > view.x:
		# Upright there is no room beside the picture: the name goes below it.
		rest = (view.x - picture.size.x) / 2
		text_rest = MARGIN
		label.size = Vector2(view.x - 2 * MARGIN, 0)
		label.position.y = maxf(band.size.y, picture.position.y + picture.size.y) + MARGIN
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var off := view.x * (1.0 if from_right else -1.0)
	picture.position.x = rest + off
	label.position.x = text_rest - off
	var tween := band.create_tween()
	tween.tween_method(func(v: float) -> void: material.set_shader_parameter("open", v), 0.0, 1.0, 0.18)
	tween.parallel().tween_property(picture, "position:x", rest, 0.34).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.parallel().tween_property(label, "position:x", text_rest, 0.4).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.tween_property(picture, "position:x", rest - off * 0.03, time - 0.62)
	tween.tween_method(func(v: float) -> void: material.set_shader_parameter("open", v), 1.0, 0.0, 0.2)
	tween.parallel().tween_property(picture, "modulate:a", 0.0, 0.14)
	tween.parallel().tween_property(label, "modulate:a", 0.0, 0.14)
	tween.tween_callback(band.queue_free)


# What sweeps across the band: a card that breaks its frame, the monster itself, or else its artwork.
func _entering(code: int, band_height: float) -> Control:
	if CardArt.is_overframe(code):
		return _overframe_card(code, band_height)
	if CardArt.can_break_out(code):
		return _breaking_out(code, band_height)
	if not CardArt.has_hero(code):
		return _slanted_artwork(code, band_height)
	var picture := TextureRect.new()
	picture.texture = CardArt.hero(code)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.size = Vector2.ONE * minf(band_height * OVERFRAME_BURST, safe.size.y)
	return picture


# The card slides in whole, then the monster bursts out of it.
func _breaking_out(code: int, band_height: float) -> LivingCard:
	var height := minf(band_height * OVERFRAME_BURST, safe.size.y * BURST_ROOM)
	var card := LivingCard.new(self, code, height * Places.CARD.x / Places.CARD.y)
	card.step_out(LivingCard.BURST, BURST_DELAY)
	return card


func _slanted_artwork(code: int, band_height: float) -> TextureRect:
	var picture := TextureRect.new()
	picture.texture = artwork(code)
	follow(picture, code, true)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var slant := ShaderMaterial.new()
	slant.shader = SLANT
	picture.material = slant
	var height := band_height * 0.94
	picture.size = Vector2(height * 1.05, height)
	return picture


# A card whose artwork breaks its frame is shown whole and bursts out of the band as well.
func _overframe_card(code: int, band_height: float) -> TextureRect:
	var picture := card_picture(code)
	var height := minf(band_height * OVERFRAME_BURST, safe.size.y)
	picture.size = Vector2(height * Places.CARD.x / Places.CARD.y, height)
	return picture


## The card being activated, large at its owner's side with its chain number.
func activation(code: int, title: String, size: int, foe: bool, color: Color) -> void:
	end_activation()
	_activation = Control.new()
	_activation.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var height := minf(safe.size.y * 0.42, 280.0)
	var picture := large_card(code, height / Places.CARD.y)
	picture.pivot_offset = picture.size / 2
	picture.scale.x = 0.0
	_activation.add_child(seal(picture.size / 2, height * ACTIVATION_SEAL, color, 6.0))
	_activation.add_child(picture)
	var label := text_label(title if size == 1 else "CHAIN %d · %s" % [size, title], 15, color.lightened(0.35))
	label.size = Vector2(picture.size.x, 40)
	label.position.y = height + 5
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_activation.add_child(label)
	_root.add_child(_activation)
	var x := safe.end.x - picture.size.x - 16 if foe else safe.position.x + 16
	_activation.position = Vector2(x + (60.0 if foe else -60.0), safe.get_center().y - height * 0.62)
	_activation.modulate.a = 0
	var tween := _activation.create_tween().set_parallel()
	tween.tween_property(_activation, "position:x", x, 0.22).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.tween_property(_activation, "modulate:a", 1.0, 0.12)
	tween.tween_property(picture, "scale:x", 1.0, 0.24).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


## The turning seal as an ornament around `centre`.
func seal(centre: Vector2, size: float, color: Color, points: float) -> ColorRect:
	var ornament := ColorRect.new()
	ornament.size = Vector2.ONE * size
	ornament.position = centre - ornament.size / 2
	ornament.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var material := ShaderMaterial.new()
	material.shader = SEAL
	material.set_shader_parameter("tint", color)
	material.set_shader_parameter("points", points)
	ornament.material = material
	return ornament


func end_activation() -> void:
	if not _activation:
		return
	var old := _activation
	_activation = null
	var tween := old.create_tween()
	tween.tween_property(old, "modulate:a", 0.0, 0.18)
	tween.tween_callback(old.queue_free)


# --- the card panel ---


func learn(message: Dictionary) -> void:
	_texts[int(message.code)] = message
	learned.emit(int(message.code))
	if int(message.code) == _detail_code:
		show_card(_detail_code, _detail_tap)


## A card's {name, kind, atk, def, text}; empty when it has yet to come (`learned`).
func card_text(code: int) -> Dictionary:
	if not _texts.has(code):
		wants_card.emit(code)
	return _texts.get(code, {})


## card_text() as rich text.
static func card_words(info: Dictionary) -> String:
	var numbers := ""
	if info.atk != null:
		numbers = "\n[color=#ffd37a]ATK %d   DEF %d[/color]" % [info.atk, info.def if info.def != null else 0]
	var rarity := Finish.rarity(int(info.code))
	if rarity:
		rarity = "[color=#%s]%s[/color]  " % [CardFacts.COLORS[rarity].to_html(false), rarity]
	return "[font_size=17]%s[/font_size]\n%s[color=#8fd0ff]%s[/color]%s\n\n%s" % [info.name, rarity, info.kind, numbers, info.text]


## A card's picture, kind and text at the side of the display, away from the finger at `tapped`.
func show_card(code: int, tapped := Vector2.INF) -> void:
	hide_card()
	_detail_tap = tapped
	if code == 0:
		return
	_detail_code = code
	var info := card_text(code)
	if info.is_empty():
		return
	var tall := safe.size.y > safe.size.x
	var panel := CutPanel.new(Color(BLUE, 0.8), 14.0)
	panel.size = Vector2(minf(safe.size.x - 90, 480), 168) if tall else Vector2(236, safe.size.y - PLATE.y - MARGIN * 3)
	panel.position = safe.position + Vector2(0, PLATE.y + 4 if tall else 0.0)
	var room := panel.get_rect().grow_individual(0, 0, DETAIL_ROOM, DETAIL_ROOM)
	var below := _plates[0].position.y - panel.size.y - MARGIN
	if tall and tapped.y < below - ACTIONS_ROOM / 2:
		panel.position.y = below
	elif tall:
		panel.position.y = clampf(tapped.y - ACTIONS_ROOM - panel.size.y, safe.position.y, panel.position.y)
	elif room.has_point(tapped):
		panel.position = Vector2(safe.end.x - panel.size.x, safe.position.y + PLATE.y + MARGIN)
		panel.size.y = _turn_label.position.y - MARGIN - panel.position.y
	var width := 104.0 if tall else 150.0
	var picture := large_card(code, width)
	picture.position = Vector2(8, 8) if tall else Vector2((panel.size.x - width) / 2, 10)
	panel.add_child(picture)
	var text := RichTextLabel.new()
	text.bbcode_enabled = true
	text.add_theme_font_size_override("normal_font_size", 12)
	text.add_theme_font_size_override("bold_font_size", 16)
	text.text = card_words(info)
	var left := width + 16 if tall else 10.0
	var top := 8.0 if tall else picture.size.y + 18
	text.position = Vector2(left, top)
	text.size = panel.size - Vector2(left + 8, top + 8)
	panel.add_child(text)
	_detail = panel
	_root.add_child(panel)
	# Taps go to the last child: the panel must not take those meant for a button drawn over it.
	for tool in _tools:
		if is_instance_valid(tool):
			tool.move_to_front()


func hide_card() -> void:
	_detail_code = 0
	if _detail:
		_detail.queue_free()
		_detail = null


func covers(point: Vector2) -> bool:
	return _detail != null and _detail.get_rect().has_point(point)


# --- what the player can do ---


func clear_tools() -> void:
	for tool in _tools:
		# A closer look at a relic closes itself.
		if is_instance_valid(tool):
			tool.queue_free()
	_tools.clear()
	_effects_button.visible = _effects_offered


## The button that answers without a card: cards chosen one at a time are done with it.
static func cancel_name(ask: Dictionary) -> String:
	return "Done" if ask.get("finish") else "Cancel"


## Buttons over a tapped card. `options` are [option index, action] pairs.
func show_actions(options: Array, at: Vector2) -> void:
	clear_tools()
	var names := options.map(func(option: Array) -> String: return ACTION_NAMES[option[1]])
	# On a narrow display the buttons of a card with many options are smaller.
	var room := (safe.size.x - 8) / options.size() - ACTION_GAP
	var widths := names.map(func(title: String) -> float: return LONG_ACTION if title.length() > LONG_NAME else minf(ACTION_WIDTH, room))
	var total: float = widths.reduce(func(sum: float, width: float) -> float: return sum + width + ACTION_GAP, -ACTION_GAP)
	var x := clampf(at.x - total / 2, safe.position.x + 4, safe.end.x - total - 4)
	for i in options.size():
		var option: Array = options[i]
		var size := Vector2(widths[i], ACTION_HEIGHT)
		# Two effects of one card: "Effect 1" and "Effect 2".
		var title: String = names[i]
		if names.count(title) > 1:
			title += " %d" % (names.slice(0, i).count(title) + 1)
		var button := CutButton.new(title, ACTION_COLORS.get(option[1], BLUE))
		button.size = size
		button.position = Vector2(x, maxf(at.y - size.y - 6, safe.position.y))
		button.pressed.connect(func() -> void: command.emit(option[0]))
		x += size.x + 6
		button.pivot_offset = size / 2
		button.scale = Vector2.ONE * 0.7
		button.create_tween().tween_property(button, "scale", Vector2.ONE, 0.14).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		button.z_index = ABOVE_PANELS
		_root.add_child(button)
		_tools.append(button)


## The phases the player can move to: [option index, action] pairs; empty when it is not their move.
func offer_phases(options: Array) -> void:
	_phase_options = options
	_phase.fill_end = Color(0.08, 0.25, 0.5, 0.95) if options else Color(0.05, 0.08, 0.15, 0.92)
	_phase.queue_redraw()


## A button for the sheet of all `count` effects the player can use now; none when there are too few to choose from.
func offer_effects(count: int) -> void:
	_effects_offered = count > 1
	_effects_button.text = "EFFECTS  %d" % count
	_effects_button.visible = _effects_offered


func _open_phases() -> void:
	clear_tools()
	# The phases stand in its place.
	_effects_button.visible = false
	var size := Vector2(150, 44)
	for i in _phase_options.size():
		var option: Array = _phase_options[i]
		var button := CutButton.new(ACTION_NAMES[option[1]], GOLD if option[1] == "battle-phase" else BLUE)
		button.size = size
		button.position = Vector2(safe.end.x - size.x, _phase.position.y - 26 - (size.y + 6) * (_phase_options.size() - i))
		button.pressed.connect(func() -> void: command.emit(option[0]))
		button.z_index = ABOVE_PANELS
		_root.add_child(button)
		_tools.append(button)


# --- questions ---


func close_question() -> void:
	if _question:
		_question.queue_free()
		_question = null


## A line at the top of the field with a question that is answered on the table, and buttons beside it.
func ask_on_table(title: String, buttons: Array, over_hand: bool) -> void:
	close_question()
	var bar := CutPanel.new(Color(GOLD, 0.85), 10.0)
	bar.set_meta("over_hand", over_hand)
	var label := text_label(title, 15)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	var width := minf(safe.size.x - 20, 440)
	var room := width - 24 - buttons.size() * 96
	bar.size = Vector2(width, 50)
	label.position = Vector2(14, 0)
	label.size = Vector2(room, 50)
	bar.add_child(label)
	for i in buttons.size():
		var button := CutButton.new(buttons[i][0], buttons[i][2])
		button.size = Vector2(88, 38)
		button.position = Vector2(width - 94 * (buttons.size() - i) - 4, 6)
		button.pressed.connect(buttons[i][1])
		bar.add_child(button)
	_question = bar
	_root.add_child(bar)
	_place_question()


func _place_question() -> void:
	var middle := safe.get_center()
	_question.position = middle - _question.size / 2
	if _question.has_meta("over_hand"):
		# Below the field; above the hand when the answer may be in it.
		_question.position.y = safe.end.y - _question.size.y
		if _question.get_meta("over_hand") == false:
			_question.position.y -= hand_room()


func _sheet(title: String, size: Vector2, heading := 48.0) -> CutPanel:
	close_question()
	var sheet := CutPanel.new(Color(BLUE, 0.9), 18.0)
	sheet.fill = Color(0.02, 0.03, 0.065, 0.96)
	sheet.mouse_filter = Control.MOUSE_FILTER_STOP
	sheet.size = size
	var label := text_label(title, 17)
	label.size = Vector2(size.x - 28, heading)
	label.position = Vector2(14, 6)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sheet.add_child(label)
	_question = sheet
	_root.add_child(sheet)
	_place_question()
	return sheet


## Whether to activate a card now: why the game asks, and what each card would do.
func ask_chain(ask: Dictionary) -> void:
	close_question()
	_question = ChainSheet.new(self, ask, safe)
	_question.chosen.connect(answered.emit)
	_root.add_child(_question)


## Shows what effects do before one is used, with a way back.
func ask_effects(options: Array) -> void:
	ask_chain({"why": "", "whyFoe": false, "options": options, "cancel": true, "back": true})


## A few plain answers under each other, or side by side when there are two.
func ask_buttons(ask: Dictionary) -> void:
	var options: Array = ask.options
	var pair := options.size() == 2
	var width := minf(safe.size.x - 24, 430)
	var rows := 1 if pair else options.size()
	var asking := relic(ask.get("relic", ""))
	var top := 58.0 + (RELIC_LINE if asking else 0.0)
	var height := minf(top + 16 + rows * 50, safe.size.y - 20)
	var sheet := _sheet("%s\n%s" % [asking.name, ask.title] if asking else ask.title, Vector2(width, height), top - 10)
	var scroll := ScrollContainer.new()
	scroll.position = Vector2(14, top)
	scroll.size = Vector2(width - 28, height - top - 12)
	var box: BoxContainer = HBoxContainer.new() if pair else VBoxContainer.new()
	box.add_theme_constant_override("separation", 8)
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(box)
	for i in options.size():
		var button := CutButton.new(options[i].label, GOLD if i == 0 and pair else BLUE)
		button.font_size = 14
		button.custom_minimum_size = Vector2(0, 42)
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		button.pressed.connect(func() -> void: answered.emit([i]))
		box.add_child(button)
	sheet.add_child(scroll)


## Attack or Defense Position, shown as the card would lie.
func ask_position(ask: Dictionary) -> void:
	var options: Array = ask.options
	var cell := 128.0
	var sheet := _sheet(ask.title, Vector2(cell * options.size() + 32, 232))
	for i in options.size():
		var pos := int(options[i].pos)
		var holder := Control.new()
		holder.position = Vector2(16 + cell * i, 58)
		holder.size = Vector2(cell, 164)
		var picture := card_picture(int(options[i].code) if pos & Places.FACE_UP else 0)
		picture.size = Vector2(82, 120)
		picture.position = Vector2((cell - 82) / 2, 2)
		picture.pivot_offset = picture.size / 2
		if pos & Places.DEFENSE:
			picture.rotation = PI / 2
		holder.add_child(picture)
		var label := text_label(options[i].label, 12)
		label.size = Vector2(cell, 20)
		label.position.y = 132
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		holder.add_child(label)
		on_tap(holder, func() -> void: answered.emit([i]))
		sheet.add_child(holder)


func on_tap(control: Control, action: Callable) -> void:
	control.gui_input.connect(func(event: InputEvent) -> void:
		if not event is InputEventMouseButton or event.button_index != MOUSE_BUTTON_LEFT:
			return
		if event.pressed:
			control.set_meta("pressed", event.global_position)
		elif control.get_meta("pressed", Vector2.INF).distance_to(event.global_position) < TAP_SLOP:
			action.call())


## Where a card to choose comes from, on a band across its foot: cards of the hand, the Deck and the field stand side
## by side.
func add_origin(picture: Control, at: Dictionary, room: Vector2) -> void:
	var place := int(at.l)
	var origin: String = ORIGINS.get(Places.OVERLAY if place & Places.OVERLAY else place, "")
	if not origin:
		return
	var foe := int(at.p) != 0
	var color: Color = RED if foe else ORIGIN_COLORS.get(place, BLUE)
	var band := ColorRect.new()
	band.color = Color(color.darkened(0.72), 0.94)
	band.position = Vector2(0, room.y - ORIGIN_HEIGHT)
	band.size = Vector2(room.x, ORIGIN_HEIGHT)
	band.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var edge := ColorRect.new()
	edge.color = color
	edge.size = Vector2(room.x, 2)
	edge.mouse_filter = Control.MOUSE_FILTER_IGNORE
	band.add_child(edge)
	var word := text_label("FOE'S " + origin if foe else origin, 12, color.lightened(0.45))
	word.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	word.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	word.size = band.size
	band.add_child(word)
	picture.add_child(band)


## Cards that are not all on the table (Deck, Graveyard ...), in a grid.
func ask_cards(ask: Dictionary) -> void:
	var options: Array = ask.options
	var cell := Vector2(96, 140)
	var width := safe.size.x - 24
	var columns := clampi(int((width - 36) / (cell.x + 8)), PICKER_COLUMNS, maxi(options.size(), 4))
	# On a narrow display the cards are a little smaller.
	cell *= minf(1.0, ((width - 36) / columns - 8) / cell.x)
	var rows := ceili(options.size() / float(columns))
	width = columns * (cell.x + 8) + 36
	var height := minf(124 + rows * (cell.y + 8), safe.size.y - 20)
	var sheet := _sheet(ask.title, Vector2(width, height))
	var scroll := ScrollContainer.new()
	scroll.position = Vector2(18, 58)
	scroll.size = Vector2(width - 28, height - 118)
	var grid := GridContainer.new()
	grid.columns = columns
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	scroll.add_child(grid)
	sheet.add_child(scroll)
	var picks: Array[int] = []
	var confirm := CutButton.new("OK", GOLD)
	var refresh := func() -> void:
		confirm.modulate.a = 1.0 if picks.size() >= ask.min else 0.35
	for i in options.size():
		var picture := card_picture(int(options[i].code))
		picture.custom_minimum_size = cell
		picture.mouse_filter = Control.MOUSE_FILTER_PASS
		if options[i].has("at"):
			add_origin(picture, options[i].at, cell)
		if options[i].get("on", false):
			picture.modulate = Color(1.0, 0.85, 0.5)
		on_tap(picture, func() -> void:
			show_card(int(options[i].code))
			if i in picks:
				picks.erase(i)
			else:
				if picks.size() >= ask.max:
					var dropped: int = picks.pop_front()
					grid.get_child(dropped).modulate = Color.WHITE
				picks.append(i)
			picture.modulate = Color(0.55, 0.9, 1.0) if i in picks else Color.WHITE
			refresh.call())
		grid.add_child(picture)
	confirm.size = Vector2(120, 42)
	confirm.position = Vector2(width / 2 - (126 if ask.cancel else 60), height - 52)
	confirm.pressed.connect(func() -> void:
		if picks.size() >= ask.min:
			answered.emit(picks))
	sheet.add_child(confirm)
	if ask.cancel:
		var cancel := CutButton.new(cancel_name(ask), BLUE)
		cancel.size = Vector2(120, 42)
		cancel.position = Vector2(width / 2 + 6, height - 52)
		cancel.pressed.connect(func() -> void: answered.emit(null))
		sheet.add_child(cancel)
	refresh.call()
