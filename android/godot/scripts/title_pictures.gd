class_name TitlePictures
## The pictures the player put behind the title, kept in user://title on this device only. The app's native part
## (tools/godot/ios/PicturePicker.mm) puts a picture from Photos or the clipboard at INCOMING, upright and shrunk.

const FOLDER := "user://title"
const INCOMING := "user://title/incoming.jpg"
const KIND := ".jpg"
## Every picture of the title is read when its turn comes; more than these would never be seen.
const MOST := 12


## The files of all pictures, the oldest first.
static func all() -> Array[String]:
	var files: Array[String] = []
	for name in DirAccess.get_files_at(FOLDER) if DirAccess.dir_exists_absolute(FOLDER) else PackedStringArray():
		var file := FOLDER.path_join(name)
		if name.ends_with(KIND) and file != INCOMING:
			files.append(file)
	files.sort()
	return files


static func is_full() -> bool:
	return all().size() >= MOST


## Where the native part shall write the next picture.
static func place_for_new() -> String:
	DirAccess.make_dir_recursive_absolute(FOLDER)
	return ProjectSettings.globalize_path(INCOMING)


## Keeps the picture that arrived; false when it cannot be read.
static func keep() -> bool:
	if Image.load_from_file(INCOMING) == null:
		return false
	var name := "%d%s" % [int(Time.get_unix_time_from_system() * 1000), KIND]
	return DirAccess.rename_absolute(INCOMING, FOLDER.path_join(name)) == OK


static func remove(file: String) -> void:
	DirAccess.remove_absolute(file)
