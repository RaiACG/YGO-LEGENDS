class_name CardPictures
## The player's own artworks for cards, kept in user://card-pictures on this device only: the pictures and a list that
## says for each card {file, outline, style, at, zoom, wide}. compose() puts an artwork on its card's scan.

const FOLDER := "user://card-pictures"
const LIST := "user://card-pictures/list.json"
const FRESH := "user://card-pictures/list-new.json"
## `style`: the picture in the card's artwork window, or over the whole card.
const IN_FRAME := "frame"
const WHOLE := "whole"
## The artwork's window on every scan, as shares of its size, and the wider one of a Pendulum Monster.
const WINDOW := Rect2(96 / 813.0, 215 / 1185.0, 622 / 813.0, 621 / 1185.0)
const WIDE_WINDOW := Rect2(52 / 813.0, 211 / 1185.0, 708 / 813.0, 525 / 1185.0)
## `at`: which part of a picture that is larger than its window shows, from 0 to 1. Faces are rather high up.
const FIRST_AT := Vector2(0.5, 0.2)
const ZOOMS: Array[float] = [1.0, 1.2, 1.45, 1.75, 2.1, 2.5, 3.0]
## A card with an own artwork is kept larger than the scans, so that the picture stays sharp on the largest cards shown.
const DETAIL := 1.5
## The longer side of a monster cut out of its picture, in pixels.
const CUT_SIDE := 640.0
## The same for the background continued behind it, as tools/godot/card_layers.py makes it for the game's own cards. A
## power of two.
const BEHIND_SIDE := 128
const NEAREST := 4.0
const LEAST := 0.0001
const GROWN := 2
## Half seen parts belong to the monster or do not (firm() in finish.gdshaderinc).
const FIRM := Vector2(0.3, 0.6)

static var _list := {}
# The monsters cut out of the pictures in use, by card.
static var _figures := {}
static var _behinds := {}


static func read() -> void:
	var saved: Variant = JSON.parse_string(FileAccess.get_file_as_string(LIST)) if FileAccess.file_exists(LIST) else null
	_list = {}
	if saved is Dictionary:
		for code: String in saved:
			var entry: Dictionary = saved[code]
			if FileAccess.file_exists(entry.file):
				entry.at = Vector2(entry.at[0], entry.at[1])
				_list[code.to_int()] = entry


# Writes a new file first: a phone that stops in the middle must not lose the list.
static func _save() -> void:
	var saved := {}
	for code: int in _list:
		var entry: Dictionary = _list[code].duplicate()
		entry.at = [entry.at.x, entry.at.y]
		saved[str(code)] = entry
	var file := FileAccess.open(FRESH, FileAccess.WRITE)
	if not file or not file.store_string(JSON.stringify(saved)):
		push_error("The list of card pictures could not be saved.")
		return
	file.close()
	DirAccess.rename_absolute(FRESH, LIST)


static func has(code: int) -> bool:
	return _list.has(code)


## The cards with an own artwork, the last one first.
static func codes() -> Array:
	var all := _list.keys()
	all.reverse()
	return all


## A copy of what is known of a card's own artwork, empty when it has none.
static func of(code: int) -> Dictionary:
	return _list.get(code, {}).duplicate()


## Gives a card the picture just picked, or returns false when it cannot be read.
static func keep(code: int) -> bool:
	var file := PickedPicture.keep_in(FOLDER, "%d-" % code)
	if not file:
		return false
	var style: String = of(code).get("style", IN_FRAME)
	remove(code)
	_list[code] = {
		"file": file, "outline": PickedPicture.keep_outline(file), "style": style, "at": FIRST_AT, "zoom": ZOOMS[0],
		"wide": CardFacts.is_wide(code),
	}
	_save()
	return true


static func change(code: int, entry: Dictionary) -> void:
	_list[code] = entry.duplicate()
	_save()


static func remove(code: int) -> void:
	if has(code):
		DirAccess.remove_absolute(_list[code].file)
		if _list[code].outline:
			DirAccess.remove_absolute(_list[code].outline)
		_figures.erase(code)
		_behinds.erase(code)
		_list.erase(code)
		_save()


## Where on the card the picture is, as shares of the card's size.
static func window(entry: Dictionary) -> Rect2:
	if entry.style == WHOLE:
		return Rect2(0, 0, 1, 1)
	return WIDE_WINDOW if entry.wide else WINDOW


## The part of a picture of `size` that fills a window of the shape `room`.
static func part(entry: Dictionary, size: Vector2, room: Vector2) -> Rect2:
	var shown := room * minf(size.x / room.x, size.y / room.y) / float(entry.zoom)
	return Rect2((size - shown) * entry.at, shown)


