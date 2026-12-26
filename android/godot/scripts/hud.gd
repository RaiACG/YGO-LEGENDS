class_name Hud
extends CanvasLayer
## Everything drawn flat over the table: Life Points, phase button, card panel, questions, summon cut-ins and banners.

signal answered(picks: Variant)
signal command(option: int)
## The player wants to see everything they can activate.
signal effects_tapped
## The player wants to be asked more or less often whether to activate a card.
signal asking_tapped
signal paused
signal wants_card(code: int)
## A card's text has come (learn()).
signal learned(code: int)
## A relic's tile was tapped: whose, and the item (campaign-items.js).
signal relic_tapped(player: int, item: Dictionary)

const PICTURES := "card_pictures"
const FONT := preload("res://art/SairaSemiCondensed-SemiBold.woff2")
const GRAND_FONT := preload("res://art/Cinzel.woff2")
const GRAND_WEIGHT := 900
const HEADLINE_FONT := preload("res://art/SairaSemiCondensed-ExtraBold.woff2")
## How far the letters of headlines lean.
const HEADLINE_LEAN := 0.16
const SPOTLIGHT := preload("res://shaders/spotlight.gdshader")
const SEAL := preload("res://shaders/seal.gdshader")
const BLUE := Color(0.3, 0.72, 1.0)
const RED := Color(1.0, 0.36, 0.42)
const GOLD := Color(1.0, 0.8, 0.38)
const GREEN := Color(0.4, 1.0, 0.65)
const PHASES := {1: "DRAW", 2: "STANDBY", 4: "MAIN 1", 8: "BATTLE", 256: "MAIN 2", 512: "END"}
const PHASE_NAMES := {
	1: "DRAW PHASE", 2: "STANDBY PHASE", 4: "MAIN PHASE 1", 8: "BATTLE PHASE", 256: "MAIN PHASE 2", 512: "END PHASE",
}
const BLUE_BAND := Color(0.2, 0.42, 1.0)
const RED_BAND := Color(0.95, 0.12, 0.24)
const TURN_LETTERS := 50
const PHASE_LETTERS := 34
const LIFE_FILL_TIME := 1.0
## The letters of CHAIN and RESOLVE: at most this large, or this share of the display's width.
const WORD_LETTERS := 104.0
const WORD_SHARE := 0.15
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
const CONFIRM := "OK"
const ORIGIN_HEIGHT := 22.0
## The least cards side by side in a sheet to choose from.
const PICKER_COLUMNS := 3
const PHASE_BUTTON := Vector2(104, 46)
const ACTION_WIDTH := 92.0
const ACTION_HEIGHT := 40.0
const ACTION_GAP := 6.0
const EXTRA_HEIGHT := 34.0
## A name of more letters gets a button of this width.
const LONG_NAME := 12
const LONG_ACTION := 160.0
## The artwork's window on a card scan, as shares of its width and height.
const ART_WINDOW := Rect2(0.115, 0.185, 0.77, 0.525)
## The wider and lower one of a Pendulum Monster, whose text begins right below it.
const WIDE_WINDOW := Rect2(0.07, 0.185, 0.86, 0.43)
## The same for an Over-Frame card, whose monster reaches beyond that window.
const OVERFRAME_WINDOW := Rect2(0.08, 0.125, 0.84, 0.577)
## The same for a card the player covered with a picture.
const WHOLE_WINDOW := Rect2(0, 0.06, 1, 0.686)
const PLATE := Vector2(232, 62)
const SMALL_PLATE := Vector2(190, 58)
## The seal behind an activated card, by the card's height.
const ACTIVATION_SEAL := 1.35
## Its height on an upright display, as a share of it.
const ACTIVATION_TALL := 0.27
## The strip that tells what an activated card does.
const EFFECT_WIDTH := 430.0
const EFFECT_LINES := 3
const EFFECT_LETTERS := 14
const SPOT_TIME := 0.16
const MOST_LIT := 6 # as in the shader
const NARROW := 560.0
## News over the field (tell): about how wide a letter is, how long it stays, and how far down it stands.
const NEWS_WIDTH := 520.0
const NEWS_LINE := 21.0
const NEWS_LETTER := 7.8
const NEWS_TIME := 7.0
const NEWS_TOP := 96.0
## The height of the relics' row on an upright display.
const RELIC_ROW := RelicBar.TILE + 17.0
## How much taller a question is that names the relic it comes from.
const RELIC_LINE := 26.0
const MENU_BUTTON := Vector2(46, 42)
const NOWHERE := Vector2.INF
const ASKING_BUTTON := Vector2(46, 30)
## When to ask whether to activate a card (Settings "chains"): the button's name, its colour and what it means.
const ASKING := {
	"auto": ["AUTO", BLUE, "Auto: you are asked when your opponent does something you can answer."],
	"on": ["ON", GOLD, "On: you are asked every time a card can be activated."],
	"off": ["OFF", RED, "Off: you are never asked, except for effects that must happen."],
}
const MARGIN := 10.0
const FAR_HAND := 56.0 # height of the CPU's hand cards
## How far from the card panel a tapped card's buttons still fit.
const DETAIL_ROOM := 60.0
## How far above a tapped card its buttons reach.
const ACTIONS_ROOM := 78.0
const ABOVE_PANELS := 2
## How far a finger may move and still tap instead of scroll.
const TAP_SLOP := 12.0

