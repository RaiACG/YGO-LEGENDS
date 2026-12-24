class_name Home
extends Control
## The main menu: the player's record on top, the deck in use over its key art, the large DUEL button, and tiles for
## everything else.

signal asked(what: String)

const GOLD := Hud.GOLD
const BLUE := Hud.BLUE
const VIOLET := Color(0.62, 0.22, 1.0)
const GAP := Hud.MARGIN
const BAR_HEIGHT := 60.0
const FOOT := 20.0
const PLATE_HEIGHT := 88.0
const ENTRANCE := 0.5
const ENTRANCE_STEP := 0.06
## The share of a wide display that the tiles take.
const TILES_SHARE := 0.43
## How far a tile's monster reaches over its pane.
const HEADROOM := 22.0
## The tiles: [title, line below, monster, its stance (menu_tile.gd), colour, what it asks for (nothing: not there yet)].
const TILES := [
	["ROGUELIKE", "Nine duels, one run", 46986414, Vector3(0.72, 0.0, 1.35), VIOLET, "run"],
	["QUICK DUEL", "A surprise opponent", 74677422, Vector3(0.74, 0.16, 1.3), Color(1.0, 0.2, 0.24), "quick"],
	["DECKS", "Pick your deck", 89631139, Vector3(0.78, 0.0, 1.4), Color(0.1, 0.55, 1.0), "decks"],
	["GALLERY", "Over-Frame art", 88570003, Vector3(0.76, 0.02, 1.25), Color(1.0, 0.6, 0.08), "gallery"],
]

var _hud: Hud
var _safe := Rect2()
var _moved := 0


func _init(hud: Hud, area: Rect2, deck: Dictionary, version: String) -> void:
	_hud = hud
	_safe = area
	mouse_filter = MOUSE_FILTER_IGNORE
	_add_bar(deck)
	_add_deck(deck)
	_add_tiles()
	var label := hud.text_label("v%s" % version, 12, Color(1, 1, 1, 0.6))
	label.position = Vector2(_safe.position.x + 2, _safe.end.y - FOOT + 4)
	add_child(label)


static func _is_tall(area: Rect2) -> bool:
	return area.size.y > area.size.x


## Where the monster of the key art stands: large on the free side of a wide display, in the upper half of a tall one.
static func art_spot(area: Rect2, view: Vector2) -> Rect2:
	var side := view.x * 1.12 if _is_tall(area) else view.y * 1.06
	var middle := Vector2(view.x * 0.53, area.position.y + side * 0.46)
	if not _is_tall(area):
		middle = Vector2(area.position.x + area.size.x * (TILES_SHARE + 1.0) / 2, view.y * 0.5)
	return Rect2(middle - Vector2.ONE * side / 2, Vector2.ONE * side)


## The free place over the key art.
static func showcase_area(area: Rect2) -> Rect2:
	var top := BAR_HEIGHT + GAP
	if _is_tall(area):
		return Rect2(area.position + Vector2(0, top), Vector2(area.size.x, area.size.y * 0.44 - top))
	return Rect2(area.position + Vector2(area.size.x * (TILES_SHARE + 0.02), top),
			Vector2(area.size.x * (0.98 - TILES_SHARE), area.size.y - top - PLATE_HEIGHT - FOOT - GAP))


# Slides a part in from `from` (its way to the resting place), one part after the other.
func _enter(part: Control, from: Vector2) -> void:
	var rest := part.position
	part.position = rest + from
	part.modulate.a = 0
	add_child(part)
	var tween := part.create_tween().set_parallel()
	var delay := _moved * ENTRANCE_STEP
	_moved += 1
	tween.tween_property(part, "position", rest, ENTRANCE).set_delay(delay) \
			.set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tween.tween_property(part, "modulate:a", 1.0, ENTRANCE * 0.6).set_delay(delay)


func _put(parent: Control, text: String, size_of: int, color: Color, place: Rect2, headline := false) -> Label:
	var label := _hud.text_label(text, size_of, color)
	if headline:
		label.add_theme_font_override("font", _hud.headline)
	label.position = place.position
	label.size = place.size
	label.clip_text = true
	label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	parent.add_child(label)
	return label


static func _count(number: int, one: String, many: String) -> String:
	return "%d %s" % [number, one if number == 1 else many]


