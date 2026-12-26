class_name OwnLook
## The pictures of their own that the player gave the builds of the roguelike's "My Duelist" (own-duelist.js), kept in
## user://looks on this device only. A look is the square the player cut out (look_editor.gd), which every place shows
## like a duelist's picture. Beside it lie the whole picture and `at` and `zoom` of the square, as CardPictures.part reads
## them: the duelist's own page shows more of it, and the square can be cut anew.

const FOLDER := "user://looks"
const WHOLE := ".whole.jpg"
const VIEW := ".json"
const SIDE := 768 # of the square, in pixels
const QUALITY := 0.95
## Faces are rather high up.
const FIRST := {"at": Vector2(0.5, 0.1), "zoom": 1.0}


static func is_own(file: String) -> bool:
	return file.begins_with(FOLDER)


## Keeps the picture just picked, whole; returns its file, or "" when it cannot be read. Of the others only those in
## `worn` stay: the looks of the duelist's builds.
static func keep(worn: Array) -> String:
	var file := PickedPicture.keep_in(FOLDER)
	if file:
		_clear(worn + [file])
	return file


static func _stem(file: String) -> String:
	return file.get_file().get_slice(".", 0)


static func _beside(file: String, ending: String) -> String:
	return FOLDER.path_join(_stem(file) + ending)


static func _clear(kept: Array) -> void:
	var stems := kept.map(_stem)
	for name in DirAccess.get_files_at(FOLDER):
		if _stem(name) not in stems:
			DirAccess.remove_absolute(FOLDER.path_join(name))


## The whole picture a look was cut from; the look itself when it never was.
static func whole(file: String) -> String:
	var found := _beside(file, WHOLE)
	return found if FileAccess.file_exists(found) else file


## Which part of the whole picture the look shows: {at, zoom}.
static func view(file: String) -> Dictionary:
	var saved: Variant = null
	if FileAccess.file_exists(_beside(file, VIEW)):
		saved = JSON.parse_string(FileAccess.get_file_as_string(_beside(file, VIEW)))
	return {"at": Vector2(saved.at[0], saved.at[1]), "zoom": saved.zoom} if saved is Dictionary else FIRST.duplicate()


## Cuts a new look out of a look's whole picture and returns its file: another name, so that no screen shows the old one.
static func crop(file: String, shown: Dictionary, worn: Array) -> String:
	var source := whole(file)
	var picture := Image.load_from_file(source)
	if not picture:
		return file
	var made := FOLDER.path_join("%d.jpg" % int(Time.get_unix_time_from_system() * 1000))
	DirAccess.copy_absolute(source, _beside(made, WHOLE))
	var list := FileAccess.open(_beside(made, VIEW), FileAccess.WRITE)
	list.store_string(JSON.stringify({"at": [shown.at.x, shown.at.y], "zoom": shown.zoom}))
	list.close()
	var square := picture.get_region(Rect2i(CardPictures.part(shown, picture.get_size(), Vector2.ONE)))
	square.resize(SIDE, SIDE, Image.INTERPOLATE_LANCZOS)
	square.save_jpg(made, QUALITY)
	_clear(worn + [made])
	return made


## Fills a picture of any shape with as much of the look's whole picture as fits, around the square.
static func fill(picture: TextureRect, file: String) -> void:
	PictureBook.fetch(whole(file), func(texture: Texture2D) -> void:
		var size := texture.get_size()
		var middle := CardPictures.part(view(file), size, Vector2.ONE).get_center()
		var part := AtlasTexture.new()
		part.atlas = texture
		part.region = CardPictures.part({"at": Vector2.ZERO, "zoom": 1.0}, size, picture.size)
		part.region.position = (middle - part.region.size / 2).clamp(Vector2.ZERO, size - part.region.size)
		picture.texture = part)
