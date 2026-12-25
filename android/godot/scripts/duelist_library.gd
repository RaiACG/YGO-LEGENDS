class_name DuelistLibrary
extends Node
## The duelists of the later shows, from "Rogue Duelist All-in-One" by tKwNw
## (https://github.com/tKwNw/Rogue-Duelist-All-In-One), fetched once on the player's wish and kept in user://duelists.
## Their release is one large ZIP; this asks its server only for the stretches that hold what the roguelike uses, about a
## twenty-fifth of it. android/web/src/duel-link/all-eras.js makes the journey through all eras from them.

signal progressed(share: float)
signal finished(done: bool)

## This version is the one the game was tested with.
const RELEASE := "https://github.com/tKwNw/Rogue-Duelist-All-In-One/releases/download/v3.0.25/Rogue_Duelist_All_In_One_3.0.25.zip"
## In bytes. GitHub's server does not answer a request for "the last bytes" of a file, so its end must be known.
const RELEASE_SIZE := 266669357
const FOLDER := "user://duelists"
const TEXTS := FOLDER + "/texts.json"
const PICTURES := FOLDER + "/"
const PICTURES_IN_ZIP := "assets/"
const NEEDED := "^((mod|characters|relics|weights|achievements|run)\\.json|(cards|decks|relics|code/lua|code/python)/.+" \
		+ "|assets/rd-(gx|5ds|zexal|arcv|vrains)-opponents/.+)$"
## Stretches closer than this are fetched as one: asking again takes longer than the bytes between.
const GAP := 65536
const TRIES := 3
## The end of a ZIP: its last record, which says where the list of files is, comes within this many bytes.
const TAIL := 65557
const END_MARK := 0x06054b50
const END_SIZE := 22
const LIST_MARK := 0x02014b50
const LIST_ENTRY := 46
const FILE_ENTRY := 30
const DEFLATED := 8
const GZIP_HEAD: Array[int] = [0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255]
const PARTIAL_CONTENT := 206

## Where the ZIP is; tests use one of their own.
var source := RELEASE
var _task := -1


## Where the host finds the downloaded duelists, or null.
static func places() -> Variant:
	if not FileAccess.file_exists(TEXTS):
		return null
	return {"texts": ProjectSettings.globalize_path(TEXTS), "pictures": PICTURES}


func _exit_tree() -> void:
	if _task >= 0:
		WorkerThreadPool.wait_for_task_completion(_task)


## Fetches everything; `finished` says whether it worked.
func fetch() -> void:
	var files := await _list_files()
	var stretches := _stretches(files)
	var total := 0
	for stretch: Dictionary in stretches:
		total += stretch.end - stretch.start
	var texts := {}
	var fetched := 0
	for stretch: Dictionary in stretches:
		var bytes := await _ask_for("bytes=%d-%d" % [stretch.start, stretch.end - 1])
		if bytes.size() != stretch.end - stretch.start:
			finished.emit(false)
			return
		var whole := [true]
		_task = WorkerThreadPool.add_task(func() -> void: whole[0] = _unpack(stretch, bytes, texts))
		while not WorkerThreadPool.is_task_completed(_task):
			await get_tree().process_frame
		WorkerThreadPool.wait_for_task_completion(_task)
		_task = -1
		if not whole[0]:
			finished.emit(false)
			return
		fetched += bytes.size()
		progressed.emit(fetched / float(total))
	finished.emit(not texts.is_empty() and _store(TEXTS, JSON.stringify(texts).to_utf8_buffer()))


# The part of the ZIP a Range header names; empty when it does not come.
func _ask_for(part: String) -> PackedByteArray:
	for attempt in TRIES:
		var request := HTTPRequest.new()
		request.use_threads = true
		add_child(request)
		var answer: Array = []
		if request.request(source, ["Range: " + part]) == OK:
			answer = await request.request_completed
		request.queue_free()
		if answer and answer[1] == PARTIAL_CONTENT:
			return answer[3]
	return PackedByteArray()