var art: CardArt
## Small pictures of the same cards, for the deck builder.
var thumbs := CardArt.new(true)
var look: Theme
## The letters of titles and banners.
var headline := FontVariation.new()
var safe := Rect2()
var _news: CutPanel
# What lies over every question: the button of the player's Extra Deck, and its cards.
var _over_all := CanvasLayer.new()
# Summons that fill the display, above every button.
var _scenes := Control.new()
var _extra: Array = []
var _extra_button: CutButton
var _phases_open := false
var _extra_sheet: CardSheet
var chain: ChainScene
var _root := Control.new()
var _plates: Array[LifePlate] = []
var _relics: Array[RelicBar] = []
var _phase: CutButton
var _turn_label: Label
# Opens the sheet of everything the player can activate now.
var _effects_button: CutButton
var _asking_button: CutButton
var _effects_offered := false
var _tools: Array[Control] = []
var _question: Control
var _detail: Control
var _detail_code := 0
var _detail_tap := Vector2.INF
var _texts := {}
var _activation: Control
var _effect: Control
var _spotlight: ColorRect
var _lock: TargetLock
var _final_blow: FinalBlow
var _shown_banner: PhaseBanner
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
	_asking_button = CutButton.new("", BLUE)
	_asking_button.font_size = 13
	_asking_button.size = ASKING_BUTTON
	_asking_button.pressed.connect(asking_tapped.emit)
	for node in _duel_parts():
		node.visible = false
		_root.add_child(node)
	_root.add_child(_effects_button)
	_extra_button = CutButton.new("", BLUE)
	_extra_button.font_size = 15
	_extra_button.visible = false
	_extra_button.pressed.connect(show_extra)
	_extra_button.theme = theme
	_over_all.layer = layer + 1
	_over_all.add_child(_extra_button)
	# It would shine through the darkness of a chain.
	chain.visibility_changed.connect(func() -> void: _extra_button.modulate.a = 0.0 if chain.visible else 1.0)
	_scenes.theme = theme
	_scenes.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_scenes.set_anchors_preset(Control.PRESET_FULL_RECT)
	_over_all.add_child(_scenes)
	add_child(_over_all)


func text_label(text: String, size: int, color := Color.WHITE) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return label


## The capitals of the logo and of a boss's name.
static func grand_font() -> FontVariation:
	var letters := FontVariation.new()
	letters.base_font = GRAND_FONT
	letters.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): GRAND_WEIGHT}
	return letters


## The same for CardArt.portrait().
static func portrait_uniform(code: int) -> Vector4:
	return Vector4(0, 0, 1, 1) if CardArt.has_hero(code) else window_uniform(code)


static func window_of(code: int) -> Rect2:
	var own := CardPictures.of(code)
	if own:
		return WHOLE_WINDOW if own.style == CardPictures.WHOLE else CardPictures.window(own)
	if CardArt.is_overframe(code):
		return OVERFRAME_WINDOW
	return WIDE_WINDOW if CardFacts.is_wide(code) else ART_WINDOW


