class_name CardPictures
## The player's own artworks for cards, kept in user://card-pictures on this device only: the pictures and a list that
## says for each card {file, style, at, zoom, wide}. compose() puts an artwork on its card's scan.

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

static var _list := {}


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


## Gives a card the picture just picked, or returns false when it cannot be read. `wide`: a Pendulum Monster.
static func keep(code: int, wide: bool) -> bool:
	var file := PickedPicture.keep_in(FOLDER, "%d-" % code)
	if not file:
		return false
	var style: String = of(code).get("style", IN_FRAME)
	remove(code)
	_list[code] = {"file": file, "style": style, "at": FIRST_AT, "zoom": ZOOMS[0], "wide": wide}
	_save()
	return true


static func change(code: int, entry: Dictionary) -> void:
	_list[code] = entry.duplicate()
	_save()


static func remove(code: int) -> void:
	if has(code):
		DirAccess.remove_absolute(_list[code].file)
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


## The scan with the artwork on it. Small cards keep the scan's size.
static func compose(entry: Dictionary, scan: Image, small: bool) -> Image:
	var picture := Image.load_from_file(entry.file)
	if not picture:
		return scan
	var size := Vector2(scan.get_size()) * (1.0 if small else DETAIL)
	var share := window(entry)
	var place := Rect2i(Rect2(share.position * size, share.size * size))
	picture.convert(Image.FORMAT_RGB8)
	picture = picture.get_region(Rect2i(part(entry, picture.get_size(), place.size)))
	picture.resize(place.size.x, place.size.y, Image.INTERPOLATE_LANCZOS)
	var card: Image = scan
	card.convert(Image.FORMAT_RGB8)
	card.resize(int(size.x), int(size.y), Image.INTERPOLATE_LANCZOS)
	card.blit_rect(picture, Rect2i(Vector2i.ZERO, place.size), place.position)
	return card
