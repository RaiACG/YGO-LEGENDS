class_name Settings
## What the player set, kept in user://settings.cfg.

const FILE := "user://settings.cfg"
const SECTION := "duel"
## Every setting as [title, [[name shown, value], ...]]; the first value is the default.
const CHOICES := {
	"speed": ["Duel speed", [["Normal", 1.0], ["Fast", 1.5], ["Fastest", 2.2]]],
	"arena": ["Arena", [["Celestial Sanctum", "sanctum"], ["Deep space", "space"]]],
	"picture": ["Picture", [["Fluid", "fluid"], ["Finest", "finest"], ["Ultra", "ultra"], ["Max", "max"]]],
	"scenes": ["Duel scenes", [["Cinematic", "cinematic"], ["Short", "short"], ["Off", "off"]]],
	"finishes": ["Card finishes", [["Animated", "alive"], ["Foil only", "foil"], ["Off", "off"]]],
	"chains": ["Ask to chain", [["Auto", "auto"], ["Always", "on"], ["Never", "off"]]],
	"music": ["Music", [["Full", 1.0], ["Loud", 1.7], ["Half", 0.4], ["Off", 0.0]]],
	"volume": ["Sound", [["Full", 1.0], ["Half", 0.4], ["Off", 0.0]]],
}

static var _values := {}


static func read() -> void:
	var file := ConfigFile.new()
	file.load(FILE)
	for key: String in CHOICES:
		var first: Variant = CHOICES[key][1][0][1]
		var kept: Variant = file.get_value(SECTION, key, first)
		# An older version may have kept a value that is no longer offered.
		var offered: bool = CHOICES[key][1].any(func(choice: Array) -> bool: return choice[1] == kept)
		_values[key] = kept if offered else first


static func value(key: String) -> Variant:
	return _values[key]


static func change(key: String, to: Variant) -> void:
	_values[key] = to
	var file := ConfigFile.new()
	for name: String in _values:
		file.set_value(SECTION, name, _values[name])
	file.save(FILE)
