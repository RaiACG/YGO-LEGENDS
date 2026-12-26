class_name Autoplay
extends Node
## Plays by itself for tests (--autoplay after -- on the command line), as the iOS simulator has no fingers.

const FLAG := "--autoplay"
const PACE := 0.5
const ACTIONS := ["pendulum", "special", "summon", "activate", "effect", "scale", "attack", "set", "battle-phase", "end-turn"]
const PASS_CHANCE := 0.3
## The simulator draws without a graphics chip: less detail leaves time for the rules engine.
const DETAIL := 0.3

var _main: Node
var _wait := PACE


static func is_on() -> bool:
	return FLAG in OS.get_cmdline_user_args()


func _init(main: Node) -> void:
	_main = main


func _ready() -> void:
	print("DUEL starts at %d frames a second" % Engine.get_frames_per_second())
	_main.start("blue-eyes", "dark-magician")


func _process(delta: float) -> void:
	_wait -= delta
	var ask: Dictionary = _main.question()
	if _wait > 0 or ask.is_empty():
		return
	_wait = PACE
	print("DUEL plays ", ask.kind)
	_main.answer(_choose(ask))


func _choose(ask: Dictionary) -> Variant:
	if ask.get("live"):
		return null if ask.get("finish") else [_first_free(ask.options)]
	if ask.has("sum"):
		return _enough(ask)
	if ask.kind != "command":
		return null if ask.cancel and randf() < PASS_CHANCE else range(int(ask.min))
	for action: String in ACTIONS:
		for i in ask.options.size():
			if ask.options[i].action == action:
				return [i]
	return [0]


# Cards taken one at a time: the first that can still be chosen.
func _first_free(options: Array) -> int:
	for i in options.size():
		if not options[i].get("on") and not options[i].get("off"):
			return i
	return 0


# Materials from the first on until they are enough.
func _enough(ask: Dictionary) -> Array:
	var picks := []
	for i in ask.options.size():
		if not MaterialSum.fits(ask, picks):
			picks.append(i)
	return picks


## Says every few seconds how many frames were drawn, to tell a slow test computer from an app that hangs.
class Report extends Timer:
	const EVERY := 5.0

	func _ready() -> void:
		timeout.connect(func() -> void: print("DUEL drew %d frames" % Engine.get_frames_drawn()))
		start(EVERY)
