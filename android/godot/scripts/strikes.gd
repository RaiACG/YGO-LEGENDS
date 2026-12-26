class_name Strikes
extends Node3D
## How a monster of each attribute attacks: its power gathers (`charge`), it flies at its target (`launch`) and
## the blow lands (`land`). impacts.gd gives it a body.

const EARTH := 1
const WATER := 2
const FIRE := 4
const WIND := 8
const LIGHT := 16
const DARK := 32
const DIVINE := 64
const COLORS := {
	EARTH: Color(0.95, 0.62, 0.28), WATER: Color(0.2, 0.55, 1.0), FIRE: Color(1.0, 0.32, 0.08),
	WIND: Color(0.3, 0.95, 0.5), LIGHT: Color(1.0, 0.88, 0.5), DARK: Color(0.62, 0.22, 1.0), DIVINE: Color(1.0, 0.75, 0.2),
}
## The settings of each attribute's current (stream.gdshader) and its width.
const STREAMS := {
	WATER: [1.7, {"heart": Color(0.75, 0.95, 1.0), "ragged": 0.35, "wave": 0.22, "strands": 1.0}],
	FIRE: [2.3, {"heart": Color(1.0, 0.85, 0.35), "ragged": 0.95, "wave": 0.06}],
	WIND: [2.0, {"heart": Color(0.8, 1.0, 0.85), "ragged": 0.15, "wave": 0.5, "strands": 1.0}],
	LIGHT: [1.5, {"heart": Color.WHITE, "ragged": 0.0}],
	DARK: [2.2, {"ragged": 0.75, "wave": 0.14, "dark": 1.0}],
	DIVINE: [2.6, {"heart": Color.WHITE, "ragged": 0.4, "wave": 0.05}],
}
## The middle of each attribute's power: bright, but black in that of the dark.
const HEARTS := {
	EARTH: Color(1.0, 0.9, 0.65), WATER: Color(0.85, 0.97, 1.0), FIRE: Color(1.0, 0.93, 0.55),
	WIND: Color(0.9, 1.0, 0.92), LIGHT: Color.WHITE, DARK: Color(0.05, 0.0, 0.12), DIVINE: Color(1.0, 0.98, 0.85),
}
## What an explosion cools down to; that of light burns out in gold and leaves no smoke.
const GOLDEN: Array[int] = [LIGHT, DIVINE]
const EMBER := Color(1.0, 0.48, 0.1)
## Walls that stand up where a blow lands (Impacts.funnel).
const SPLASH_WALL := {"foot": 0.9, "mouth": 2.1, "height": 2.6, "spin": 0.15, "slant": 0.6, "torn": 0.9, "falls": 1.0}
const TORNADO := {"foot": 0.45, "mouth": 1.7, "height": 4.4, "spin": 2.2, "slant": 7.0, "torn": 0.25}
const FIRE_WALL := {"foot": 1.1, "mouth": 1.5, "height": 2.3, "spin": 0.4, "slant": 1.5, "torn": 1.0}
const LIGHT_WALL := {"foot": 0.8, "mouth": 0.95, "height": 4.2, "spin": 0.5, "slant": 0.0, "torn": 0.7}
const DARK_WALL := {"foot": 1.7, "mouth": 0.7, "height": 3.2, "spin": -1.4, "slant": 5.0, "torn": 0.9}
const ROCK_WALL := {"foot": 1.2, "mouth": 2.3, "height": 1.9, "spin": 0.2, "slant": 0.5, "torn": 1.0, "falls": 1.0}
const WALLS := {
	EARTH: ROCK_WALL, WATER: SPLASH_WALL, FIRE: FIRE_WALL, WIND: TORNADO, LIGHT: LIGHT_WALL, DARK: DARK_WALL,
	DIVINE: LIGHT_WALL,
}
const ARRIVAL_TIME := 0.75
const ARRIVAL_SIZE := 5.0
## How brightly a blow lights the table, and for how long.
const HIT_LAMP := 9.0
const HIT_LAMP_TIME := 0.8
const LAUNCH_LAMP := 6.0
const HIT_SIZE := 3.0
const SCORCH_SIZE := 4.2
const DEBRIS := 34
const DEBRIS_SPEED := 9.0
const NAMES := {
	EARTH: "earth", WATER: "water", FIRE: "fire", WIND: "wind", LIGHT: "light", DARK: "dark", DIVINE: "divine",
}
const STRONG_PITCH := 0.88
const STREAM_TIME := 0.5
## How long the monster flies at its target.
const FLIGHT := 0.2
## The current follows in its wake: its share of its own width, and of the flight that is over as it starts.
const WAKE := 0.4
const WAKE_DELAY := 0.45
const LAUNCH_SIZE := 2.6
const BLOW_SIZE := 6.0
## The attribute's power breaks out this long after the blow.
const ANSWER_DELAY := 0.16
const STRONG_SCALE := 1.45
const CRACKS := 9
const RAYS := 12
const GALE_CUTS := 4
const FLAMES := 6
const SPLASHES := 3
const HIT_HEIGHT := Vector3.UP * 0.4

