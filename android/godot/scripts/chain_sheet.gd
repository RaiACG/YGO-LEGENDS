class_name ChainSheet
extends CutPanel
## Asks whether to activate a card now. A banner tells what the card would answer to ("YOUR OPPONENT ACTIVATED / Raigeki"),
## below it stand the card and what its effect does, so that nobody has to guess why the game stopped. Several cards on
## offer stand in a row to choose from.

## The option to activate as [index], or null to pass.
signal chosen(picks: Variant)

const FRAMED := preload("res://shaders/framed.gdshader")
const CORNER := 18.0
const WIDTH := 480.0
const INSET := 14.0
const GAP := 10.0
const BANNER_HEIGHT := 74.0
## The share of the banner its artwork takes, fading out towards the words.
const ART_SHARE := 0.52
const PICTURE := Vector2(96, 140)
const SMALL := Vector2(48, 70)
## How far the chosen card of the row stands out.
const LIFT := 6.0
const BUTTON_HEIGHT := 50.0
const PASS_SHARE := 0.36
const CHIP_HEIGHT := 24.0
## Letters of a long name shrink to this at most.
const SMALLEST := 13
const RISE := 26.0
const RISE_TIME := 0.22
const FILL := Color(0.018, 0.026, 0.058, 0.97)
const WORDS := Color(1, 1, 1, 0.82)
const UNCHOSEN := Color(0.5, 0.54, 0.64)

## Where its upper edge comes to rest after it has risen.
var rest := 0.0
var _hud: Hud
var _options: Array
var _accent: Color
var _choice := 0
# The pictures in the row of cards to choose from.
var _row: Array[Control] = []
# What changes with the choice.
var _detail: Control


func _init(hud: Hud, ask: Dictionary, area: Rect2) -> void:
	_accent = Hud.RED if ask.whyFoe else Hud.BLUE
	super(Color(_accent, 0.95), CORNER)
	_hud = hud
	_options = ask.options
	fill = FILL
	fill_end = FILL
	mouse_filter = MOUSE_FILTER_STOP
	size.x = minf(area.size.x, WIDTH)
	var top := 0.0
	if ask.why:
		_build_banner(ask, Rect2(0, top, size.x, BANNER_HEIGHT))
		top += BANNER_HEIGHT
	top += GAP
	if _options.size() > 1:
		_build_row(top)
		top += SMALL.y + LIFT + GAP
	_detail = Control.new()
	_detail.position = Vector2(INSET, top)
	_detail.size = Vector2(size.x - INSET * 2, PICTURE.y)
	_detail.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_detail)
	top += PICTURE.y + GAP
	_build_buttons(ask.cancel, "CANCEL" if ask.get("back") else "PASS", top)
	size.y = top + BUTTON_HEIGHT + INSET
	_choose(0)
	# At the foot of the display: the far half of the field, with the card that is answered, stays in sight.
	position = Vector2(area.get_center().x - size.x / 2, area.end.y - size.y)


func _ready() -> void:
	rest = position.y
	position.y += RISE
	modulate.a = 0
	var tween := create_tween().set_parallel().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tween.tween_property(self, "position:y", rest, RISE_TIME)
	tween.tween_property(self, "modulate:a", 1.0, RISE_TIME)


# What the player would answer to, over the artwork of the card behind it.
func _build_banner(ask: Dictionary, place: Rect2) -> void:
	var band := Control.new()
	band.position = place.position
	band.size = place.size
	band.clip_contents = true
	band.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(band)
	var left := INSET
	if ask.whyCode:
		var code := int(ask.whyCode)
		var art := TextureRect.new()
		art.texture = _hud.artwork(code)
		_hud.follow(art, code, true)
		art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		art.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		art.size = Vector2(place.size.x * ART_SHARE, place.size.y)
		art.position.x = place.size.x - art.size.x
		_hud.on_tap(art, _hud.show_card.bind(code))
		band.add_child(art)
	var fade := _fade(Rect2(Vector2.ZERO, place.size), 1.0 - ART_SHARE)
	fade.material = ShaderMaterial.new()
	fade.material.shader = FRAMED
	# The banner has only the upper corners of the panel.
	CutPanel.frame(fade.material, Vector2.ZERO, place.size + Vector2(0, CORNER * 2), CORNER)
	band.add_child(fade)
	var line := ColorRect.new()
	line.color = _accent
	line.position = Vector2(0, place.size.y - 2)
	line.size = Vector2(place.size.x, 2)
	line.mouse_filter = MOUSE_FILTER_IGNORE
	band.add_child(line)
	var width := place.size.x - left * 2
	_line(band, ask.whyCaption, 12, Rect2(left, 9, width, 20), _accent.lightened(0.35))
	var title := _line(band, ask.why, 21, Rect2(left, 28, width, 36))
	_set_headline(title)
	title.add_theme_constant_override("outline_size", 8)
	title.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.75))


# Dark up to `solid` of the width, then clear.
func _fade(place: Rect2, solid: float) -> TextureRect:
	var shades := Gradient.new()
	shades.offsets = [0.0, solid, 1.0]
	shades.colors = [FILL, FILL, Color(FILL, 0.1)]
	var texture := GradientTexture2D.new()
	texture.gradient = shades
	var fade := TextureRect.new()
	fade.texture = texture
	fade.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	fade.position = place.position
	fade.size = place.size
	fade.mouse_filter = MOUSE_FILTER_IGNORE
	return fade


