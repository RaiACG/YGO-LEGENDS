class_name Hud
extends CanvasLayer
## Everything drawn flat over the table: Life Points, phase button, card panel, questions, summon cut-ins and banners.

signal answered(picks: Variant)
signal command(option: int)
signal started(player: String, cpu: String)
signal wants_card(code: int)

const PICTURES := "card_pictures"
const FONT_WEIGHT := 650
const FONT := preload("res://art/Oxanium.woff2")
const CUT_IN := preload("res://shaders/cut_in.gdshader")
const SLANT := preload("res://shaders/slant.gdshader")
const BLUE := Color(0.3, 0.72, 1.0)
const RED := Color(1.0, 0.36, 0.42)
const GOLD := Color(1.0, 0.8, 0.38)
const GREEN := Color(0.4, 1.0, 0.65)
const PHASES := {1: "DRAW", 2: "STANDBY", 4: "MAIN 1", 8: "BATTLE", 256: "MAIN 2", 512: "END"}
const ACTION_NAMES := {
	"summon": "Summon", "special": "Special", "set": "Set", "activate": "Activate", "position": "Turn", "attack": "Attack",
	"battle-phase": "Battle Phase", "main-2": "Main Phase 2", "end-turn": "End Turn",
}
const ACTION_COLORS := {"attack": RED, "activate": GOLD, "special": GREEN}
## The artwork's window on a card scan, as shares of its width and height.
const ART_WINDOW := Rect2(0.115, 0.185, 0.77, 0.525)
const PLATE := Vector2(196, 62)
const MARGIN := 10.0
## How far from the card panel a tapped card's buttons still fit.
const DETAIL_ROOM := 60.0
const ABOVE_PANELS := 2
## How far a finger may move and still tap instead of scroll.
const TAP_SLOP := 12.0
## Where the title of a full screen stands (share of the height) and its height.
const SCREEN_TITLE := 0.03
const SCREEN_TITLE_HEIGHT := 90.0
## Largest letters of a title, and how wide a letter is for its size.
const MAX_TITLE := 64.0
const TITLE_LETTER := 0.72
## A deck in the choice: its smallest width, the picture's height by width, and the room for its names.
const DECK_WIDTH := 170.0
const DECK_SHAPE := 0.72
const DECK_LABEL := 48.0
## The height of an Over-Frame card in the summoning band, as a share of the band.
const OVERFRAME_BURST := 1.4
## Darkens the table behind the deck choice and the result.
const SCREEN_SHADE := Color(0.01, 0.02, 0.06, 0.62)

var art: CardArt
var safe := Rect2()
var _root := Control.new()
var _plates: Array[LifePlate] = []
var _phase: CutButton
var _turn_label: Label
var _tools: Array[Control] = []
var _question: Control
var _detail: Control
var _detail_code := 0
var _detail_tap := Vector2.INF
var _texts := {}
var _activation: Control
var _phase_options: Array = []
var _stats := {}
var _over: Control


func _ready() -> void:
	var theme := Theme.new()
	var font := FontVariation.new()
	font.base_font = FONT
	font.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): FONT_WEIGHT}
	theme.default_font = font
	art.changed.connect(_on_art_changed)
	theme.default_font_size = 15
	_root.theme = theme
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_root)
	_plates = [LifePlate.new("YOU", BLUE, false), LifePlate.new("CPU", RED, true)]
	_phase = CutButton.new("", BLUE)
	_phase.font_size = 17
	_phase.pressed.connect(_open_phases)
	_turn_label = _label("", 12, Color(1, 1, 1, 0.7))
	for node: Control in [_plates[0], _plates[1], _phase, _turn_label]:
		node.visible = false
		_root.add_child(node)


func _label(text: String, size: int, color := Color.WHITE) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return label


func _picture(code: int) -> TextureRect:
	var picture := TextureRect.new()
	picture.texture = art.texture(code)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	picture.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_follow(picture, code, false)
	return picture


## Keeps a picture up to date when its scan arrives late.
func _follow(picture: TextureRect, code: int, cropped: bool) -> void:
	picture.set_meta("code", code)
	picture.set_meta("cropped", cropped)
	picture.add_to_group(PICTURES)


func _on_art_changed(code: int) -> void:
	for picture: TextureRect in get_tree().get_nodes_in_group(PICTURES):
		if picture.get_meta("code") == code:
			picture.texture = _artwork(code) if picture.get_meta("cropped") else art.texture(code)


func _artwork(code: int) -> AtlasTexture:
	var texture := art.texture(code)
	var crop := AtlasTexture.new()
	crop.atlas = texture
	var size := texture.get_size()
	crop.region = Rect2(ART_WINDOW.position * size, ART_WINDOW.size * size)
	return crop


# --- layout ---


