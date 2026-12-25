class_name MonsterReveal
extends Control
## A summoned ace fills the display: the monster itself out of its card, or its artwork in a slanted pane, before a storm in
## its attribute's colour (reveal.gdshader). Below it stand its level, its name and its strength in the duelist's colour.

const STAGE := preload("res://shaders/reveal.gdshader")
## Where the pane lies along the display's longer side.
const EDGES_WIDE := Vector2(0.17, 0.83)
const EDGES_TALL := Vector2(0.12, 0.76)
## The middle of the monster, as a share of the display's height.
const MIDDLE_WIDE := 0.45
const MIDDLE_TALL := 0.42
## The height of a monster or a card that stands there itself, as a share of the display's.
const HERO_HEIGHT := 1.0
const CARD_HEIGHT := 0.84
## How long a card rests before its monster bursts out, and the height of it that leaves room above.
const BURST_DELAY := 0.34
const BURST_HEIGHT := 0.7
const OPEN_TIME := 0.18
const GROW_TIME := 0.3
const GROW_FROM := 0.78
const DRIFT := 1.05 # how large it has grown when it leaves
const SLIDE_TIME := 0.32
const NAME_SIZES := Vector2(24, 44) # the smallest and the largest
const NAME_SHARE := 20.0 # of the display's width for a letter of the name
const NAME_FILL := 0.9 # the most of the display's width that the name takes
const NAME_PLACE_WIDE := 0.84 # of the name's middle, as a share of the display's height
const NAME_PLACE_TALL := 0.76
const NAME_BAND := 1.5 # by the size of its letters
const STRENGTH_SCALE := 0.62 # of its letters, by the name's
const STRENGTH_WIDTH := 0.62 # of the display's
const STAR_SCALE := 0.62 # by the size of the name's letters
const STARS_DELAY := 0.42
const OWN_BAND := Color(0.2, 0.42, 1.0)
const FOE_BAND := Color(0.95, 0.12, 0.24)
const XYZ := 0x800000
const LINK := 0x4000000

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


func play(event: Dictionary, time: float) -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_stage.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	var view := get_parent_control().size
	var tall := view.y > view.x
	var middle := Vector2(0.5, MIDDLE_TALL if tall else MIDDLE_WIDE)
	_look.set_shader_parameter("size", view)
	_look.set_shader_parameter("edges", EDGES_TALL if tall else EDGES_WIDE)
	_look.set_shader_parameter("middle", middle)
	var tween := create_tween().set_parallel()
	tween.tween_method(_set_age, 0.0, 1.0, time)
	tween.tween_method(_set_open, 0.0, 1.0, OPEN_TIME)
	var picture := _standing(int(event.code), view)
	_look.set_shader_parameter("pane", 0.0 if picture else 1.0)
	if picture:
		add_child(picture)
		picture.position = view * middle - picture.size / 2
		if picture is LivingCard:
			# The monster reaches out above its card.
			picture.position.y += view.y * (1.0 - BURST_HEIGHT) * 0.12
		_grow(tween, picture, time)
	_add_words(tween, event, view, NAME_PLACE_TALL if tall else NAME_PLACE_WIDE)
	tween.tween_method(_set_open, 1.0, 0.0, OPEN_TIME).set_delay(time - OPEN_TIME)
	tween.tween_property(self, "modulate:a", 0.0, OPEN_TIME).set_delay(time - OPEN_TIME)
	tween.chain().tween_callback(queue_free)


func _set_age(age: float) -> void:
	_look.set_shader_parameter("age", age)


func _set_open(share: float) -> void:
	_look.set_shader_parameter("open", share)


# It comes out of the storm and keeps coming closer, slowly.
func _grow(tween: Tween, node: Control, time: float) -> void:
	node.pivot_offset = node.size / 2
	node.scale = Vector2.ONE * GROW_FROM
	node.modulate = Color(3, 3, 3, 0)
	tween.tween_property(node, "modulate", Color.WHITE, GROW_TIME)
	tween.tween_property(node, "scale", Vector2.ONE, GROW_TIME).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_property(node, "scale", Vector2.ONE * DRIFT, time - GROW_TIME).set_delay(GROW_TIME)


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


# The level, the name and the strength, one under the other, on bands that come from the duelist's side.
func _add_words(tween: Tween, event: Dictionary, view: Vector2, place: float) -> void:
	var font := _hud.headline
	var letters := clampf(view.x / NAME_SHARE, NAME_SIZES.x, NAME_SIZES.y)
	var width := font.get_string_size(event.name, HORIZONTAL_ALIGNMENT_LEFT, -1, int(letters)).x
	letters *= minf(1.0, view.x * NAME_FILL / width)
	var high := letters * NAME_BAND
	var small := letters * STRENGTH_SCALE
	var top := view.y * place - high / 2
	_add_line(tween, event.name, int(letters), Rect2(0, top, view.x, high), view.x)
	var strength := Rect2(view.x * (1.0 - STRENGTH_WIDTH) / 2, top + high + 2, view.x * STRENGTH_WIDTH, small * NAME_BAND)
	_add_line(tween, _strength_of(event), int(small), strength, view.x * 1.3)
	if int(event.type) & LINK or int(event.level) <= 0:
		return
	var stars := LevelStars.new(int(event.level), letters * STAR_SCALE, bool(int(event.type) & XYZ))
	stars.position = Vector2((view.x - stars.size.x) / 2, top - stars.size.y * 0.8)
	add_child(stars)
	stars.play(STARS_DELAY)


func _strength_of(event: Dictionary) -> String:
	var attack := _number(event.attack)
	if int(event.type) & LINK:
		return "ATK %s   LINK-%d" % [attack, int(event.level)]
	return "ATK %s   DEF %s" % [attack, _number(event.get("defense", 0))]


# The engine writes a strength that depends on something else as a negative number.
func _number(value: float) -> String:
	return "?" if value < 0 else str(int(value))


# A line of text on its band, which slides in by `way`.
func _add_line(tween: Tween, text: String, letters: int, place: Rect2, way: float) -> void:
	var band := ColorRect.new()
	var look := ShaderMaterial.new()
	look.shader = PhaseBanner.SHADER
	look.set_shader_parameter("tint", FOE_BAND if _foe else OWN_BAND)
	look.set_shader_parameter("size", place.size)
	look.set_shader_parameter("mirrored", float(_foe))
	band.material = look
	band.mouse_filter = MOUSE_FILTER_IGNORE
	band.size = place.size
	band.position = place.position + Vector2(way if _foe else -way, 0)
	var label := _hud.text_label(text, letters)
	label.add_theme_font_override("font", _hud.headline)
	label.size = place.size
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	band.add_child(label)
	add_child(band)
	tween.tween_property(band, "position:x", place.position.x, SLIDE_TIME).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
