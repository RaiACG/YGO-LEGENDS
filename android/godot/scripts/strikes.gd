class_name Strikes
extends Node3D
## How a monster of each attribute attacks: its power gathers (`charge`), crosses the table (`launch`) and lands
## (`land`). Earth has no current to send: such a monster strikes its target itself.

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
const NAMES := {
	EARTH: "earth", WATER: "water", FIRE: "fire", WIND: "wind", LIGHT: "light", DARK: "dark", DIVINE: "divine",
}
const STRONG_PITCH := 0.88
const STREAM_TIME := 0.62
## When the current's head reaches its target.
const FLIGHT := 0.2
const STRONG_SCALE := 1.45
const CRACKS := 9
const RAYS := 12
const GALE_CUTS := 4
const FLAMES := 6
const SPLASHES := 3
const HIT_HEIGHT := Vector3.UP * 0.4

var effects: Effects
var sounds: Sounds


## The sound of an attack as it sets off ("launch") or lands ("hit"); strong ones sound deeper.
func sound(attribute: int, moment: String, strong: bool) -> void:
	sounds.play("%s_%s" % [NAMES[attribute], moment], (STRONG_PITCH if strong else 1.0) * randf_range(0.96, 1.04))


## The attribute a monster attacks with: the first it has, Earth when it is unknown.
static func attribute_of(attributes: int) -> int:
	for attribute: int in COLORS:
		if attributes & attribute:
			return attribute
	return EARTH


static func is_ranged(attribute: int) -> bool:
	return STREAMS.has(attribute)


func charge(at: Vector3, attribute: int, strong: bool, time: float) -> void:
	var color: Color = COLORS[attribute]
	sounds.play("charge", 0.8 if strong else 1.1, -6)
	effects.gather(at, color, 10 if strong else 6, 2.4 if strong else 1.6, time)
	if strong:
		effects.element(at, attribute, color, 30)


func launch(from: Vector3, to: Vector3, attribute: int, strong: bool) -> void:
	var color: Color = COLORS[attribute]
	var look: Array = STREAMS[attribute]
	var width: float = look[0] * (STRONG_SCALE if strong else 1.0)
	effects.flash(from, "star_09", width * 1.3, color, 0.3)
	effects.stream(from, to, width, color, STREAM_TIME, look[1])


func land(at: Vector3, attribute: int, strong: bool) -> void:
	var color: Color = COLORS[attribute]
	var size := STRONG_SCALE if strong else 1.0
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


# The table cracks around the target and chunks fly up.
func _quake(at: Vector3, color: Color, size: float) -> void:
	for i in CRACKS:
		var length := randf_range(2.0, 3.6) * size
		effects.streak(at, TAU * i / CRACKS + randf_range(-0.2, 0.2), length, 0.9, color, 1.0, randf_range(-0.25, 0.25))
	effects.ring(at, 5.0 * size, color, 0.5)
	effects.flash(at + HIT_HEIGHT, "dirt_02", 4.5 * size, color, 0.5)
	effects.flash(at, "smoke_09", 6.5 * size, Color(color, 0.7), 1.0, true)


# Waves run out, one behind the other, and the water shoots up.
func _flood(at: Vector3, color: Color, size: float) -> void:
	for i in SPLASHES:
		effects.after(i * 0.1, func() -> void: effects.ring(at, (3.4 + i * 1.3) * size, color, 0.7))
	effects.beam(at, 1.5 * size, 3.2 * size, color, 0.55)
	effects.sparks(at, Color(0.7, 0.9, 1.0), int(110 * size), 8.0, 0.16)


# Flames burst out all around the target.
func _blaze(at: Vector3, color: Color, size: float) -> void:
	for i in FLAMES:
		var turn := TAU * i / FLAMES
		var spot := at + Vector3(cos(turn), 0.5, sin(turn)) * 0.9 * size
		effects.after(i * 0.03, func() -> void: effects.flash(spot, "flame_04", 3.0 * size, color, 0.6))
	effects.flash(at + HIT_HEIGHT, "scorch_01", 4.6 * size, Color(1.0, 0.6, 0.25), 0.35)
	effects.ring(at, 5.0 * size, color, 0.45)
	effects.sparks(at, Color(1.0, 0.6, 0.2), int(90 * size), 8.0, 0.14)


# Blades of air cut from every side.
func _gale(at: Vector3, color: Color, size: float) -> void:
	effects.vortex(at, 5.5 * size, color, Color(0.8, 1.0, 0.9), 0.7)
	for i in GALE_CUTS:
		var turn := PI * i / GALE_CUTS + 0.3
		effects.after(i * 0.06, func() -> void: effects.slash(at + HIT_HEIGHT, 5.0 * size, color, turn))


# A column of light with rays to all sides.
func _dawn(at: Vector3, color: Color, size: float) -> void:
	effects.beam(at, 2.0 * size, 7.0, color, 0.7)
	effects.flash(at + HIT_HEIGHT, "star_09", 5.0 * size, color, 0.4)
	for i in RAYS:
		effects.streak(at, TAU * i / RAYS, (3.6 if i % 2 else 2.4) * size, 0.7, color, 0.55)


# The light around the target is drawn in, then the dark breaks out.
func _abyss(at: Vector3, color: Color, size: float) -> void:
	effects.vortex(at, 6.0 * size, color, Color(0.9, 0.15, 0.5), 0.8)
	effects.gather(at, color, 7, 2.6 * size, 0.22)
	effects.after(0.22, func() -> void:
		effects.flash(at + HIT_HEIGHT, "smoke_04", 5.5 * size, color, 0.7)
		effects.lightning(at, 3.6 * size, color, 4))
