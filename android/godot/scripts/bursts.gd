class_name Bursts
extends Node3D
## The light that goes with a kind of summon or a kind of card being activated. Every scene is made of Effects and lies
## around `at`, a place on the table.

const FUSION := 0x40
const RITUAL := 0x80
const SYNCHRO := 0x2000
const XYZ := 0x800000
const LINK := 0x4000000
const PENDULUM := 0x1000000
const SOUNDS := {FUSION: "fusion", RITUAL: "ritual", SYNCHRO: "synchro", XYZ: "xyz", LINK: "link", PENDULUM: "pendulum"}
const FUSION_FIRE := Color(1.0, 0.5, 0.2)
const STAR_POINTS := 6
const RITUAL_STEP := 0.05
const RITUAL_RADIUS := 2.5
const MOST_LIGHTS := 12
const LINK_LINES := 8
const XYZ_RAYS := 10
const SPELL_WAVES := 3
const TRAP_LINES := 6

var effects: Effects
var sounds: Sounds


## The sound of a kind of summon.
func herald(kind: int) -> void:
	sounds.play(SOUNDS[kind])


## The summon's own scene; false for a summon that has none. level: how many lights a Synchro Summon gathers.
func summon(type: int, level: int, at: Vector3, color: Color) -> bool:
	if type & FUSION:
		_fusion(at, color)
	elif type & RITUAL:
		_ritual(at, color)
	elif type & SYNCHRO:
		_synchro(at, color, clampi(level, 1, MOST_LIGHTS))
	elif type & XYZ:
		_xyz(at, color)
	elif type & LINK:
		_link(at, color)
	else:
		return false
	return true


## Waves of light run up from a Spell.
func spell(at: Vector3, color: Color) -> void:
	sounds.play("spell")
	for i in SPELL_WAVES:
		effects.after(i * 0.11, func() -> void: effects.ring(at + Vector3.UP * i * 0.55, 3.6 - i * 0.7, color, 0.55))
	effects.beam(at, 1.2, 4.0, color, 0.7)
	effects.element(at, 16, color, 18)


## Lines snap shut over a Trap from all sides.
func trap(at: Vector3, color: Color) -> void:
	sounds.play("trap")
	for i in TRAP_LINES:
		var turn := TAU * i / TRAP_LINES + 0.3
		var from := at + Vector3(cos(turn), 0, sin(turn)) * 2.6
		effects.after(i * 0.03, func() -> void: effects.streak(from, turn + PI, 2.6, 0.9, color, 0.5))
	effects.after(0.22, func() -> void:
		effects.ring(at, 3.8, color, 0.5)
		effects.lightning(at, 2.4, color, 3))


## A monster's effect: its attribute gathers and breaks out.
func monster(at: Vector3, attribute: int, color: Color) -> void:
	sounds.play("effect")
	effects.gather(at, color, 5, 1.8, 0.24)
	effects.after(0.24, func() -> void:
		effects.ring(at, 3.8, color, 0.55)
		effects.element(at, attribute, color, 22))


# Two currents wind into each other.
func _fusion(at: Vector3, color: Color) -> void:
	effects.vortex(at, 8.0, color, FUSION_FIRE)
	effects.after(0.6, func() -> void: effects.sparks(at, FUSION_FIRE, 50, 7.0))


# Line by line a six-pointed star is drawn around the monster; then flames leap from its points.
func _ritual(at: Vector3, color: Color) -> void:
	for i in STAR_POINTS:
		var from := _star_point(at, i)
		var way := _star_point(at, i + 2) - from
		effects.after(i * RITUAL_STEP, func() -> void:
			effects.streak(from, atan2(way.z, way.x), way.length() * 1.06, 0.9, color, 1.1)
			effects.flash(from + Vector3.UP * 0.4, "flame_04", 2.2, color.lightened(0.4), 0.9))
		effects.after(STAR_POINTS * RITUAL_STEP + 0.12, func() -> void: effects.beam(from, 0.6, 3.4, color, 0.6))


func _star_point(at: Vector3, number: int) -> Vector3:
	var turn := TAU * number / STAR_POINTS - PI / 2
	return at + Vector3(cos(turn), 0, sin(turn)) * RITUAL_RADIUS


# As many lights as the monster has Levels climb in a spiral and meet above it.
func _synchro(at: Vector3, color: Color, level: int) -> void:
	for i in level:
		var turn := TAU * i / level
		var from := at + Vector3(cos(turn) * 2.4, 0.2, sin(turn) * 2.0)
		effects.after(i * 0.03, func() -> void: effects.wisp(from, at + Vector3.UP * 2.6, color, 0.42))
	effects.after(0.45, func() -> void:
		effects.flash(at + Vector3.UP * 2.2, "star_09", 4.0, color, 0.45)
		effects.beam(at, 1.6, 7.0, color, 0.7))


# Everything near is drawn into one point, which breaks open in rays.
func _xyz(at: Vector3, color: Color) -> void:
	effects.gather(at, color, XYZ_RAYS, 3.4, 0.4)
	effects.after(0.4, func() -> void:
		effects.flash(at + Vector3.UP * 0.4, "star_06", 4.6, color, 0.5)
		for i in XYZ_RAYS:
			effects.streak(at, TAU * i / XYZ_RAYS, 3.8 if i % 2 else 2.6, 0.7, color, 0.6))


# Lines run out over the table like the paths of a circuit.
func _link(at: Vector3, color: Color) -> void:
	for i in LINK_LINES:
		var bend := (0.22 if i % 2 else -0.22)
		effects.after(i * 0.02, func() -> void: effects.streak(at, TAU * i / LINK_LINES, 5.0, 1.6, color, 0.95, bend))
	effects.after(0.3, func() -> void: effects.ring(at, 6.0, color, 0.6))