func layout(area: Rect2) -> void:
	safe = area
	var tall := safe.size.y > safe.size.x
	var plate := PLATE if safe.size.x > 560 else Vector2(150, 58)
	_plates[0].size = plate
	_plates[1].size = plate
	_plates[1].position = Vector2(safe.end.x - plate.x, safe.position.y)
	_plates[0].position = Vector2(safe.position.x, safe.end.y - plate.y)
	_phase.size = Vector2(104, 46)
	_phase.position = Vector2(safe.end.x - _phase.size.x, safe.end.y - _phase.size.y)
	if tall:
		# The hand needs the whole width: the plate and the phase button move above it.
		_plates[0].position.y -= hand_room() + MARGIN
		_phase.position.y -= hand_room() + MARGIN
	_turn_label.position = _phase.position - Vector2(-4, 19)
	if _question:
		_place_question()


## How high the player's hand is, in points.
func hand_room() -> float:
	return clampf(safe.size.y * 0.2, 92.0, 150.0)


## Where the camera may put the field.
func field_area() -> Rect2:
	var tall := safe.size.y > safe.size.x
	var top := safe.position.y + (72.0 if tall else 46.0)
	var bottom := safe.end.y - hand_room() * (1.0 if tall else 0.92) - (PLATE.y + MARGIN if tall else 0.0)
	return Rect2(safe.position.x, top, safe.size.x, bottom - top)


# --- the duel's numbers ---


func start_duel() -> void:
	for node: Control in [_plates[0], _plates[1], _phase, _turn_label]:
		node.visible = true
	if _over:
		_over.queue_free()
		_over = null


func sync(state: Dictionary) -> void:
	for player in 2:
		_plates[player].set_life(state.lp[player])
	_turn_label.text = "TURN %d" % state.turn
	show_phase(int(state.phase))
	_phase.rim = BLUE if state.player == 0 else RED


func show_phase(phase: int) -> void:
	# The Battle Phase has several steps (8 to 128).
	_phase.text = PHASES.get(phase, "BATTLE" if phase < 256 else "")


## ATK and DEF under the monsters: `stats` maps a place to {text, at, color}.
func show_stats(stats: Dictionary) -> void:
	for key: String in _stats.keys():
		if not stats.has(key):
			_stats[key].queue_free()
			_stats.erase(key)
	for key: String in stats:
		if not _stats.has(key):
			var label := _label("", 14)
			label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			label.add_theme_constant_override("outline_size", 5)
			label.add_theme_color_override("font_outline_color", Color(0.01, 0.02, 0.05, 0.95))
			label.size = Vector2(110, 18)
			_root.add_child(label)
			_root.move_child(label, 0)
			_stats[key] = label
		_stats[key].text = stats[key].text
		_stats[key].position = stats[key].at - Vector2(55, 10)


func life_change(player: int, amount: int) -> void:
	var plate := _plates[player]
	var label := _label("%+d" % amount, 34, GREEN if amount > 0 else Color(1.0, 0.45, 0.35))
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
	var label := _label(text, size)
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
	var picture := _overframe_card(code, band.size.y) if art.is_overframe(code) else _slanted_artwork(code, band.size.y)
	picture.position.y = (band.size.y - picture.size.y) / 2
	band.add_child(picture)
	var label := _label(title.to_upper(), int(clampf(view.x / 24.0, 20, 40)))
	label.add_theme_constant_override("outline_size", 10)
	label.add_theme_color_override("font_outline_color", Color(color.darkened(0.75), 0.95))
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.size = Vector2(view.x * 0.5, band.size.y)
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	band.add_child(label)
	var rest := view.x * 0.06
	var text_rest := rest + picture.size.x * 0.92
	if from_right:
		rest = view.x * 0.94 - picture.size.x
		text_rest = rest - label.size.x + picture.size.x * 0.08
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


func _slanted_artwork(code: int, band_height: float) -> TextureRect:
	var picture := TextureRect.new()
	picture.texture = _artwork(code)
	_follow(picture, code, true)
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
	var picture := _picture(code)
	var height := minf(band_height * OVERFRAME_BURST, safe.size.y)
	picture.size = Vector2(height * Places.CARD.x / Places.CARD.y, height)
	return picture


## The card being activated, large at its owner's side with its chain number.
func activation(code: int, title: String, size: int, foe: bool) -> void:
	end_activation()
	_activation = Control.new()
	_activation.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var height := minf(safe.size.y * 0.42, 280.0)
	var picture := _picture(code)
	picture.size = Vector2(height / Places.CARD.y, height)
	_activation.add_child(picture)
	var label := _label(title if size == 1 else "CHAIN %d · %s" % [size, title], 15, GOLD)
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
	if int(message.code) == _detail_code:
		show_card(_detail_code, _detail_tap)


