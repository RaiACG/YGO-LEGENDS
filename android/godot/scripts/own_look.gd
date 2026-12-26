class_name OwnLook
## The picture of their own that the player gave the roguelike's "My Duelist" (android/web/src/duel-link/own-duelist.js),
## kept in user://looks on this device only.

const FOLDER := "user://looks"


## Keeps the picture just picked in place of the last one; returns its file, or "" when it cannot be read.
static func keep() -> String:
	var file := PickedPicture.keep_in(FOLDER)
	if file:
		for name in DirAccess.get_files_at(FOLDER):
			if name != file.get_file():
				DirAccess.remove_absolute(FOLDER.path_join(name))
	return file
