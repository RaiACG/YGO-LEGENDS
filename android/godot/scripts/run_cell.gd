class_name RunCell
extends Control
## One item of a roguelike screen: a card, a relic, a pack, a duelist or a word to choose, with its price and its marks.
## Items are listed in android/web/src/duel-link/campaign-items.js.

signal tapped
signal held

const FRAMED := preload("res://shaders/framed.gdshader")
const STAGE := preload("res://shaders/stage.gdshader")
const HOLD_TIME := 0.4
const RELIC_FOOT := 48.0 # two lines of its name
const CORNER := 10.0
const PACK_MARGIN := 9
const RIM := 1.5
const PICTURE_INSET := Vector2(3, RIM) # inside the frame, whose left side is a bar
const TALL_FOOT := 64.0
const PRICE_HEIGHT := 24.0
const RELIC := Color(0.72, 0.5, 1.0)
const DARK := Color(0.02, 0.03, 0.06, 0.82)
const FADED := Color(0.42, 0.45, 0.55)
## A locked duelist stands in the dark; how to unlock them stays bright.
const SHADOWED := Color(0.3, 0.32, 0.42)
## Height for a width, by kind.
const SHAPES := {"card": 1185.0 / 813.0, "pack": 1.68, "relic": 0.97, "person": 1.12}
const WORD_HEIGHT := 54.0
const ROOM_FOR_TWO_LINES := 30.0

var item: Dictionary
var _hud: Hud
var _color: Color
var _stage: TextureRect
var _press := 0


func _init(hud: Hud, what: Dictionary, width: float, color: Color) -> void:
	_hud = hud
	item = what
	_color = RELIC if item.kind == "relic" else color
	custom_minimum_size = Vector2(width, height_of(item, width))
	size = custom_minimum_size
	mouse_filter = MOUSE_FILTER_PASS
	hud.on_tap(self, func() -> void:
		if _press >= 0:
			tapped.emit())
	_build()
	if (item.get("locked") and not item.has("unlock")) or item.get("sold"):
		modulate = FADED


static func height_of(what: Dictionary, width: float) -> float:
	if what.kind == "word":
		return WORD_HEIGHT
	return width * SHAPES[what.kind] + _foot_of(what) + (PRICE_HEIGHT + 4 if what.has("price") else 0.0)


# The room below the picture: for the name, and for a line about it where there is one.
static func _foot_of(what: Dictionary) -> float:
	return {"card": 0.0, "relic": RELIC_FOOT}.get(what.kind, TALL_FOOT)


func _build() -> void:
	match item.kind:
		"word":
			_build_word()
			return
		"card":
			var picture := _hud.card_picture(int(item.id), item.get("small", false))
			picture.size = Vector2(size.x, size.x * SHAPES.card)
			add_child(picture)
			if item.get("small") or item.get("badge"):
				# Master Duel's rarity.
				var rarity := Finish.rarity(int(item.id))
				if rarity:
					_add_mark(rarity, CardFacts.COLORS[rarity], picture.size.y)
		_:
			_build_pane()
	if item.has("price"):
		_add_price()
	var count := int(item.get("owned", 0))
	if count:
		_add_mark("×%d" % count, _color)
	elif item.get("fresh"):
		_add_mark("NEW", Hud.GOLD)
	elif item.get("held"):
		_add_mark("HELD", Hud.GOLD)
	elif item.get("locked"):
		_add_mark("LOCKED", Color(0.7, 0.75, 0.85))


func _build_word() -> void:
	var chosen: bool = item.get("chosen", false)
	var pane := _pane(Hud.GOLD if chosen else _color, size)
	if chosen:
		pane.fill_end = Hud.GOLD.darkened(0.68)
	var small: String = item.get("text", "")
	_add_line(item.name, 15, Rect2(8, 4 if small else 0, size.x - 16, 28 if small else int(size.y)))
	if small:
		_add_line(small, 11, Rect2(8, 28, size.x - 16, 20), Color(1, 1, 1, 0.65))


func _pane(color: Color, room: Vector2) -> CutPanel:
	var pane := CutPanel.new(Color(color, 0.85), CORNER)
	pane.size = room
	pane.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(pane)
	return pane


