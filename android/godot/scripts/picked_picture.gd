class_name PickedPicture
## The picture the player just chose. The app's native part (tools/godot/ios/PicturePicker.mm) puts it at FILE, upright
## and shrunk to what the display can show; whoever asked for it then keeps it under a name of its own.

const FILE := "user://picked.jpg"
const KIND := ".jpg"


## FILE as the native part knows it.
static func path() -> String:
	return ProjectSettings.globalize_path(FILE)


## Moves the picture into `folder` and returns its new file, or "" when it cannot be read. `prefix` begins its name.
static func keep_in(folder: String, prefix := "") -> String:
	if not FileAccess.file_exists(FILE) or Image.load_from_file(FILE) == null:
		return ""
	DirAccess.make_dir_recursive_absolute(folder)
	var file := folder.path_join("%s%d%s" % [prefix, int(Time.get_unix_time_from_system() * 1000), KIND])
	return file if DirAccess.rename_absolute(FILE, file) == OK else ""