## The monster alone, cut out of the part of the picture its card shows, or null when the phone found nobody in it.
static func cut_out(entry: Dictionary) -> Image:
	var light := Image.load_from_file(entry.outline) if entry.outline else null
	var picture := Image.load_from_file(entry.file) if light else null
	if not picture:
		return null
	var room := window(entry).size * Vector2(Places.CARD.x, Places.CARD.y)
	var size := Vector2i(room / maxf(room.x, room.y) * CUT_SIDE)
	light = _shown_part(entry, light, size)
	light.convert(Image.FORMAT_L8)
	picture = _shown_part(entry, picture, size)
	picture.convert(Image.FORMAT_RGBA8)
	var pixels := picture.get_data()
	var alphas := light.get_data()
	for i in alphas.size():
		pixels[i * 4 + 3] = alphas[i]
	return Image.create_from_data(size.x, size.y, false, Image.FORMAT_RGBA8, pixels)


static func _shown_part(entry: Dictionary, picture: Image, size: Vector2i) -> Image:
	var shown := picture.get_region(Rect2i(part(entry, picture.get_size(), size)))
	shown.resize(size.x, size.y, Image.INTERPOLATE_LANCZOS)
	return shown


## The background behind a monster of cut_out(), filled from around it; its alpha is where the monster hides it.
static func continue_behind(monster: Image) -> Image:
	var level := monster.duplicate() as Image
	level.resize(BEHIND_SIDE, BEHIND_SIDE, Image.INTERPOLATE_LANCZOS)
	level.convert(Image.FORMAT_RGBAF)
	var hidden := level.duplicate() as Image
	for y in BEHIND_SIDE:
		for x in BEHIND_SIDE:
			var color := level.get_pixel(x, y)
			var seen := 1.0 - _hides(hidden, x, y)
			level.set_pixel(x, y, Color(color.r * seen, color.g * seen, color.b * seen, seen))
	# From here on colours are multiplied by how much of them was seen. Ever smaller pictures reach ever further in.
	var levels: Array[Image] = [level]
	while level.get_width() > 1:
		level = level.duplicate()
		level.resize(level.get_width() / 2, level.get_width() / 2, Image.INTERPOLATE_BILINEAR)
		_change_each(level, func(color: Color, _x: int, _y: int) -> Color:
			return color * (minf(color.a * NEAREST, 1.0) / maxf(color.a, LEAST)))
		levels.append(level)
	var filled: Image = levels.pop_back()
	_change_each(filled, func(color: Color, _x: int, _y: int) -> Color: return color / maxf(color.a, LEAST))
	while levels:
		var finer: Image = levels.pop_back()
		filled.resize(finer.get_width(), finer.get_width(), Image.INTERPOLATE_BILINEAR)
		var coarse := filled.duplicate() as Image
		_change_each(filled, func(_color: Color, x: int, y: int) -> Color:
			var near := finer.get_pixel(x, y)
			return near + coarse.get_pixel(x, y) * (1.0 - near.a))
	_change_each(filled, func(color: Color, x: int, y: int) -> Color: return Color(color, _hides(hidden, x, y)))
	filled.convert(Image.FORMAT_RGBA8)
	return filled


static func _change_each(image: Image, change: Callable) -> void:
	for y in image.get_height():
		for x in image.get_width():
			image.set_pixel(x, y, change.call(image.get_pixel(x, y), x, y))


# The monster reaches GROWN pixels further: right beside it the background still has its colours.
static func _hides(monster: Image, x: int, y: int) -> float:
	var most := 0.0
	for step: Vector2i in [Vector2i.ZERO, Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
		var at := (Vector2i(x, y) + step * GROWN).clampi(0, BEHIND_SIDE - 1)
		most = maxf(most, monster.get_pixelv(at).a)
	return smoothstep(FIRM.x, FIRM.y, most)


## Takes what cut_out() and continue_behind() made for a card; nulls when there is nothing.
static func take_layers(code: int, monster: Image, background: Image) -> void:
	_figures.erase(code)
	_behinds.erase(code)
	if monster:
		monster.generate_mipmaps()
		_figures[code] = ImageTexture.create_from_image(monster)
		_behinds[code] = ImageTexture.create_from_image(background)


static func behind(code: int) -> Texture2D:
	return _behinds.get(code)


static func figure(code: int) -> Texture2D:
	return _figures.get(code)


## The scan with the artwork on it. Small cards keep the scan's size.
static func compose(entry: Dictionary, scan: Image, small: bool) -> Image:
	var picture := Image.load_from_file(entry.file)
	if not picture:
		return scan
	var size := Vector2(scan.get_size()) * (1.0 if small else DETAIL)
	var share := window(entry)
	var place := Rect2i(Rect2(share.position * size, share.size * size))
	picture.convert(Image.FORMAT_RGB8)
	picture = _shown_part(entry, picture, place.size)
	var card: Image = scan
	card.convert(Image.FORMAT_RGB8)
	card.resize(int(size.x), int(size.y), Image.INTERPOLATE_LANCZOS)
	card.blit_rect(picture, Rect2i(Vector2i.ZERO, place.size), place.position)
	return card