## window_of() as the shaders want it: a square, the middle of a wide one.
static func window_uniform(code: int) -> Vector4:
	var window := window_of(code)
	var card := Vector2(CardArt.CARD_SIZE)
	var spare := window.size.x - window.size.y * card.y / card.x
	if spare > 0.0:
		window = window.grow_individual(-spare / 2, 0, -spare / 2, 0)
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
	close_extra()
	var tall := safe.size.y > safe.size.x
	var plate := PLATE if safe.size.x > NARROW else SMALL_PLATE
	_plates[0].size = plate
	_plates[1].size = plate
	_plates[1].position = Vector2(safe.end.x - plate.x, safe.position.y)
	_plates[0].position = Vector2(safe.position.x, safe.end.y - plate.y)
	_menu_button.position = safe.position
	_asking_button.position = Vector2(safe.position.x, _menu_button.get_rect().end.y + ACTION_GAP)
	_phase.size = PHASE_BUTTON
	_phase.position = Vector2(safe.end.x - _phase.size.x, safe.end.y - _phase.size.y)
	if tall:
		# The hand needs the whole width: the plate and the phase button move above it.
		_plates[0].position.y -= hand_room() + MARGIN
		_phase.position.y -= hand_room() + MARGIN
	_turn_label.position = _phase.position - Vector2(-4, 19)
	_extra_button.size = Vector2(PHASE_BUTTON.x, EXTRA_HEIGHT)
	_place_extra()
	_effects_button.position = _extra_button.position - Vector2(0, _effects_button.size.y + ACTION_GAP)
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
		_relics[0].place(Vector2(own.position.x, bottom), bottom - _asking_button.get_rect().end.y - MARGIN, false, -1)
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
	return [_relics[0], _relics[1], _plates[0], _plates[1], _phase, _turn_label, _menu_button, _asking_button]


func _show_duel(shown: bool) -> void:
	for node in _duel_parts():
		node.visible = shown
	offer_extra([])


func end_duel() -> void:
	_show_duel(false)
	end_activation()


func start_duel() -> void:
	_show_duel(true)
	for plate: LifePlate in _plates:
		plate.roll_up(LIFE_FILL_TIME)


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


## `at`: where on the display the blow landed that did it, or NOWHERE for the middle of the player's side.
func life_change(player: int, amount: int, at := NOWHERE) -> void:
	var field := field_area()
	var letters := int(minf(field.size.x, field.size.y) * FlyingNumber.LETTERS)
	var number := FlyingNumber.new(amount, letters, GREEN if amount > 0 else LifePlate.HURT)
	_root.add_child(number)
	var plate := _plates[player]
	# The plate counts to a fixed number, so that it does no harm if the engine's own count is there first.
	var from := field.position + field.size * Vector2(0.5, 0.72 if player == 0 else 0.28)
	if at != NOWHERE:
		var room := Vector2(letters * FlyingNumber.HALF_WIDTH, letters)
		from = at.clamp(safe.position + room, safe.end - room)
	number.play(
			from, plate_centre(player),
			plate.set_life.bind(plate.after(amount)))


# --- banners ---


func _banner(text: String, color: Color, letters: int, time: float, from_right := false) -> void:
	if is_instance_valid(_shown_banner):
		_shown_banner.queue_free()
	var label := text_label(text, letters)
	label.add_theme_font_override("font", headline)
	_shown_banner = PhaseBanner.new(label, color, from_right)
	_root.add_child(_shown_banner)
	_shown_banner.play(letters, time)


func turn_banner(own: bool) -> void:
	_banner("YOUR TURN" if own else "OPPONENT'S TURN", BLUE_BAND if own else RED_BAND, TURN_LETTERS, 0.95, not own)


## `own`: whether it is the player's turn.
func phase_banner(phase: int, own: bool, time: float) -> void:
	if PHASE_NAMES.has(phase):
		_banner(PHASE_NAMES[phase], BLUE_BAND if own else RED_BAND, PHASE_LETTERS, time, not own)