# The picture above, the name on a band below it.
func _build_pane() -> void:
	var picture_height: float = size.x * SHAPES[item.kind]
	var foot := _foot_of(item)
	var room := Vector2(size.x, picture_height + foot)
	_pane(_color, room)
	var stage := make_picture(item, _color, _hud)
	stage.position = PICTURE_INSET
	stage.size = Vector2(size.x - PICTURE_INSET.x - RIM, picture_height)
	for look: ShaderMaterial in [stage.material, stage.get_child(0).material]:
		CutPanel.frame(look, stage.position, room, CORNER)
	add_child(stage)
	_stage = stage
	if item.has("unlock"):
		stage.modulate = SHADOWED
		_add_progress(picture_height)
	var tags: Array = item.get("tags", [])
	# What relics and packs do is for the closer look; their names have both lines.
	var text := "" if item.kind in ["relic", "pack"] else str(item.get("text", ""))
	var line: String = " · ".join(tags) if tags else text
	if item.has("unlock"):
		line = item.unlock.text
	var top := picture_height + 3
	var name_height := foot - 5 if line.is_empty() else 24.0
	_add_line(item.name, 14, Rect2(6, top, size.x - 12, name_height))
	if line:
		_add_line(line, 11, Rect2(6, top + 25, size.x - 12, foot - 30),
				Color(Hud.GOLD if tags or item.has("unlock") else Color.WHITE, 0.85))
	if item.get("curses"):
		var warn := CutPanel.new(Hud.RED, 6.0)
		warn.fill = Hud.RED.darkened(0.7)
		warn.position = Vector2(6, picture_height - 24)
		warn.size = Vector2(size.x - 12, 22)
		warn.mouse_filter = MOUSE_FILTER_IGNORE
		add_child(warn)
		_add_line(" · ".join(item.curses.map(func(curse: Dictionary) -> String: return curse.name)), 11,
				Rect2(warn.position + Vector2(4, 0), warn.size - Vector2(8, 0)), Color(1, 0.8, 0.8))


# How far the player is with a locked duelist's task, where it takes more than one step.
func _add_progress(foot: float) -> void:
	if int(item.unlock.target) > 1:
		_add_mark("%d / %d" % [item.unlock.value, item.unlock.target], Hud.GOLD, foot)


## Shows a relic's picture, or lets go of it while the relic is far from the display.
func show_picture(on: bool) -> void:
	if not _stage or not item.has("art"):
		return
	if on:
		_stage.texture = _hud.artwork(int(item.art))
		_hud.follow(_stage, int(item.art), true)
	else:
		_stage.remove_from_group(Hud.PICTURES)
		_stage.texture = null


## The item's picture on a lit stage, where a duelist without a background stands in the light. A relic shows a card's
## artwork (`art`).
static func make_picture(what: Dictionary, color: Color, hud: Hud) -> TextureRect:
	var picture := TextureRect.new()
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	picture.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	picture.mouse_filter = MOUSE_FILTER_IGNORE
	picture.clip_contents = true
	picture.material = ShaderMaterial.new()
	picture.material.shader = FRAMED
	var backdrop := ColorRect.new()
	backdrop.show_behind_parent = true
	backdrop.mouse_filter = MOUSE_FILTER_IGNORE
	backdrop.set_anchors_preset(PRESET_FULL_RECT)
	var look := ShaderMaterial.new()
	look.shader = STAGE
	look.set_shader_parameter("tint", color)
	backdrop.material = look
	picture.add_child(backdrop)
	if what.kind == "pack":
		# A booster stands on the stage; every one takes the same room, whatever its scan's shape.
		var pack := TextureRect.new()
		pack.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		pack.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		pack.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		pack.mouse_filter = MOUSE_FILTER_IGNORE
		pack.set_anchors_and_offsets_preset(PRESET_FULL_RECT, PRESET_MODE_MINSIZE, PACK_MARGIN)
		picture.add_child(pack)
		PictureBook.fetch(what.picture, func(texture: Texture2D) -> void: pack.texture = texture)
	elif what.has("art"):
		picture.texture = hud.artwork(int(what.art))
		hud.follow(picture, int(what.art), true)
	else:
		PictureBook.fetch(what.get("picture", ""), func(texture: Texture2D) -> void: picture.texture = texture)
	return picture


func _add_price() -> void:
	var place := Rect2(0, size.y - PRICE_HEIGHT, size.x, PRICE_HEIGHT)
	var pill := CutPanel.new(Color(Hud.RED if item.get("dear") and not item.get("sold") else Hud.GOLD, 0.9), 7.0)
	pill.position = place.position
	pill.size = place.size
	pill.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(pill)
	_add_line(item.price, 13, place, Hud.RED.lightened(0.4) if item.get("dear") else Hud.GOLD.lightened(0.3))


# At the top right, unless `foot` tells how far down its lower edge is at the left.
func _add_mark(text: String, color: Color, foot := 0.0) -> void:
	var mark := CutPanel.new(color, 5.0)
	mark.fill = DARK
	mark.fill_end = DARK
	mark.size = Vector2(18 + text.length() * 8, 22)
	mark.position = Vector2(3, foot - mark.size.y - 3) if foot else Vector2(size.x - mark.size.x - 3, 4)
	mark.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(mark)
	_add_line(text, 12, mark.get_rect(), color.lightened(0.5))


func _add_line(text: String, letters: int, place: Rect2, color := Color.WHITE) -> void:
	var label := _hud.text_label(text, letters, color)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	if place.size.y >= ROOM_FOR_TWO_LINES:
		label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	label.add_theme_constant_override("line_spacing", -3)
	label.position = place.position
	label.size = place.size
	add_child(label)


# A finger that stays asks for a closer look.
func _gui_input(event: InputEvent) -> void:
	if not (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed):
		return
	var press := Time.get_ticks_msec()
	_press = press
	await get_tree().create_timer(HOLD_TIME).timeout
	var still: bool = event.global_position.distance_to(get_global_mouse_position()) < Hud.TAP_SLOP
	if _press == press and still and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		_press = -1
		held.emit()