var effects: Effects:
	set(value):
		effects = value
		impacts.effects = value
var impacts := Impacts.new()
var sounds: Sounds


func _ready() -> void:
	add_child(impacts)


## The sound of an attack as it sets off ("launch") or lands ("hit"); strong ones sound deeper.
func sound(attribute: int, moment: String, strong: bool) -> void:
	sounds.play("%s_%s" % [NAMES[attribute], moment], (STRONG_PITCH if strong else 1.0) * randf_range(0.96, 1.04))


## The attribute a monster attacks with: the first it has, Earth when it is unknown.
static func attribute_of(attributes: int) -> int:
	for attribute: int in COLORS:
		if attributes & attribute:
			return attribute
	return EARTH


static func smoke_of(attribute: int) -> Color:
	return EMBER if attribute in GOLDEN else Impacts.SMOKE


func charge(at: Vector3, attribute: int, strong: bool, time: float) -> void:
	var color: Color = COLORS[attribute]
	sounds.play("charge", 0.8 if strong else 1.1, -6)
	effects.gather(at, color, 10 if strong else 6, 2.4 if strong else 1.6, time)
	impacts.gather(at, 1.15 if strong else 0.7, color, HEARTS[attribute], time)
	if strong:
		effects.element(at, attribute, color, 30)


## The monster itself flies at its target, wrapped in the current of its attribute; Earth leaves a trail of dust.
func launch(card: Card3D, from: Vector3, to: Vector3, attribute: int, strong: bool) -> void:
	var color: Color = COLORS[attribute]
	var size := STRONG_SCALE if strong else 1.0
	effects.flash(from, "star_09", LAUNCH_SIZE * size, color, 0.25)
	effects.trail(card, color, FLIGHT)
	impacts.lamp(from, color, LAUNCH_LAMP, STREAM_TIME)
	if STREAMS.has(attribute):
		var look: Array = STREAMS[attribute]
		effects.after(
				FLIGHT * WAKE_DELAY,
				func() -> void: effects.stream(from, to, look[0] * WAKE * size, color, STREAM_TIME, look[1]))


## First the blow alone, clear to see, then what its attribute does to the place.
func land(at: Vector3, attribute: int, strong: bool) -> void:
	var color: Color = COLORS[attribute]
	var size := STRONG_SCALE if strong else 1.0
	effects.hit(at + HIT_HEIGHT, BLOW_SIZE * size, color, HEARTS[attribute])
	effects.ring(at, BLOW_SIZE * size, color, 0.45)
	impacts.lamp(at, color, HIT_LAMP * size, HIT_LAMP_TIME)
	impacts.scorch(at, SCORCH_SIZE * size, color)
	effects.after(ANSWER_DELAY, _answer.bind(at, attribute, size))


func _answer(at: Vector3, attribute: int, size: float) -> void:
	var color: Color = COLORS[attribute]
	impacts.shock(at, HIT_SIZE * 2.2 * size, color)
	impacts.debris(at, color, int(DEBRIS * size), DEBRIS_SPEED * size)
	match attribute:
		EARTH:
			_quake(at, color, size)
		WATER:
			_flood(at, color, size)
		FIRE:
			_blaze(at, color, size)
		WIND:
			_gale(at, color, size)
		LIGHT:
			_dawn(at, color, size)
		DARK:
			_abyss(at, color, size)
		DIVINE:
			_dawn(at, color, size)
			effects.lightning(at, 5.0, color, 8)
	effects.element(at, attribute, color, int(50 * size))


## A great monster lands: the power of its attribute stands up around it, in the light of its summon.
func arrive(at: Vector3, attribute: int, light: Color) -> void:
	impacts.funnel(at, light, HEARTS[attribute], WALLS[attribute], ARRIVAL_TIME)
	impacts.scorch(at, ARRIVAL_SIZE, light)


# A wall's settings for a stronger blow.
static func _sized(form: Dictionary, size: float) -> Dictionary:
	var larger := form.duplicate()
	for side: String in ["foot", "mouth", "height"]:
		larger[side] *= size
	return larger


