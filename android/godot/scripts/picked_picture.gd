class_name PickedPicture
## The picture the player just chose. The app's native part (tools/godot/ios/PicturePicker.mm) puts it at FILE, upright
## and shrunk to what the display can show; whoever asked for it then keeps it under a name of its own.

const FILE := "user://picked.jpg"
const KIND := ".jpg"
## Who is in it, white on black: the native part adds this file where iOS finds somebody.
const OUTLINE := "user://picked-outline.jpg"
const OUTLINE_KIND := ".outline.jpg"


## FILE as the native part knows it.
static func path() -> String:
	return ProjectSettings.globalize_path(FILE)


static func outline_path() -> String:
	return ProjectSettings.globalize_path(OUTLINE)


## Moves the picture into `folder` and returns its new file, or "" when it cannot be read. `prefix` begins its name.
static func keep_in(folder: String, prefix := "") -> String:
	if not FileAccess.file_exists(FILE) or Image.load_from_file(FILE) == null:
		return ""
	DirAccess.make_dir_recursive_absolute(folder)
	var file := folder.path_join("%s%d%s" % [prefix, int(Time.get_unix_time_from_system() * 1000), KIND])
	return file if DirAccess.rename_absolute(FILE, file) == OK else ""


## Moves the outline to the picture it belongs to and returns its file, or "" when there is none.
static func keep_outline(picture: String) -> String:
	var file := picture.trim_suffix(KIND) + OUTLINE_KIND
	if FileAccess.file_exists(OUTLINE) and DirAccess.rename_absolute(OUTLINE, file) == OK:
		return file
	return ""
