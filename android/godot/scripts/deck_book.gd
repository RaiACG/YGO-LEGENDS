class_name DeckBook
## The decks the player built, kept in user://decks.json: {id, title, main, extra}, the last one changed first. The rules
## engine checks them (android/web/src/duel-link/custom-decks.js) and lists them among the game's own decks.

const FILE := "user://decks.json"
const FRESH := "user://decks-new.json"
const NEW_TITLE := "My Deck"

static var decks: Array = []


static func read() -> void:
	var saved: Variant = JSON.parse_string(FileAccess.get_file_as_string(FILE)) if FileAccess.file_exists(FILE) else null
	decks = saved if saved is Array else []


# Writes a new file first: a phone that stops in the middle must not lose every deck.
static func _save() -> void:
	var file := FileAccess.open(FRESH, FileAccess.WRITE)
	if not file or not file.store_string(JSON.stringify(decks)):
		push_error("The decks could not be saved.")
		return
	file.close()
	DirAccess.rename_absolute(FRESH, FILE)


## A new deck, which joins the book with its first card: an empty one, or a copy of `original`.
static func start(original := {}) -> Dictionary:
	var title := _free_title("%s (my copy)" % original.title if original else NEW_TITLE)
	return {
		"id": "own-%d" % int(Time.get_unix_time_from_system() * 1000),
		"title": title, "main": original.get("main", []).map(_to_code), "extra": original.get("extra", []).map(_to_code),
	}


## A deck of these cards under that name, in the book.
static func add(title: String, main: Array, extra: Array) -> Dictionary:
	var deck := start({"title": title, "main": main, "extra": extra})
	deck.title = _free_title(title)
	put(deck)
	return deck


# "My Deck", then "My Deck 2": decks of one name would share a cell of the deck list.
static func _free_title(title: String) -> String:
	var taken := decks.map(func(deck: Dictionary) -> String: return deck.title)
	var free := title
	var number := 2
	while free in taken:
		free = "%s %d" % [title, number]
		number += 1
	return free


## The deck as text that other simulators and deck sites read too: its card numbers in base64, then an empty side deck.
static func code_of(deck: Dictionary) -> String:
	var parts := [deck.main, deck.extra].map(func(codes: Array) -> String:
		return Marshalls.raw_to_base64(PackedInt32Array(codes).to_byte_array()) if codes else "")
	return "ydke://%s!%s!!" % parts


## The player's deck of that id to work on, or null for a deck of the game.
static func open(id: String) -> Variant:
	var at := _find(id)
	if at < 0:
		return null
	var deck: Dictionary = decks[at].duplicate(true)
	deck.main = deck.main.map(_to_code)
	deck.extra = deck.extra.map(_to_code)
	return deck


# Numbers arrive as floats from JSON.
static func _to_code(code: float) -> int:
	return int(code)


static func _find(id: String) -> int:
	return decks.find_custom(func(deck: Dictionary) -> bool: return deck.id == id)


## Keeps a deck as it is now. One without cards leaves the book.
static func put(deck: Dictionary) -> void:
	remove(deck.id)
	if deck.main or deck.extra:
		decks.push_front(deck.duplicate(true))
	_save()


static func remove(id: String) -> void:
	var at := _find(id)
	if at >= 0:
		decks.remove_at(at)
		_save()
