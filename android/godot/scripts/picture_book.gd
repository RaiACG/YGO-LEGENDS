class_name PictureBook
extends Node
## The roguelike's pictures: duelists, packs and decks. They are the web client's own files, which come with the
## app outside its Godot package (tools/godot/pack_app.sh). Read on a worker thread and kept while any screen shows them.

const IN_APP := "web/assets"
## Files of the player, given with their whole path (title_pictures.gd).
const OWN := "user://"
const IN_PROJECT := "../web/public/assets"

static var _book: PictureBook
## Pictures by name; weak, so that a picture leaves the memory with the last screen that shows it.
var _known := {}
var _tasks: Array[int] = []


func _enter_tree() -> void:
	_book = self


func _exit_tree() -> void:
	for task in _tasks:
		WorkerThreadPool.wait_for_task_completion(task)


static func _path(file: String) -> String:
	if file.begins_with(OWN):
		return file
	if OS.has_feature("editor"):
		return ProjectSettings.globalize_path("res://").path_join(IN_PROJECT).path_join(file)
	return OS.get_executable_path().get_base_dir().path_join(IN_APP).path_join(file)


## Gives `take` the picture's texture, at once or when it is read. Nothing happens for a missing picture.
static func fetch(file: String, take: Callable) -> void:
	if file.is_empty():
		return
	var known: WeakRef = _book._known.get(file)
	var texture: Texture2D = known.get_ref() if known else null
	if texture:
		take.call(texture)
	else:
		_book._tasks.append(WorkerThreadPool.add_task(_book._read.bind(_path(file), file, take)))


# On a worker thread.
func _read(path: String, file: String, take: Callable) -> void:
	var image := Image.new()
	if image.load(path) == OK:
		image.generate_mipmaps()
		_give.call_deferred(image, file, take)


func _give(image: Image, file: String, take: Callable) -> void:
	var texture := ImageTexture.create_from_image(image)
	_known[file] = weakref(texture)
	if take.is_valid():
		take.call(texture)