func _add_bar(deck: Dictionary) -> void:
	var plate := CutPanel.new(Color(GOLD, 0.9), 14.0)
	plate.position = _safe.position
	plate.size = Vector2(minf(290.0, _safe.size.x - BAR_HEIGHT - GAP), BAR_HEIGHT)
	var portrait := Portrait.new(_hud, int(deck.ace), 0.0, 12.0)
	portrait.size = Vector2(BAR_HEIGHT - 8, BAR_HEIGHT - 8)
	portrait.position = Vector2(4, 4)
	plate.add_child(portrait)
	var left := BAR_HEIGHT + 6
	var room := plate.size.x - left - 14
	_put(plate, "DUELIST", 19, Color.WHITE, Rect2(left, 6, room, 26), true)
	var record := _put(plate, "%s  ·  %s" % [_count(Profile.wins, "win", "wins"), _count(Profile.losses, "loss", "losses")], 12,
			Color(1, 1, 1, 0.7), Rect2(left, 32, room, 18))
	record.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	var level := _put(plate, "LV %d" % Profile.level(), 15, GOLD, Rect2(left, 8, room, 22))
	level.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	for part: Array in [[1.0, Color(1, 1, 1, 0.14)], [Profile.progress(), GOLD]]:
		var bar := ColorRect.new()
		bar.color = part[1]
		bar.position = Vector2(left, BAR_HEIGHT - 9)
		bar.size = Vector2(room * part[0], 3)
		plate.add_child(bar)
	_enter(plate, Vector2(0, -BAR_HEIGHT))
	var gear := IconButton.new("gear", GOLD)
	gear.size = Vector2.ONE * (BAR_HEIGHT - 8)
	gear.position = Vector2(_safe.end.x - gear.size.x, _safe.position.y + 4)
	gear.pressed.connect(asked.emit.bind("settings"))
	_enter(gear, Vector2(0, -BAR_HEIGHT))


# The deck in use and the way into a duel, below the key art.
func _add_deck(deck: Dictionary) -> void:
	var area := showcase_area(_safe)
	var top := area.end.y + GAP
	var width := area.size.x - 2 * GAP if not _is_tall(_safe) else _safe.size.x
	var left := _safe.end.x - width
	var duel := CutButton.new("DUEL", GOLD)
	duel.primary = true
	duel.face = _hud.headline
	duel.font_size = 46 if width > 400 else 36
	duel.size = Vector2(width * 0.46, PLATE_HEIGHT)
	duel.position = Vector2(left + width - duel.size.x, top)
	duel.pressed.connect(asked.emit.bind("duel"))
	var plate := CutPanel.new(Color(BLUE.lightened(0.3), 0.9), 14.0)
	plate.size = Vector2(width - duel.size.x - GAP, PLATE_HEIGHT)
	plate.position = Vector2(left, top)
	var room := plate.size.x - 28
	_put(plate, "YOUR DECK", 12, GOLD, Rect2(14, 9, room, 18))
	var letters := int(minf(room / (deck.title.length() * MenuTile.SMALL_LETTER), 19.0))
	_put(plate, deck.title, letters, Color.WHITE, Rect2(14, 26, room, 28))
	_put(plate, "%d cards  ·  tap to change" % int(deck.size), 12, Color(1, 1, 1, 0.65), Rect2(14, 56, room, 18))
	_hud.on_tap(plate, asked.emit.bind("decks"))
	_enter(plate, Vector2(0, PLATE_HEIGHT))
	_enter(duel, Vector2(0, PLATE_HEIGHT))


# The most letters a title and a line have among the tiles of one width.
func _longest_words(width: float, places: Array) -> Vector2:
	var longest := Vector2.ZERO
	for i in TILES.size():
		if is_equal_approx(places[i].size.x, width):
			longest = longest.max(Vector2(TILES[i][0].length(), TILES[i][1].length()))
	return longest


func _add_tiles() -> void:
	var tall := _is_tall(_safe)
	var width := _safe.size.x if tall else _safe.size.x * TILES_SHARE
	var top := BAR_HEIGHT + GAP + HEADROOM
	if tall:
		top = showcase_area(_safe).end.y - _safe.position.y + PLATE_HEIGHT + GAP + HEADROOM
	var height := _safe.size.y - top - FOOT
	# The campaign is the largest, a quick duel next, and two small ones share the last row.
	var gap := GAP + HEADROOM * 0.6
	var rows := [height * 0.38 - gap, height * 0.33 - gap, height * 0.29]
	var half := (width - GAP) / 2
	var second: float = rows[0] + gap
	var third: float = second + rows[1] + gap
	var places := [
		Rect2(0, 0, width, rows[0]), Rect2(0, second, width, rows[1]), Rect2(0, third, half, rows[2]),
		Rect2(half + GAP, third, half, rows[2]),
	]
	for i in TILES.size():
		var entry: Array = TILES[i]
		var tile := MenuTile.new(_hud, entry, HEADROOM, _longest_words(places[i].size.x, places))
		tile.position = places[i].position + _safe.position + Vector2(0, top - HEADROOM)
		_enter(tile, Vector2(-width * 0.4, 0))
		tile.size = places[i].size + Vector2(0, HEADROOM)
		if entry[5]:
			tile.pressed.connect(asked.emit.bind(entry[5]))
