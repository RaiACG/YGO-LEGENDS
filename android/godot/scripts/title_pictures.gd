class_name TitlePictures
## The pictures the player put behind the title and the home screen, kept in user://title on this device only.

const FOLDER := "user://title"
## Every picture of the title is read when its turn comes; more than these would never be seen.
const MOST := 12


## The files of all pictures, the oldest first.
static func all() -> Array[String]:
	var files: Array[String] = []
	if DirAccess.dir_exists_absolute(FOLDER):
		for name in DirAccess.get_files_at(FOLDER):
			if name.ends_with(PickedPicture.KIND):
				files.append(FOLDER.path_join(name))
	files.sort()
	return files


static func is_full() -> bool:
	return all().size() >= MOST


## Keeps the picture just picked; false when it cannot be read.
static func keep() -> bool:
	return PickedPicture.keep_in(FOLDER) != ""


static func remove(file: String) -> void:
	DirAccess.remove_absolute(file)
