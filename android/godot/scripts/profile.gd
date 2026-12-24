class_name Profile
## The player's own record, kept in user://profile.cfg: the deck in use, duels won and lost, and the level they add up to.

const FILE := "user://profile.cfg"
const SECTION := "player"
const FIRST_DECK := "blue-eyes"
const WIN_POINTS := 100
const LOSS_POINTS := 40
const LEVEL_POINTS := 300

static var deck := FIRST_DECK
static var wins := 0
static var losses := 0


static func read() -> void:
	var file := ConfigFile.new()
	file.load(FILE)
	deck = file.get_value(SECTION, "deck", FIRST_DECK)
	wins = file.get_value(SECTION, "wins", 0)
	losses = file.get_value(SECTION, "losses", 0)


static func _save() -> void:
	var file := ConfigFile.new()
	file.set_value(SECTION, "deck", deck)
	file.set_value(SECTION, "wins", wins)
	file.set_value(SECTION, "losses", losses)
	file.save(FILE)


static func use_deck(id: String) -> void:
	deck = id
	_save()


static func record(won: bool) -> void:
	wins += int(won)
	losses += int(not won)
	_save()


static func _points() -> int:
	return wins * WIN_POINTS + losses * LOSS_POINTS


static func level() -> int:
	return 1 + floori(_points() / float(LEVEL_POINTS))


## How far the next level is, from 0 to 1.
static func progress() -> float:
	return fmod(_points(), LEVEL_POINTS) / LEVEL_POINTS
