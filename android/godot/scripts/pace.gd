class_name Pace
extends Node
## Keeps the duel fluid. The table is drawn with fewer points than the display has and sharpened by the graphics chip
## (MetalFX); words and buttons over it stay as sharp as the display. When too many frames come late the picture gives
## up one step of LEVELS, and the step that proved fluid is kept for the next start. The setting "Picture" can hold one of
## HELD instead.

const FILE := "user://pace.cfg"
const SECTION := "pace"
## From the finest to the lightest: share of the display's points in each direction, edge smoothing, reflections, contact
## shadows.
const LEVELS := [
	[0.77, Viewport.MSAA_4X, true, true],
	[0.67, Viewport.MSAA_2X, true, true],
	[0.67, Viewport.MSAA_2X, false, true],
	[0.59, Viewport.MSAA_2X, false, false],
	[0.5, Viewport.MSAA_DISABLED, false, false],
]
## What the setting "Picture" holds; "ultra" draws every point of the display, "max" adds what Lavish has.
const HELD := {
	"finest": [0.77, Viewport.MSAA_4X, true, true],
	"ultra": [1.0, Viewport.MSAA_4X, true, true],
	"max": [1.0, Viewport.MSAA_4X, true, true],
}
const LAVISH := "max"
const FIRST := 1
## Frames a second: a steady 60, so that the graphics chip has time for more in each.
const FRAMES := 60
## A frame this many times too long is late; one far longer than that is a moment of loading, which no level changes.
const LATE := 1.35
const LOADING := 6.0
## So many frames are looked at together, and this share of them may be late.
const WINDOW := 90
const TOLERATED := 0.3

## Whether a duel is on: the menus need no measuring.
var measuring := false:
	set(value):
		measuring = value
		_seen = 0
		_late = 0
		_apply()
var _level := FIRST
var _picture := ""
# Computers and the test on the simulator draw as they are told.
var _on_phone := OS.has_feature("mobile") and not Autoplay.is_on()
var _environment: Environment
var _seen := 0
var _late := 0


func _ready() -> void:
	var file := ConfigFile.new()
	file.load(FILE)
	_level = clampi(file.get_value(SECTION, "level", FIRST), 0, LEVELS.size() - 1)
	if _on_phone:
		get_viewport().scaling_3d_mode = Viewport.SCALING_3D_MODE_METALFX_SPATIAL
	_apply()


## The arena's environment, whose effects belong to the levels.
func take(environment: Environment) -> void:
	_environment = environment
	_apply()


## Holds a picture of HELD, however late its frames come; any other name lets the pace choose.
func hold(picture: String) -> void:
	_picture = picture
	_apply()


func _give_up_a_step() -> void:
	_level += 1
	_apply()
	var file := ConfigFile.new()
	file.set_value(SECTION, "level", _level)
	file.save(FILE)


func _apply() -> void:
	if not is_inside_tree():
		return
	var level: Array = HELD.get(_picture, LEVELS[_level])
	var view := get_viewport()
	if _on_phone:
		# The pictures behind the menus are as sharp as the display.
		view.scaling_3d_scale = level[0] if measuring else 1.0
	view.msaa_3d = level[1]
	if _environment and _environment.background_mode == Environment.BG_SKY:
		_environment.ssr_enabled = level[2]
		_environment.ssao_enabled = level[3]
	if _environment:
		Lavish.apply(_picture == LAVISH, view, _environment)


func _process(delta: float) -> void:
	if not measuring or HELD.has(_picture) or not _on_phone:
		return
	# The duel's speed setting and the pause of a hit stretch the time.
	var time := delta / Engine.time_scale * FRAMES
	if time > LOADING:
		return
	_seen += 1
	if time > LATE:
		_late += 1
	if _seen < WINDOW:
		return
	if _late > WINDOW * TOLERATED and _level < LEVELS.size() - 1:
		_give_up_a_step()
	_seen = 0
	_late = 0
