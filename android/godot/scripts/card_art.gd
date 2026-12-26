class_name CardArt
extends Node
## Card pictures: the high-definition scans, downloaded once and kept in user://cards. Until one arrives a card shows
## the placeholder. Over-Frame cards (artwork that breaks out of its frame) come with the app, and so do cards whose scan is
## missing or Japanese (tools/godot/pack_app.sh). `changed` tells the cards on screen that a picture is ready. The player's
## own artworks (card_pictures.gd) replace all others. A `small` one keeps small pictures, for lists of very many cards.

signal changed(code: int)

const SOURCE := "https://images.ygoprodeck.com/images/cards/%d.jpg"
const FOLDER := "user://cards"
const SMALL_SOURCE := "https://images.ygoprodeck.com/images/cards_small/%d.jpg"
const SMALL_FOLDER := "user://cards-small"
const SMALL_SIZE := Vector2i(268, 391)
const OVERFRAME_FOLDER := "res://art/overframe"
const OVERFRAME := OVERFRAME_FOLDER + "/%d.jpg"
const SHIPPED := "res://art/shipped/%d.jpg"
## The cards whose scan shows an artwork altered for other countries, with the Japanese one (tools/original_artworks.py).
const ORIGINAL := "res://art/original/%d.jpg"
## Large artworks of the decks' main monsters; their alpha is the monster's outline.
const HERO := "res://art/heroes/%d.webp"
## Monsters cut out of their artwork.
const FIGURE := "res://art/figures/%d.webp"
## The size of the scans: every card is kept as sharp as it comes.
const CARD_SIZE := Vector2i(813, 1185)
const DOWNLOADS := 6
## Cut-outs that still hold parts of their background: good enough to guide an artwork's motion, not as a picture.
const ROUGH_FIGURES: Array[int] = [
	756652, 2311603, 3573512, 7902349, 10315429, 10476868, 12953226, 15383415, 17444133, 22587018, 22609617, 23289281,
	31122090, 38035986, 38982356, 39175982, 40695128, 41396436, 43530283, 43716289, 43793530, 45141844, 47606319,
	49127943, 49218300, 52040216, 52571838, 53839837, 55291359, 59546797, 64342551, 66836598, 69992868, 70903634,
	75559356, 75923050, 80600490, 86445415, 87621407, 87796900, 89494469, 92667214, 93346024, 99426834,
]

var back: Texture2D = preload("res://art/card-back.jpg")
var blank: Texture2D
## Made-up cards of a run have no scan: the real card whose artwork each one borrows.
var looks := {}
var _source := SOURCE
var _folder := FOLDER
var _size := CARD_SIZE
var _textures := {}
## The large pictures of the monsters in the duel, by file; null until they are read.
var _monsters := {}
var _queue: Array[int] = []
var _busy := 0
# The cards being fetched or read now.
var _loading: Array[int] = []
var _tasks: Array[int] = []


func _init(small := false) -> void:
	if small:
		_source = SMALL_SOURCE
		_folder = SMALL_FOLDER
		_size = SMALL_SIZE


func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(_folder)
	var image := Image.create(11, 16, false, Image.FORMAT_RGB8)
	image.fill(Color(0.16, 0.18, 0.24))
	blank = ImageTexture.create_from_image(image)


## The picture for a card code, 0 for a card the player cannot see.
func texture(shown: int) -> Texture2D:
	var code: int = looks.get(shown, shown)
	if code == 0:
		return back
	if not _textures.has(code):
		_textures[code] = blank
		_queue.append(code)
		_next()
	return _textures[code]


## Makes a card's picture again after its own artwork or its finish changed. The old one shows until then.
func renew(code: int) -> void:
	if _textures.has(code) and code not in _queue:
		_queue.append(code)
		_next()


## Whether a card still shows the picture from before its last change.
func is_renewing(code: int) -> bool:
	return code in _queue or code in _loading


func is_ready(code: int) -> bool:
	return code == 0 or (_textures.has(code) and _textures[code] != blank)


## Whether there is a scan of the card whose artwork breaks out of its frame.
static func has_overframe(code: int) -> bool:
	return ResourceLoader.exists(OVERFRAME % code) and not CardPictures.has(code)


## Whether the card shows that scan.
static func is_overframe(code: int) -> bool:
	return has_overframe(code) and Finish.of(code) == Finish.FULL_FRAME


static func has_hero(code: int) -> bool:
	return ResourceLoader.exists(HERO % code) and not CardPictures.has(code)


static func hero(code: int) -> Texture2D:
	return load(HERO % code)


static func has_figure(code: int) -> bool:
	if CardPictures.has(code):
		return CardPictures.figure(code) != null
	return ResourceLoader.exists(FIGURE % code)


## Whether the monster can step out of a large picture of its card.
static func can_break_out(code: int) -> bool:
	return has_figure(code) and not is_overframe(code) and (CardPictures.has(code) or code not in ROUGH_FIGURES)


