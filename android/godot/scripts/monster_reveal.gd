class_name MonsterReveal
extends Control
## A summoned ace fills the display: its artwork in a slanted pane, or the monster itself out of its card, before a stage
## in its colours (reveal.gdshader), with its name and its attack.

const STAGE := preload("res://shaders/reveal.gdshader")
## Where the pane lies along the display's longer side.
const EDGES_WIDE := Vector2(0.07, 0.6)
const EDGES_TALL := Vector2(0.1, 0.66)
## The height of a monster or a card that stands there itself, as a share of the display's.
const HERO_HEIGHT := 0.98
const CARD_HEIGHT := 0.8
## How long a card rests before its monster bursts out, and the height of it that leaves room above.
const BURST_DELAY := 0.34
const BURST_HEIGHT := 0.68
const OPEN_TIME := 0.2
const SLIDE_TIME := 0.36
const DRIFT := 0.03 # how far everything drifts on, as a share of the display
const MARGIN := 18.0
const NAME_SIZES := Vector2(24, 54) # the smallest and the largest
const NAME_SHARE := 19.0 # of the display's width for a letter of the name
const ATTACK_SCALE := 0.5
const GOLD := Color(1.0, 0.84, 0.45)

var _hud: Hud
var _look := ShaderMaterial.new()
var _stage := ColorRect.new()
var _foe := false


func _init(hud: Hud, event: Dictionary, color: Color) -> void:
	_hud = hud
	_foe = int(event.at.p) == 1
	mouse_filter = MOUSE_FILTER_IGNORE
	_stage.mouse_filter = MOUSE_FILTER_IGNORE
	_look.shader = STAGE
	_look.set_shader_parameter("tint", color)
	_look.set_shader_parameter("picture", hud.art.texture(int(event.code)))
	_look.set_shader_parameter("window", Hud.window_uniform(int(event.code)))
	_look.set_shader_parameter("mirrored", float(_foe))
	_stage.material = _look
	add_child(_stage)


func play(event: Dictionary, color: Color, time: float) -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_stage.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	var view := get_parent_control().size
	var tall := view.y > view.x
	var edges := EDGES_TALL if tall else EDGES_WIDE
	_look.set_shader_parameter("size", view)
	_look.set_shader_parameter("edges", edges)
	var off := view.x * (1.0 if _foe else -1.0)
	var tween := create_tween().set_parallel()
	tween.tween_method(_set_age, 0.0, 1.0, time)
	tween.tween_method(_set_open, 0.0, 1.0, OPEN_TIME).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	var picture := _standing(int(event.code), view)
	_look.set_shader_parameter("pane", 0.0 if picture else 1.0)
	if picture:
		add_child(picture)
		var middle := (edges.x + edges.y) / 2
		var rest := Vector2(view.x * (1.0 - middle if _foe else middle), view.y / 2)
		if tall:
			rest = Vector2(view.x / 2, view.y * middle)
		rest -= picture.size / 2
		if picture is LivingCard:
			# The monster reaches out above its card.
			rest.y += view.y * (1.0 - BURST_HEIGHT) * 0.3
		_slide(tween, picture, rest, off, time)
	var words := _words(event, color, view, edges)
	add_child(words)
	_slide(tween, words, words.position, -off, time, 0.0)
	tween.tween_method(_set_open, 1.0, 0.0, OPEN_TIME).set_delay(time - OPEN_TIME).set_ease(Tween.EASE_IN)
	tween.tween_property(self, "modulate:a", 0.0, OPEN_TIME * 0.6).set_delay(time - OPEN_TIME * 0.6)
	tween.chain().tween_callback(queue_free)


func _set_age(age: float) -> void:
	_look.set_shader_parameter("age", age)


func _set_open(share: float) -> void:
	_look.set_shader_parameter("open", share)


# It shoots in from the side `off`, then drifts on slowly by `drift`.
func _slide(tween: Tween, node: Control, rest: Vector2, off: float, time: float, drift := DRIFT) -> void:
	node.position = rest + Vector2(off, 0)
	tween.tween_property(node, "position:x", rest.x, SLIDE_TIME).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.tween_property(node, "position:x", rest.x - off * drift, time - SLIDE_TIME).set_delay(SLIDE_TIME)


# What stands on the stage itself: a card that breaks its frame, a monster bursting out of its card, or the monster alone;
# null when the artwork is shown in the pane.
func _standing(code: int, view: Vector2) -> Control:
	var room := minf(view.y, view.x * 1.15)
	if CardArt.is_overframe(code):
		var card := _hud.card_picture(code)
		card.size = Vector2(Places.CARD.x / Places.CARD.y, 1.0) * room * CARD_HEIGHT
		return card
	if CardArt.can_break_out(code):
		var living := LivingCard.new(_hud, code, room * BURST_HEIGHT * Places.CARD.x / Places.CARD.y)
		living.step_out(LivingCard.BURST, BURST_DELAY)
		return living
	if not CardArt.has_hero(code):
		return null
	var hero := TextureRect.new()
	hero.texture = CardArt.hero(code)
	hero.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	hero.mouse_filter = MOUSE_FILTER_IGNORE
	hero.size = Vector2.ONE * room * HERO_HEIGHT
	return hero


# The name with a golden line and the attack under it: beside the monster, or below it on an upright display.
func _words(event: Dictionary, color: Color, view: Vector2, edges: Vector2) -> Control:
	var tall := view.y > view.x
	var letters := int(clampf(view.x / NAME_SHARE, NAME_SIZES.x, NAME_SIZES.y))
	var box := VBoxContainer.new()
	box.mouse_filter = MOUSE_FILTER_IGNORE
	box.add_theme_constant_override("separation", 6)
	var width := view.x - 2 * MARGIN if tall else view.x * (1.0 - edges.y) - 2 * MARGIN
	var title := _line(event.name.to_upper(), letters, Color.WHITE, color)
	title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	title.custom_minimum_size.x = width
	box.add_child(title)
	var rule := ColorRect.new()
	rule.color = GOLD
	rule.custom_minimum_size = Vector2(0, 3)
	rule.mouse_filter = MOUSE_FILTER_IGNORE
	box.add_child(rule)
	box.add_child(_line("ATK %d" % int(event.attack), int(letters * ATTACK_SCALE * 1.2), GOLD, color))
	box.size = Vector2(width, 0)
	var high := title.get_theme_font("font").get_multiline_string_size(
			title.text, HORIZONTAL_ALIGNMENT_LEFT, width, letters).y + letters
	if tall:
		box.position = Vector2(MARGIN, view.y * (edges.y + (1.0 - edges.y) / 2) - high / 2 + MARGIN)
	else:
		box.position = Vector2(MARGIN if _foe else view.x - width - MARGIN, view.y * 0.62 - high / 2)
	return box


func _line(text: String, letters: int, color: Color, shade: Color) -> Label:
	var label := _hud.text_label(text, letters, color)
	label.add_theme_font_override("font", _hud.headline)
	label.add_theme_constant_override("outline_size", int(letters * 0.24))
	label.add_theme_color_override("font_outline_color", Color(shade.darkened(0.82), 0.95))
	return label
