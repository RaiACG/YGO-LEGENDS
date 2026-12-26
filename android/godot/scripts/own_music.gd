class_name OwnMusic
## The player's own songs for the menu, the duels and their ends, kept in user://music on this device only. The app's
## native part (tools/godot/ios/MusicPicker.mm) lets them choose the files and copies them into a piece's folder.

const FOLDER := "user://music"
## The pieces that can have songs of the player, as music.gd knows them, and what the page calls them.
const PIECES := {"menu": "MENU", "duel": "DUEL", "boss": "BOSS DUEL", "win": "WIN", "lose": "LOSE"}

# The song each piece had last.
static var _last := {}


static func folder(piece: String) -> String:
	return FOLDER.path_join(piece)


## Where the native part puts new songs.
static func target(piece: String) -> String:
	DirAccess.make_dir_recursive_absolute(folder(piece))
	return ProjectSettings.globalize_path(folder(piece))


## The files for a piece, by name.
static func songs(piece: String) -> Array[String]:
	var files: Array[String] = []
	if DirAccess.dir_exists_absolute(folder(piece)):
		for name in DirAccess.get_files_at(folder(piece)):
			if name.get_extension().to_lower() in ["mp3", "ogg", "wav"]:
				files.append(folder(piece).path_join(name))
	files.sort()
	return files


static func clear(piece: String) -> void:
	for file in songs(piece):
		DirAccess.remove_absolute(file)


## One of the player's songs for a piece, not the last one again if there is another; null without any. A song that has
## none to take turns with is a loop.
static func pick(piece: String) -> AudioStream:
	var files := songs(piece)
	var alone := files.size() == 1
	if not alone:
		files.erase(_last.get(piece, ""))
	files.shuffle()
	for file in files:
		var stream := _read(file, alone)
		if stream:
			_last[piece] = file
			return stream
	return null


# Null for a file that cannot be played.
static func _read(file: String, loop: bool) -> AudioStream:
	match file.get_extension().to_lower():
		"mp3":
			var song := AudioStreamMP3.load_from_file(file)
			if song and song.get_length() > 0.0:
				song.loop = loop
				return song
		"ogg":
			var song := AudioStreamOggVorbis.load_from_file(file)
			if song:
				song.loop = loop
			return song
		"wav":
			var song := AudioStreamWAV.load_from_file(file)
			if song and loop:
				song.loop_mode = AudioStreamWAV.LOOP_FORWARD
				song.loop_end = roundi(song.get_length() * song.mix_rate)
			return song
	return null