static func figure(code: int) -> Texture2D:
	return CardPictures.figure(code) if CardPictures.has(code) else load(FIGURE % code)


## The sharpest picture of a card's artwork; Hud.portrait_uniform() tells which part of it to show.
func portrait(code: int) -> Texture2D:
	return hero(code) if has_hero(code) else texture(code)


## Every card whose artwork breaks out of its frame.
func overframe_codes() -> Array[int]:
	var codes: Array[int] = []
	for file in ResourceLoader.list_directory(OVERFRAME_FOLDER):
		codes.append(file.to_int())
	return codes


## Downloads a duel's cards ahead of their first appearance and lets go of the pictures of the duel before.
func preload_cards(codes: Array) -> void:
	# Numbers in the host's messages arrive as floats.
	var wanted := codes.map(func(code: float) -> int: return int(code))
	for code: int in _textures.keys():
		if (is_ready(code) or code in _queue) and code not in wanted:
			_textures.erase(code)
	_queue = _queue.filter(func(code: int) -> bool: return code in wanted)
	for code: int in wanted:
		texture(code)
	if _size != SMALL_SIZE:
		_ready_monsters(wanted)


# Reads the large pictures of a duel's monsters ahead: read in the moment of a summon, they would hold up its animation.
func _ready_monsters(codes: Array) -> void:
	var files := {}
	for code: int in codes:
		for form: String in [HERO, FIGURE, Finish.BEHIND]:
			if ResourceLoader.exists(form % code):
				files[form % code] = _monsters.get(form % code)
	_monsters = files
	for file: String in files:
		if not files[file]:
			ResourceLoader.load_threaded_request(file)
	set_process(true)


func _process(_delta: float) -> void:
	var waiting := false
	for file: String in _monsters:
		if _monsters[file]:
			continue
		if ResourceLoader.load_threaded_get_status(file) == ResourceLoader.THREAD_LOAD_IN_PROGRESS:
			waiting = true
		else:
			_monsters[file] = load(file)
	set_process(waiting)


func _next() -> void:
	while _busy < DOWNLOADS and not _queue.is_empty():
		_busy += 1
		_loading.append(_queue[0])
		_load(_queue.pop_front())


func _load(code: int) -> void:
	var path := "%s/%d.jpg" % [_folder, code]
	var overframe := is_overframe(code)
	if overframe:
		path = OVERFRAME % code
	elif ResourceLoader.exists(ORIGINAL % code):
		path = ORIGINAL % code
	elif ResourceLoader.exists(SHIPPED % code):
		path = SHIPPED % code
	elif not FileAccess.file_exists(path):
		var request := HTTPRequest.new()
		request.use_threads = true
		add_child(request)
		var started := request.request(_source % code) == OK
		if started:
			var answer: Array = await request.request_completed
			if answer[1] == 200:
				var file := FileAccess.open(path, FileAccess.WRITE)
				file.store_buffer(answer[3])
				file.close()
		request.queue_free()
	if path.begins_with("res://") or FileAccess.file_exists(path):
		_tasks.append(WorkerThreadPool.add_task(_decode.bind(code, path, CardPictures.of(code))))
	else:
		# Asked for again the next time the card appears.
		_textures.erase(code)
		_done(code)


# On a worker thread: decoding a scan would drop frames.
func _decode(code: int, path: String, own: Dictionary) -> void:
	var bundled := path.begins_with("res://")
	var image: Image = load(path).get_image() if bundled else Image.load_from_file(path)
	var monster: Image = null
	var background: Image = null
	if image:
		if image.get_size() != _size:
			image.resize(_size.x, _size.y, Image.INTERPOLATE_LANCZOS)
		if own:
			image = CardPictures.compose(own, image, _size == SMALL_SIZE)
			if _size != SMALL_SIZE:
				monster = CardPictures.cut_out(own)
				background = CardPictures.continue_behind(monster) if monster else null
		image.generate_mipmaps()
	_show.call_deferred(code, image, path == OVERFRAME % code, own, monster, background)


func _exit_tree() -> void:
	for task in _tasks:
		WorkerThreadPool.wait_for_task_completion(task)


func _show(code: int, image: Image, overframe: bool, own: Dictionary, monster: Image, background: Image) -> void:
	# It may have left the list meanwhile, or got another artwork, which renew() has asked for.
	var current := overframe == is_overframe(code) and own == CardPictures.of(code)
	if image and _textures.has(code) and current:
		_textures[code] = ImageTexture.create_from_image(image)
		if own and _size != SMALL_SIZE:
			CardPictures.take_layers(code, monster, background)
		_loading.erase(code)
		changed.emit(code)
	_done(code)


func _done(code: int) -> void:
	_loading.erase(code)
	_busy -= 1
	_next()
