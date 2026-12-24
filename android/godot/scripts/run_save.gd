class_name RunSave
## The roguelike's save files as one text, kept in user://. The one before stays as a backup, for a phone that stops in
## the middle of writing.

const FILE := "user://roguelike.json"
const BACKUP := "user://roguelike-backup.json"
const FRESH := "user://roguelike-new.json"


static func write(text: String) -> void:
	var file := FileAccess.open(FRESH, FileAccess.WRITE)
	if not file or not file.store_string(text):
		push_error("The run could not be saved.")
		return
	file.close()
	if FileAccess.file_exists(FILE):
		DirAccess.rename_absolute(FILE, BACKUP)
	DirAccess.rename_absolute(FRESH, FILE)


## The last whole save, or null for a new player.
static func read() -> Variant:
	for path: String in [FILE, BACKUP]:
		var text := FileAccess.get_file_as_string(path)
		if text and JSON.parse_string(text) != null:
			return text
	return null