# The needed files of the ZIP by their place in it: {name, start, end, packed, size, crc, method}.
func _list_files() -> Array[Dictionary]:
	var files: Array[Dictionary] = []
	var tail := await _ask_for("bytes=%d-%d" % [RELEASE_SIZE - TAIL, RELEASE_SIZE - 1])
	var last := tail.size() - END_SIZE
	while last >= 0 and tail.decode_u32(last) != END_MARK:
		last -= 1
	if last < 0:
		return files
	var size := tail.decode_u32(last + 12)
	var start := tail.decode_u32(last + 16)
	var list := await _ask_for("bytes=%d-%d" % [start, start + size - 1])
	var at := 0
	while at + LIST_ENTRY <= list.size() and list.decode_u32(at) == LIST_MARK:
		var name_size := list.decode_u16(at + 28)
		files.append({
			"name": list.slice(at + LIST_ENTRY, at + LIST_ENTRY + name_size).get_string_from_utf8(),
			"method": list.decode_u16(at + 10),
			"crc": list.decode_u32(at + 16),
			"packed": list.decode_u32(at + 20),
			"size": list.decode_u32(at + 24),
			"start": list.decode_u32(at + 42),
		})
		at += LIST_ENTRY + name_size + list.decode_u16(at + 30) + list.decode_u16(at + 32)
	files.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.start < b.start)
	for i in files.size():
		files[i].end = files[i + 1].start if i + 1 < files.size() else start
	var needed := RegEx.create_from_string(NEEDED)
	return files.filter(func(file: Dictionary) -> bool: return file.size > 0 and needed.search(file.name) != null)


# The files in stretches to ask for: {start, end, files}.
func _stretches(files: Array[Dictionary]) -> Array[Dictionary]:
	var stretches: Array[Dictionary] = []
	for file in files:
		if stretches and file.start - stretches[-1].end <= GAP:
			stretches[-1].end = file.end
			stretches[-1].files.append(file)
		else:
			stretches.append({"start": file.start, "end": file.end, "files": [file]})
	return stretches


# On a worker thread: keeps the pictures as files and the rest in `texts`. False when a file is damaged.
func _unpack(stretch: Dictionary, bytes: PackedByteArray, texts: Dictionary) -> bool:
	for file: Dictionary in stretch.files:
		var head: int = file.start - stretch.start
		var from := head + FILE_ENTRY + bytes.decode_u16(head + 26) + bytes.decode_u16(head + 28)
		var content := _inflate(file, bytes.slice(from, from + file.packed))
		if content.size() != file.size:
			return false
		if not file.name.begins_with(PICTURES_IN_ZIP):
			texts[file.name] = content.get_string_from_utf8()
		elif not _store(PICTURES + file.name.trim_prefix(PICTURES_IN_ZIP), content):
			return false
	return true


# A ZIP holds bare deflated data. Godot unpacks it with the head and the foot of a gzip file around it, and checks the sum.
func _inflate(file: Dictionary, packed: PackedByteArray) -> PackedByteArray:
	if file.method != DEFLATED:
		return packed
	var foot := PackedByteArray()
	foot.resize(8)
	foot.encode_u32(0, file.crc)
	foot.encode_u32(4, file.size)
	return (PackedByteArray(GZIP_HEAD) + packed + foot).decompress(file.size, FileAccess.COMPRESSION_GZIP)


# Writes a file whole or not at all: an app closed in the middle must not leave half of one behind.
static func _store(path: String, content: PackedByteArray) -> bool:
	DirAccess.make_dir_recursive_absolute(path.get_base_dir())
	var fresh := path + ".new"
	var file := FileAccess.open(fresh, FileAccess.WRITE)
	if not file or not file.store_buffer(content):
		return false
	file.close()
	return DirAccess.rename_absolute(fresh, path) == OK