## A card's picture, kind and text at the side of the display, away from the finger at `tapped`.
func show_card(code: int, tapped := Vector2.INF) -> void:
	hide_card()
	_detail_tap = tapped
	if code == 0:
		return
	_detail_code = code
	if not _texts.has(code):
		wants_card.emit(code)
		return
	var info: Dictionary = _texts[code]
	var tall := safe.size.y > safe.size.x
	var panel := CutPanel.new(Color(BLUE, 0.8), 14.0)
	panel.size = Vector2(minf(safe.size.x - 90, 480), 168) if tall else Vector2(236, safe.size.y - PLATE.y - MARGIN * 3)
	panel.position = safe.position + Vector2(0, PLATE.y + 4 if tall else 0.0)
	var room := panel.get_rect().grow_individual(0, 0, DETAIL_ROOM, DETAIL_ROOM)
	if room.has_point(tapped) and tall:
		panel.position.y = _plates[0].position.y - panel.size.y - MARGIN
	elif room.has_point(tapped):
		panel.position = Vector2(safe.end.x - panel.size.x, safe.position.y + PLATE.y + MARGIN)
		panel.size.y = _turn_label.position.y - MARGIN - panel.position.y
	var picture := _picture(code)
	var width := 104.0 if tall else 150.0
	picture.size = Vector2(width, width * Places.CARD.y)
	picture.position = Vector2(8, 8) if tall else Vector2((panel.size.x - width) / 2, 10)
	panel.add_child(picture)
	var text := RichTextLabel.new()
	text.bbcode_enabled = true
	text.add_theme_font_size_override("normal_font_size", 12)
	text.add_theme_font_size_override("bold_font_size", 16)
	var numbers := ""
	if info.atk != null:
		numbers = "\n[color=#ffd37a]ATK %d   DEF %d[/color]" % [info.atk, info.def if info.def != null else 0]
	text.text = "[font_size=17]%s[/font_size]\n[color=#8fd0ff]%s[/color]%s\n\n%s" % [
		info.name, info.kind, numbers, info.text,
	]
	var left := width + 16 if tall else 10.0
	var top := 8.0 if tall else picture.size.y + 18
	text.position = Vector2(left, top)
	text.size = panel.size - Vector2(left + 8, top + 8)
	panel.add_child(text)
	_detail = panel
	_root.add_child(panel)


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
		tool.queue_free()
	_tools.clear()


## Buttons over a tapped card. `options` are [option index, action] pairs.
func show_actions(options: Array, at: Vector2) -> void:
	clear_tools()
	var size := Vector2(92, 40)
	var total := options.size() * (size.x + 6) - 6
	var x := clampf(at.x - total / 2, safe.position.x + 4, safe.end.x - total - 4)
	for option: Array in options:
		var action: String = option[1]
		var button := CutButton.new(ACTION_NAMES[action], ACTION_COLORS.get(action, BLUE))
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


func _open_phases() -> void:
	clear_tools()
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
	var label := _label(title, 15)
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


func _sheet(title: String, size: Vector2) -> CutPanel:
	close_question()
	var sheet := CutPanel.new(Color(BLUE, 0.9), 18.0)
	sheet.fill = Color(0.02, 0.03, 0.065, 0.96)
	sheet.mouse_filter = Control.MOUSE_FILTER_STOP
	sheet.size = size
	var label := _label(title, 17)
	label.size = Vector2(size.x - 28, 48)
	label.position = Vector2(14, 6)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sheet.add_child(label)
	_question = sheet
	_root.add_child(sheet)
	_place_question()
	return sheet


## A few plain answers under each other, or side by side when there are two.
func ask_buttons(ask: Dictionary) -> void:
	var options: Array = ask.options
	var pair := options.size() == 2
	var width := minf(safe.size.x - 24, 430)
	var rows := 1 if pair else options.size()
	var height := minf(74 + rows * 50, safe.size.y - 20)
	var sheet := _sheet(ask.title, Vector2(width, height))
	var scroll := ScrollContainer.new()
	scroll.position = Vector2(14, 58)
	scroll.size = Vector2(width - 28, height - 70)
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
		var picture := _picture(int(options[i].code) if pos & Places.FACE_UP else 0)
		picture.size = Vector2(82, 120)
		picture.position = Vector2((cell - 82) / 2, 2)
		picture.pivot_offset = picture.size / 2
		if pos & Places.DEFENSE:
			picture.rotation = PI / 2
		holder.add_child(picture)
		var label := _label(options[i].label, 12)
		label.size = Vector2(cell, 20)
		label.position.y = 132
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		holder.add_child(label)
		_on_tap(holder, func() -> void: answered.emit([i]))
		sheet.add_child(holder)


