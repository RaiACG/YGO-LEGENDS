class_name OwnLook
## The picture of their own that the player gave the roguelike's "My Duelist" (android/web/src/duel-link/own-duelist.js),
## kept in user://looks on this device only.

const FOLDER := "user://looks"


## Keeps the picture just picked; returns its file, or "" when it cannot be read. Of the others only those in `worn` stay:
## the looks of the duelist's builds.
static func keep(worn: Array) -> String:
	var file := PickedPicture.keep_in(FOLDER)
	if file:
		for name in DirAccess.get_files_at(FOLDER):
			var other := FOLDER.path_join(name)
			if other != file and other not in worn:
				DirAccess.remove_absolute(other)
	return file