## News at the top of the field that stays long enough to be read; the next one takes its place.
func tell(text: String) -> void:
	if is_instance_valid(_news):
		_news.queue_free()
	var width := minf(safe.size.x - 20, NEWS_WIDTH)
	var height := 20 + NEWS_LINE * ceilf(text.length() * NEWS_LETTER / (width - 28))
	_news = CutPanel.new(Color(GOLD, 0.9), 10.0)
	_news.fill = Color(0.02, 0.03, 0.065, 0.96)
	_news.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_news.z_index = ABOVE_PANELS
	_news.size = Vector2(width, height)
	_news.position = Vector2(safe.get_center().x - width / 2, safe.position.y + NEWS_TOP)
	var label := text_label(text, 15)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.position = Vector2(14, 0)
	label.size = Vector2(width - 28, height)
	_news.add_child(label)
	_root.add_child(_news)
	var tween := _news.create_tween()
	tween.tween_interval(NEWS_TIME)
	tween.tween_property(_news, "modulate:a", 0.0, 0.4)
	tween.tween_callback(_news.queue_free)


func note(text: String, color: Color) -> void:
	_banner(text, color, PHASE_LETTERS, 0.75)


## A word tumbles in letter by letter over the table: CHAIN, RESOLVE.
func fly(text: String, color: Color, rest: float) -> void:
	var word := FlyingWord.new()
	_root.add_child(word)
	word.play(self, text, _root.size * Vector2(0.5, 0.5), int(minf(_root.size.x * WORD_SHARE, WORD_LETTERS)), color, rest)


## Words that shoot over the whole display, from the side of the player they speak for.
func sweep(words: String, player: int) -> void:
	var word := SweepingWord.new()
	_root.add_child(word)
	word.play(self, words, BLUE_BAND if player == 0 else RED_BAND, 1.0 if player == 0 else -1.0)


## Ribbons at both sides announce that this attack would end the duel, until `call_off_final_blow`.
func announce_final_blow(player: int) -> void:
	call_off_final_blow()
	_final_blow = FinalBlow.new(headline, GOLD if player == 0 else RED)
	_root.add_child(_final_blow)


func call_off_final_blow() -> void:
	if _final_blow:
		_final_blow.leave()
	_final_blow = null


## The gate of a summon from the Extra Deck opens at `from` and draws in its materials; returns as it bursts.
func gate(kind: int, event: Dictionary, from: Vector2, pictures: Array[Texture2D]) -> void:
	var scene := SummonGate.new(kind, int(event.get("level", 0)), int(event.get("arrows", 0)))
	scene.font = headline
	_scenes.add_child(scene)
	await scene.play(from, pictures, event.get("scales", []))


## Prepares the scenes that fill the display.
func warm_up() -> void:
	SummonGate.warm_up(_root)


## A summoned ace fills the display for `time` seconds.
func reveal(event: Dictionary, color: Color, time: float) -> void:
	var scene := MonsterReveal.new(self, event, color)
	_scenes.add_child(scene)
	scene.play(event, time)


# The table darkens but for `spot`.
func _light_up(spot: Rect2, color: Color) -> void:
	_spotlight = ColorRect.new()
	_spotlight.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_spotlight.size = _root.size
	var look := ShaderMaterial.new()
	look.shader = SPOTLIGHT
	look.set_shader_parameter("size", _root.size)
	look.set_shader_parameter("spot", _as_spot(spot))
	look.set_shader_parameter("tint", color)
	_spotlight.material = look
	_spotlight.modulate.a = 0.0
	_root.add_child(_spotlight)
	# Life Points and everything else of the display stay above the darkness.
	_root.move_child(_spotlight, 0)
	_spotlight.create_tween().tween_property(_spotlight, "modulate:a", 1.0, SPOT_TIME)


# A card's place for the spotlight: its middle and half its size.
static func _as_spot(place: Rect2) -> Vector4:
	var middle := place.get_center()
	return Vector4(middle.x, middle.y, place.size.x / 2, place.size.y / 2)


