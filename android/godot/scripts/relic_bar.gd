class_name RelicBar
extends Control
## The relics of one side during a roguelike duel, as small pictures beside its Life Points. A relic the player can use
## now glows and stands first; one that acts lights up. A tap on any of them asks for its closer look.

signal tapped(item: Dictionary)
## The last tile was tapped, which stands for the relics there is no room for.
signal all_asked

const FRAMED := preload("res://shaders/framed.gdshader")
const TILE := 44.0
const SMALL_TILE := 30.0
const GAP := 5.0
const CORNER := 7.0
const RIM := 1.5
const GLOW_TIME := 0.7
const GLOW := 1.5
const ACT_SCALE := 1.45
const ACT_TIME := 0.5
const DIMMED := Color(0.72, 0.76, 0.86)
## A usable relic steps out of the line, in a halo, with a word on it.
const STEP_OUT := 9.0
const HALO := 7.0
const HALO_CORNER := 11.0
const USE_HEIGHT := 14.0

var relics: Array = []
var _hud: Hud
var _tile := TILE
var _usable: Array = []
var _room := 0
var _across := true
var _toward := Vector2.ONE
var _tiles := {}


func _init(hud: Hud, small: bool) -> void:
	_hud = hud
	_tile = SMALL_TILE if small else TILE
	mouse_filter = MOUSE_FILTER_IGNORE


## Lines the tiles up from `corner` into `room` points, side by side or in a column; `toward` is -1 for left or up.
func place(corner: Vector2, room: float, across: bool, toward: float) -> void:
	position = corner
	_room = maxi(int((room + GAP) / (_tile + GAP)), 1)
	_across = across
	_toward = Vector2(toward, 1) if across else Vector2(1, toward)
	_build()


func show_relics(items: Array) -> void:
	relics = items
	_usable = []
	_build()


## Marks the relics whose keys are given as ready to use.
func offer(keys: Array) -> void:
	if keys != _usable:
		_usable = keys
		_build()


## Lights a relic up for a moment: it just did something.
func act(key: String) -> void:
	var tile: Control = _tiles.get(key, _tiles.get(""))
	if not tile:
		return
	tile.z_index = 1
	var tween := tile.create_tween()
	tween.tween_property(tile, "scale", Vector2.ONE * ACT_SCALE, ACT_TIME * 0.25).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.parallel().tween_property(tile, "modulate", Color.WHITE * GLOW, ACT_TIME * 0.25)
	tween.tween_property(tile, "scale", Vector2.ONE, ACT_TIME * 0.75)
	tween.parallel().tween_property(tile, "modulate", Color.WHITE, ACT_TIME * 0.75)
	tween.tween_property(tile, "z_index", 0, 0)


func _build() -> void:
	for child in get_children():
		child.queue_free()
	_tiles.clear()
	var is_usable := func(item: Dictionary) -> bool: return item.id in _usable
	var ordered := relics.filter(is_usable) + relics.filter(func(item: Dictionary) -> bool: return item.id not in _usable)
	var shown := ordered.size() if ordered.size() <= _room else _room - 1
	for i in shown:
		_add_tile(i, ordered[i])
	if shown < ordered.size():
		_add_rest(shown, ordered.size() - shown)


func _pane(index: int, color: Color) -> CutPanel:
	var pane := CutPanel.new(color, CORNER)
	pane.size = Vector2.ONE * _tile
	pane.pivot_offset = pane.size / 2
	var along := index * (_tile + GAP)
	pane.position = (Vector2(along, 0) if _across else Vector2(0, along)) * _toward
	# Lines that grow to the left or upwards begin with a whole tile there.
	pane.position -= Vector2(_tile if _toward.x < 0 else 0.0, _tile if _toward.y < 0 else 0.0)
	pane.mouse_filter = MOUSE_FILTER_STOP
	add_child(pane)
	return pane


func _add_tile(index: int, item: Dictionary) -> void:
	var usable: bool = item.id in _usable
	var pane := _pane(index, Hud.GOLD if usable else Color(RunCell.RELIC, 0.8))
	var picture := RunCell.make_picture(item, RunCell.RELIC, _hud)
	picture.position = Vector2(RIM, RIM)
	picture.size = pane.size - Vector2.ONE * RIM * 2
	for look: ShaderMaterial in [picture.material, picture.get_child(0).material]:
		CutPanel.frame(look, picture.position, pane.size, CORNER)
	picture.self_modulate = Color.WHITE if usable else DIMMED
	pane.add_child(picture)
	_tiles[item.id] = pane
	_hud.on_tap(pane, func() -> void: tapped.emit(item))
	if usable:
		_invite(pane)


# Shows that the relic waits to be used.
func _invite(pane: CutPanel) -> void:
	pane.position += Vector2(0, -STEP_OUT) if _across else Vector2(STEP_OUT, 0)
	var halo := CutPanel.new(Hud.GOLD, HALO_CORNER)
	halo.fill = Color(Hud.GOLD, 0.45)
	halo.fill_end = halo.fill
	halo.position = -Vector2.ONE * HALO
	halo.size = pane.size + Vector2.ONE * HALO * 2
	halo.show_behind_parent = true
	halo.mouse_filter = MOUSE_FILTER_IGNORE
	pane.add_child(halo)
	var strip := ColorRect.new()
	strip.color = Hud.GOLD
	strip.position = Vector2(RIM, pane.size.y - USE_HEIGHT - RIM)
	strip.size = Vector2(pane.size.x - RIM * 2, USE_HEIGHT)
	strip.mouse_filter = MOUSE_FILTER_IGNORE
	pane.add_child(strip)
	var word := _hud.text_label("USE", 11, CutButton.DARK_INK)
	word.add_theme_color_override("font_shadow_color", Color.TRANSPARENT)
	word.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	word.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	word.size = strip.size
	strip.add_child(word)
	var tween := halo.create_tween().set_loops()
	tween.tween_property(halo, "modulate:a", 0.35, GLOW_TIME).set_trans(Tween.TRANS_SINE)
	tween.tween_property(halo, "modulate:a", 1.0, GLOW_TIME).set_trans(Tween.TRANS_SINE)


func _add_rest(index: int, count: int) -> void:
	var pane := _pane(index, Color(RunCell.RELIC, 0.8))
	var label := _hud.text_label("+%d" % count, 15, Color.WHITE)
	label.size = pane.size
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	pane.add_child(label)
	_tiles[""] = pane
	_hud.on_tap(pane, all_asked.emit)