# The table cracks around the target and chunks fly up.
func _quake(at: Vector3, color: Color, size: float) -> void:
	impacts.spikes(at, 2.2 * size, color)
	impacts.explode(at, HIT_SIZE * 0.8 * size, color, HEARTS[EARTH], smoke_of(EARTH), 0.7)
	for i in CRACKS:
		var length := randf_range(2.0, 3.6) * size
		effects.streak(at, TAU * i / CRACKS + randf_range(-0.2, 0.2), length, 0.9, color, 1.0, randf_range(-0.25, 0.25))
	effects.ring(at, 5.0 * size, color, 0.5)
	effects.flash(at + HIT_HEIGHT, "dirt_02", 4.5 * size, color, 0.5)
	effects.flash(at, "smoke_09", 6.5 * size, Color(color, 0.7), 1.0, true)


# Waves run out, one behind the other, and the water shoots up.
func _flood(at: Vector3, color: Color, size: float) -> void:
	impacts.funnel(at, color, HEARTS[WATER], _sized(SPLASH_WALL, size), 0.95)
	impacts.explode(at, HIT_SIZE * 0.55 * size, color, HEARTS[WATER], smoke_of(WATER), 0.5)
	for i in SPLASHES:
		effects.after(i * 0.1, func() -> void: effects.ring(at, (3.4 + i * 1.3) * size, color, 0.7))
	effects.beam(at, 1.5 * size, 3.2 * size, color, 0.55)
	effects.sparks(at, Color(0.7, 0.9, 1.0), int(110 * size), 8.0, 0.16)


# Flames burst out all around the target.
func _blaze(at: Vector3, color: Color, size: float) -> void:
	impacts.explode(at, HIT_SIZE * 1.15 * size, color, HEARTS[FIRE], smoke_of(FIRE), 1.0)
	impacts.funnel(at, color, HEARTS[FIRE], _sized(FIRE_WALL, size), 0.8)
	for i in FLAMES:
		var turn := TAU * i / FLAMES
		var spot := at + Vector3(cos(turn), 0.5, sin(turn)) * 0.9 * size
		effects.after(i * 0.03, func() -> void: effects.flash(spot, "flame_04", 3.0 * size, color, 0.6))
	effects.flash(at + HIT_HEIGHT, "scorch_01", 4.6 * size, Color(1.0, 0.6, 0.25), 0.35)
	effects.ring(at, 5.0 * size, color, 0.45)
	effects.sparks(at, Color(1.0, 0.6, 0.2), int(90 * size), 8.0, 0.14)


# Blades of air cut from every side.
func _gale(at: Vector3, color: Color, size: float) -> void:
	impacts.funnel(at, color, HEARTS[WIND], _sized(TORNADO, size), 1.0)
	effects.vortex(at, 5.5 * size, color, Color(0.8, 1.0, 0.9), 0.7)
	for i in GALE_CUTS:
		var turn := PI * i / GALE_CUTS + 0.3
		effects.after(i * 0.06, func() -> void: effects.slash(at + HIT_HEIGHT, 5.0 * size, color, turn))


# A column of light with rays to all sides.
func _dawn(at: Vector3, color: Color, size: float) -> void:
	impacts.funnel(at, color, HEARTS[LIGHT], _sized(LIGHT_WALL, size), 0.7)
	impacts.explode(at, HIT_SIZE * 0.55 * size, color, HEARTS[LIGHT], smoke_of(LIGHT), 0.6)
	effects.beam(at, 1.1 * size, 5.0, color, 0.6)
	effects.flash(at + HIT_HEIGHT, "star_09", 5.0 * size, color, 0.4)
	for i in RAYS:
		effects.streak(at, TAU * i / RAYS, (3.6 if i % 2 else 2.4) * size, 0.7, color, 0.55)


# The light around the target is drawn in, then the dark breaks out.
func _abyss(at: Vector3, color: Color, size: float) -> void:
	effects.vortex(at, 6.0 * size, color, Color(0.9, 0.15, 0.5), 0.8)
	effects.gather(at, color, 7, 2.6 * size, 0.22)
	impacts.funnel(at, color, HEARTS[DARK], _sized(DARK_WALL, size), 0.9)
	effects.after(0.22, func() -> void:
		impacts.explode(at, HIT_SIZE * size, color, HEARTS[DARK], smoke_of(DARK), 0.9)
		effects.flash(at + HIT_HEIGHT, "smoke_04", 5.5 * size, color, 0.7)
		effects.lightning(at, 3.6 * size, color, 4))