## The acting card at `from` picks the cards at `places`: they are locked on and come out of the dark.
func lock_on(from: Vector2, places: Array[Rect2], color: Color) -> void:
	_fade_away(_lock)
	_lock = TargetLock.new(color)
	_root.add_child(_lock)
	_lock.play(from, places)
	if not _spotlight:
		return
	var spots: Array[Vector4] = []
	for place in places.slice(0, MOST_LIT):
		spots.append(_as_spot(place))
	_spotlight.material.set_shader_parameter("target_count", spots.size())
	spots.resize(MOST_LIT)
	_spotlight.material.set_shader_parameter("targets", spots)


## A card is activated: it stays in the light at `spot`, its place on the display, and shows itself large with what it does,
## at its owner's side or, on an upright display, away from its place.
func activation(event: Dictionary, spot: Rect2, color: Color) -> void:
	end_activation()
	_light_up(spot, color)
	var tall := safe.size.y > safe.size.x
	var foe := int(event.at.p) == 1
	var right := spot.get_center().x < safe.get_center().x if tall else foe
	var number := int(event.size)
	var acting := relic(event.get("relic", ""))
	var title: String = acting.name if acting else event.name
	var effect: String = acting.text if acting else event.get("effect", "")
	_activation = Control.new()
	_activation.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var height := safe.size.y * ACTIVATION_TALL if tall else minf(safe.size.y * 0.42, 280.0)
	var picture := large_card(int(event.code), height / Places.CARD.y)
	picture.pivot_offset = picture.size / 2
	picture.scale.x = 0.0
	_activation.add_child(seal(picture.size / 2, height * ACTIVATION_SEAL, color, 6.0))
	_activation.add_child(picture)
	var label := text_label(title if number == 1 else "CHAIN %d · %s" % [number, title], 15, color.lightened(0.35))
	label.size = Vector2(picture.size.x, 40)
	label.position.y = height * (1 + ACTIVATION_SEAL) / 2
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_activation.add_child(label)
	_root.add_child(_activation)
	var top := safe.get_center().y - height * 0.62
	if effect:
		_effect_strip(effect, right, color, height * ACTIVATION_SEAL)
		if tall:
			top = _effect.position.y + _effect.size.y + 2 * MARGIN
	# On a wide display there is room for its whole seal.
	var inset := 16.0 if tall else (height * ACTIVATION_SEAL - picture.size.x) / 2
	var x := safe.end.x - picture.size.x - inset if right else safe.position.x + inset
	_activation.position = Vector2(x + (60.0 if right else -60.0), top)
	_activation.modulate.a = 0
	var tween := _activation.create_tween().set_parallel()
	tween.tween_property(_activation, "position:x", x, 0.22).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.tween_property(_activation, "modulate:a", 1.0, 0.12)
	tween.tween_property(picture, "scale:x", 1.0, 0.24).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


# What the activated card does, beside it at the top of the table; on an upright display, above it.
func _effect_strip(effect: String, card_right: bool, color: Color, card_room: float) -> void:
	var strip := CutPanel.new(Color(color, 0.7), 10.0)
	var text := text_label(effect, EFFECT_LETTERS)
	text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text.max_lines_visible = EFFECT_LINES
	text.text_overrun_behavior = TextServer.OVERRUN_TRIM_WORD_ELLIPSIS
	text.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	var taken := 0.0 if safe.size.y > safe.size.x else card_room
	var width := minf(EFFECT_WIDTH, safe.size.x - 3 * MARGIN - taken)
	var row := FONT.get_height(EFFECT_LETTERS)
	var rows := FONT.get_multiline_string_size(effect, HORIZONTAL_ALIGNMENT_LEFT, width - 24, EFFECT_LETTERS).y / row
	strip.size = Vector2(width, minf(ceilf(rows), EFFECT_LINES) * (row + 4) + 14)
	text.position = Vector2(12, 7)
	text.size = strip.size - Vector2(24, 14)
	strip.add_child(text)
	_effect = strip
	_root.add_child(strip)
	var x := safe.position.x + MARGIN if card_right else safe.end.x - width - MARGIN
	strip.position = Vector2(x + (-60.0 if card_right else 60.0), safe.position.y + PLATE.y + 2 * MARGIN)
	strip.modulate.a = 0.0
	var tween := strip.create_tween().set_parallel()
	tween.tween_property(strip, "position:x", x, 0.22).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.tween_property(strip, "modulate:a", 1.0, 0.14)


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
	_fade_away(_spotlight)
	_fade_away(_lock)
	_fade_away(_activation)
	_fade_away(_effect)
	_spotlight = null
	_lock = null
	_activation = null
	_effect = null