# The cards on offer side by side; they scroll when there are more than fit.
func _build_row(top: float) -> void:
	var scroll := ScrollContainer.new()
	scroll.scroll_deadzone = int(Hud.TAP_SLOP)
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	scroll.position = Vector2(INSET, top)
	scroll.size = Vector2(size.x - INSET * 2, SMALL.y + LIFT)
	add_child(scroll)
	var strip := Control.new()
	strip.custom_minimum_size = Vector2(_options.size() * (SMALL.x + GAP) - GAP, SMALL.y + LIFT)
	strip.mouse_filter = MOUSE_FILTER_PASS
	scroll.add_child(strip)
	for i in _options.size():
		var picture := _hud.card_picture(int(_options[i].code))
		picture.position = Vector2(i * (SMALL.x + GAP), LIFT)
		picture.size = SMALL
		picture.mouse_filter = MOUSE_FILTER_PASS
		_hud.on_tap(picture, _choose.bind(i))
		var edge := ReferenceRect.new()
		edge.editor_only = false
		edge.border_color = Hud.GOLD
		edge.border_width = 2
		edge.size = SMALL
		edge.mouse_filter = MOUSE_FILTER_IGNORE
		picture.add_child(edge)
		strip.add_child(picture)
		_row.append(picture)


func _build_buttons(can_pass: bool, pass_name: String, top: float) -> void:
	var left := INSET
	var room := size.x - INSET * 2
	if can_pass:
		var pass_on := CutButton.new(pass_name, Hud.BLUE)
		pass_on.position = Vector2(left, top)
		pass_on.size = Vector2(room * PASS_SHARE, BUTTON_HEIGHT)
		pass_on.font_size = 18
		pass_on.pressed.connect(chosen.emit.bind(null))
		add_child(pass_on)
		left += pass_on.size.x + GAP
	var use := CutButton.new("ACTIVATE", Hud.GOLD)
	use.primary = true
	use.face = _hud.headline
	use.font_size = 21
	use.position = Vector2(left, top)
	use.size = Vector2(size.x - INSET - left, BUTTON_HEIGHT)
	use.pressed.connect(func() -> void: chosen.emit([_choice]))
	add_child(use)


# Shows one of the cards with its effect.
func _choose(index: int) -> void:
	_choice = index
	for i in _row.size():
		_row[i].position.y = 0.0 if i == index else LIFT
		_row[i].self_modulate = Color.WHITE if i == index else UNCHOSEN
		_row[i].get_child(0).visible = i == index
	for old in _detail.get_children():
		old.queue_free()
	var option: Dictionary = _options[index]
	var code := int(option.code)
	var picture := _hud.card_picture(code)
	picture.size = PICTURE
	_hud.on_tap(picture, _hud.show_card.bind(code))
	_detail.add_child(picture)
	if option.has("at"):
		_hud.add_origin(picture, option.at, PICTURE)
	var relic := _hud.relic(option.get("relic", ""))
	var left := PICTURE.x + INSET
	var room := _detail.size.x - left
	var title := _line(_detail, relic.name if relic else option.name, 18, Rect2(left, -2, room, 28))
	_set_headline(title)
	var top := 30.0
	if option.what:
		_add_chip(option.what, Rect2(left, top, room, CHIP_HEIGHT))
		top += CHIP_HEIGHT + 6
	_add_words(relic.text if relic else option.text, Rect2(left, top, room, PICTURE.y - top))


# The effect in a few words, on a gold band.
func _add_chip(text: String, place: Rect2) -> void:
	var band := ColorRect.new()
	band.color = Color(Hud.GOLD, 0.14)
	band.position = place.position
	band.size = place.size
	band.mouse_filter = MOUSE_FILTER_IGNORE
	var edge := ColorRect.new()
	edge.color = Hud.GOLD
	edge.size = Vector2(3, place.size.y)
	edge.mouse_filter = MOUSE_FILTER_IGNORE
	band.add_child(edge)
	_line(band, text, 13, Rect2(10, 0, place.size.x - 14, place.size.y), Hud.GOLD.lightened(0.35))
	_detail.add_child(band)


# The effect's text, which scrolls when it is long.
func _add_words(text: String, place: Rect2) -> void:
	var words := RichTextLabel.new()
	words.text = text
	words.add_theme_font_size_override("normal_font_size", 13)
	words.add_theme_color_override("default_color", WORDS)
	words.position = place.position
	words.size = place.size
	# A finger scrolls the text; the bar would only crowd it.
	words.get_v_scroll_bar().modulate.a = 0
	_detail.add_child(words)


# A name in the headline font, as large as its line allows.
func _set_headline(label: Label) -> void:
	var letters := label.get_theme_font_size("font_size")
	while letters > SMALLEST and _hud.headline.get_string_size(label.text, HORIZONTAL_ALIGNMENT_LEFT, -1, letters).x > label.size.x:
		letters -= 1
	label.add_theme_font_override("font", _hud.headline)
	label.add_theme_font_size_override("font_size", letters)
	if letters == SMALLEST:
		label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		label.max_lines_visible = 2
		label.add_theme_constant_override("line_spacing", -4)


func _line(on: Control, text: String, letters: int, place: Rect2, color := Color.WHITE) -> Label:
	var label := _hud.text_label(text, letters, color)
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	label.position = place.position
	label.size = place.size
	on.add_child(label)
	return label