func _on_tap(control: Control, action: Callable) -> void:
	control.gui_input.connect(func(event: InputEvent) -> void:
		if not event is InputEventMouseButton or event.button_index != MOUSE_BUTTON_LEFT:
			return
		if event.pressed:
			control.set_meta("pressed", event.global_position)
		elif control.get_meta("pressed", Vector2.INF).distance_to(event.global_position) < TAP_SLOP:
			action.call())


## Cards that are not all on the table (Deck, Graveyard ...), in a grid.
func ask_cards(ask: Dictionary) -> void:
	var options: Array = ask.options
	var cell := Vector2(96, 140)
	var width := safe.size.x - 24
	var columns := mini(int((width - 36) / (cell.x + 8)), maxi(options.size(), 4))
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
		var picture := _picture(int(options[i].code))
		picture.custom_minimum_size = cell
		picture.mouse_filter = Control.MOUSE_FILTER_PASS
		if options[i].get("on", false):
			picture.modulate = Color(1.0, 0.85, 0.5)
		_on_tap(picture, func() -> void:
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
		var cancel := CutButton.new("Cancel", BLUE)
		cancel.size = Vector2(120, 42)
		cancel.position = Vector2(width / 2 + 6, height - 52)
		cancel.pressed.connect(func() -> void: answered.emit(null))
		sheet.add_child(cancel)
	refresh.call()


# --- before and after the duel ---


func _screen(title: String, color: Color) -> Control:
	if _over:
		_over.queue_free()
	_over = Control.new()
	_over.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_over.size = _root.size
	_root.add_child(_over)
	var shade := ColorRect.new()
	shade.color = SCREEN_SHADE
	shade.size = _root.size
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_over.add_child(shade)
	var letters := minf(safe.size.x / (title.length() * TITLE_LETTER), MAX_TITLE)
	var label := _label(title, int(letters), color.lightened(0.6))
	label.add_theme_constant_override("outline_size", 14)
	label.add_theme_color_override("font_outline_color", Color(color.darkened(0.7), 0.9))
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.size = Vector2(safe.size.x, SCREEN_TITLE_HEIGHT)
	label.position.x = safe.position.x
	label.position.y = safe.position.y + safe.size.y * SCREEN_TITLE
	_over.add_child(label)
	return _over


## Choose your deck, then your opponent's. `decks` are {id, title, subtitle, ace}.
func choose_deck(title: String, color: Color, decks: Array) -> void:
	_deck_grid(title, color, decks, func(own: String) -> void:
		_deck_grid("CHOOSE YOUR OPPONENT", RED, decks, func(foe: String) -> void: started.emit(own, foe)))


func _deck_grid(title: String, color: Color, decks: Array, chosen: Callable) -> void:
	var screen := _screen(title, color)
	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = int(TAP_SLOP)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var top := safe.size.y * SCREEN_TITLE + SCREEN_TITLE_HEIGHT
	scroll.position = safe.position + Vector2(0, top)
	scroll.size = safe.size - Vector2(0, top)
	var columns := maxi(int(safe.size.x / DECK_WIDTH), 2)
	var width := (safe.size.x - MARGIN * (columns + 1)) / columns
	var grid := GridContainer.new()
	grid.columns = columns
	grid.add_theme_constant_override("h_separation", int(MARGIN))
	grid.add_theme_constant_override("v_separation", int(MARGIN))
	for deck: Dictionary in decks:
		var panel := _deck_panel(deck, Vector2(width, width * DECK_SHAPE + DECK_LABEL))
		_on_tap(panel, func() -> void: chosen.call(deck.id))
		grid.add_child(panel)
	scroll.add_child(grid)
	screen.add_child(scroll)


func _deck_panel(deck: Dictionary, size: Vector2) -> CutPanel:
	var panel := CutPanel.new(Color(GOLD, 0.8), 14.0)
	panel.custom_minimum_size = size
	panel.mouse_filter = Control.MOUSE_FILTER_PASS
	var picture := TextureRect.new()
	picture.texture = _artwork(int(deck.ace))
	_follow(picture, int(deck.ace), true)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	picture.position = Vector2(3, 3)
	picture.size = Vector2(size.x - 6, size.y - DECK_LABEL)
	picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(picture)
	var title := _label(deck.title, 14)
	title.position = Vector2(8, size.y - DECK_LABEL + 5)
	var subtitle := _label(deck.subtitle, 11, GOLD)
	subtitle.position = Vector2(8, size.y - DECK_LABEL + 24)
	for label: Label in [title, subtitle]:
		label.size = Vector2(size.x - 16, 20)
		label.clip_text = true
		label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		panel.add_child(label)
	return panel


func waiting(text: String) -> void:
	_screen(text, BLUE)