func _fade_away(node: Control) -> void:
	if not is_instance_valid(node):
		return
	var tween := node.create_tween()
	tween.tween_property(node, "modulate:a", 0.0, 0.18)
	tween.tween_callback(node.queue_free)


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
		panel.size.y = _extra_button.position.y - MARGIN - panel.position.y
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
	(_extra_sheet if _extra_sheet else _root).add_child(panel)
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
	_phases_open = false
	_show_extra_button()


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
	# The phases stand in the place of both buttons.
	_effects_button.visible = false
	_phases_open = true
	_show_extra_button()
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


## Shows when the player is asked whether to activate a card: a key of ASKING. `aloud`: with what it means.
func show_asking(mode: String, aloud := false) -> void:
	var words: Array = ASKING[mode]
	_asking_button.text = words[0]
	_asking_button.rim = words[1]
	if aloud:
		tell(words[2])


## Offers the player's Extra Deck. Its button lies over every question, so that it can be read before an answer.
func offer_extra(codes: Array) -> void:
	var changed := codes != _extra
	_extra = codes
	_extra_button.text = "EXTRA  %d" % codes.size()
	_show_extra_button()
	if _extra_sheet and changed:
		show_extra()


func _show_extra_button() -> void:
	_extra_button.visible = not _extra.is_empty() and _phase.visible and not _phases_open


# The button's place is above the turn's number; a question that would lie under it moves it to right above itself.
func _place_extra() -> void:
	_extra_button.position = Vector2(safe.end.x, _turn_label.position.y - 4) - _extra_button.size
	if not _question:
		return
	var area := _question.get_rect()
	if _question is ChainSheet:
		area.position.y = _question.rest
	if area.intersects(_extra_button.get_rect()):
		_extra_button.position.y = maxf(area.position.y - _extra_button.size.y - ACTION_GAP, safe.position.y)


func show_extra() -> void:
	close_extra()
	if _extra.is_empty():
		return
	hide_card()
	_extra_sheet = CardSheet.new(self, "YOUR EXTRA DECK  ·  %d" % _extra.size(), _extra, safe)
	_extra_sheet.closed.connect(close_extra)
	_extra_sheet.tapped.connect(show_card)
	_over_all.add_child(_extra_sheet)


func close_extra() -> void:
	if _extra_sheet:
		hide_card()
		_extra_sheet.queue_free()
		_extra_sheet = null


func close_question() -> void:
	if _question:
		_question.queue_free()
		_question = null
		_place_extra()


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
	_place_extra()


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
	_place_extra()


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


## Whether the chosen cards answer the question.
static func complete(ask: Dictionary, picks: Array) -> bool:
	return MaterialSum.fits(ask, picks) if ask.has("sum") else picks.size() >= ask.min


static func confirm_name(ask: Dictionary, picks: Array) -> String:
	return MaterialSum.progress(ask, picks) if ask.has("sum") and not complete(ask, picks) else CONFIRM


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
	var confirm := CutButton.new(CONFIRM, GOLD)
	var refresh := func() -> void:
		confirm.modulate.a = 1.0 if complete(ask, picks) else 0.35
		confirm.text = confirm_name(ask, picks)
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
		if complete(ask, picks):
			answered.emit(picks))
	sheet.add_child(confirm)
	if ask.cancel:
		var cancel := CutButton.new(cancel_name(ask), BLUE)
		cancel.size = Vector2(120, 42)
		cancel.position = Vector2(width / 2 + 6, height - 52)
		cancel.pressed.connect(func() -> void: answered.emit(null))
		sheet.add_child(cancel)
	refresh.call()
