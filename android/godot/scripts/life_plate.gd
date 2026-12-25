class_name LifePlate
extends CutPanel
## A duelist's portrait, name and Life Points. The number rolls to its new value and the bar drains behind it.

const START := 8000.0
const PORTRAIT := preload("res://shaders/slant.gdshader")
const NUMBERS := preload("res://art/SairaSemiCondensed-ExtraBold.woff2")
const PORTRAIT_WIDTH := 74.0
const INSET := 12.0
const CORNER := 14.0
const NUMBER_SIZE := 29
## While Life Points are lost, their number grows by this share and turns red.
const SWELL := 0.3
const HURT := Color(1.0, 0.25, 0.2)
const TITLE_SIZE := 12 # smaller for a name that would not fit

var title := ""
var mirrored := false
var _full := START
var _life := START
var _shown := START
var _trail := START
var _pulse := 0.0
var _tween: Tween
var _portrait: TextureRect


func _init(name_text: String, color: Color, right: bool) -> void:
	super(Color(color, 0.95), CORNER)
	title = name_text
	mirrored = right
	mouse_filter = MOUSE_FILTER_IGNORE
	# The plate changes its size when the phone is unfolded or turned.
	resized.connect(_place_portrait)


## The duelist's own picture or their deck's main card, at the plate's outer end.
func show_portrait(hud: Hud, duelist: Dictionary) -> void:
	if _portrait:
		_portrait.queue_free()
	_portrait = TextureRect.new()
	if duelist.has("picture"):
		var portrait := _portrait
		PictureBook.fetch(duelist.picture, func(texture: Texture2D) -> void: portrait.texture = texture)
	else:
		_portrait.texture = hud.artwork(int(duelist.ace))
		hud.follow(_portrait, int(duelist.ace), true)
	_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	_portrait.mouse_filter = MOUSE_FILTER_IGNORE
	var look := ShaderMaterial.new()
	look.shader = PORTRAIT
	_portrait.material = look
	add_child(_portrait)
	_place_portrait()


func _place_portrait() -> void:
	if _portrait:
		_portrait.size = Vector2(PORTRAIT_WIDTH, size.y - 4)
		_portrait.position = Vector2(size.x - PORTRAIT_WIDTH - 2 if mirrored else 2.0, 2)
		frame(_portrait.material, _portrait.position, size, CORNER)
	queue_redraw()


## The share of the Life Points that is gone, once `more` are lost too.
func lost(more := 0.0) -> float:
	return clampf(1.0 - (_life - more) / _full, 0.0, 1.0)


## The Life Points a duel begins with, without rolling there.
func start_life(value: float) -> void:
	if _tween:
		_tween.kill()
	_full = value
	_pulse = 0.0
	_life = value
	_shown = value
	_trail = value
	queue_redraw()


## Rolls up from nothing to the Life Points the duel begins with.
func roll_up(time: float) -> void:
	_trail = 0.0
	_shown = 0.0
	if _tween:
		_tween.kill()
	_tween = create_tween()
	_tween.tween_method(_roll, 0.0, _life, time).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	_tween.tween_callback(func() -> void: _trail = _life)


## The Life Points there will be after a change.
func after(amount: float) -> float:
	return maxf(_life + amount, 0.0)


func set_life(value: float, time := 0.7) -> void:
	if is_equal_approx(value, _life):
		return
	_life = value
	if _tween:
		_tween.kill()
	_tween = create_tween().set_parallel()
	_pulse = 1.0 if value < _shown else 0.0
	if _pulse:
		_tween.tween_property(self, "_pulse", 0.0, time * 1.2).set_ease(Tween.EASE_IN)
	_tween.tween_method(_roll, _shown, value, time)
	_tween.tween_method(func(v: float) -> void: _trail = v, _trail, value, time * 1.6).set_delay(0.25)


func _roll(value: float) -> void:
	_shown = value
	queue_redraw()


func _process(_delta: float) -> void:
	if _tween and _tween.is_running():
		queue_redraw()


# Where text and bar stand, beside the portrait.
func _text_room() -> Rect2:
	var taken := PORTRAIT_WIDTH - 6 if _portrait else 0.0
	return Rect2(INSET if mirrored else INSET + taken, 0, size.x - 2 * INSET - taken, size.y)


func _bar(share: float, color: Color) -> void:
	var room := _text_room()
	var width := room.size.x * clampf(share, 0, 1)
	draw_rect(Rect2(room.end.x - width if mirrored else room.position.x, size.y - 11, width, 5), color)


func _draw() -> void:
	var font := get_theme_default_font()
	var align := HORIZONTAL_ALIGNMENT_RIGHT if mirrored else HORIZONTAL_ALIGNMENT_LEFT
	var room := _text_room()
	var left := room.position.x
	var shrink := minf(1.0, room.size.x / font.get_string_size(title, align, -1, TITLE_SIZE).x) if title else 1.0
	draw_string(font, Vector2(left, 17), title, align, room.size.x + 1, floori(TITLE_SIZE * shrink), Color(rim.lightened(0.5), 0.95))
	var letters := int(NUMBER_SIZE * (1.0 + SWELL * _pulse))
	draw_string(NUMBERS, Vector2(left, size.y - 16), str(roundi(_shown)), align, room.size.x, letters,
			Color.WHITE.lerp(HURT, _pulse))
	_bar(1.0, Color(1, 1, 1, 0.1))
	_bar(_trail / _full, Color(1.0, 0.85, 0.4, 0.9))
	_bar(_shown / _full, rim)
