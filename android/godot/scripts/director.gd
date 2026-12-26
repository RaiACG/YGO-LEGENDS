class_name Director
extends Node
## Stages the moments of a duel. The board tells it what happens and where; it decides how much that weighs, moves the
## camera, clears the view and quiets the arena, and lets blows land. The rules of the duel never pass through here.

enum Weight { ROUTINE, STRONG, GRAND }

const GRAND_ATTACK := 2500
const STRONG_ATTACK := 1800
## How the camera frames a moment: [how much closer it comes, how much lower it goes], both as shares.
const SHOTS := {Weight.STRONG: [0.16, 0.1], Weight.GRAND: [0.5, 0.3]}
const SHAKE := {Weight.ROUTINE: 0.08, Weight.STRONG: 0.13, Weight.GRAND: 0.22}
const FLARE := {Weight.ROUTINE: 0.15, Weight.STRONG: 0.4, Weight.GRAND: 1.0}
const HIT_STOP := {Weight.ROUTINE: 0.04, Weight.STRONG: 0.07, Weight.GRAND: 0.11}
const HIT_STOP_SPEED := 0.05
const RETURN_TIME := 0.55
## The hands float before the resting camera: they come back once it is almost there.
const HANDS_BACK := 0.45
const HANDS_TIME := 0.25
## What belongs to the scene before it: the camera stays for it.
const AFTERMATH: Array[String] = ["damage", "move", "recover"]

var camera: DuelCamera
var fx: ScreenFx
var sounds: Sounds
var arena: Arena
## Called with whether the hands leave the view, and in what time.
var move_hands: Callable
var _staged := false
var _hands_back: Tween


## Whether the camera moves with the duel.
static func is_cinematic() -> bool:
	return Settings.value("scenes") == "cinematic"


## Whether pictures sweep over the display.
static func shows_cut_ins() -> bool:
	return Settings.value("scenes") != "off"


static func weigh(attack: int) -> Weight:
	if attack >= GRAND_ATTACK:
		return Weight.GRAND
	return Weight.STRONG if attack >= STRONG_ATTACK else Weight.ROUTINE


## Turns the camera to a place on the table; `turn` moves it around that place.
func frame(at: Vector3, weight: Weight, time: float, turn := 0.0) -> void:
	if weight == Weight.ROUTINE or not is_cinematic():
		return
	var shot: Array = SHOTS[weight]
	if not _staged:
		_staged = true
		if _hands_back:
			_hands_back.kill()
		move_hands.call(true, HANDS_TIME)
	if weight == Weight.GRAND:
		sounds.hush(true)
	camera.focus(at, shot[0], shot[1], turn, time)


## Whether the camera is close to a scene.
func is_staged() -> bool:
	return _staged


## A blow lands: everything shakes, flares up and stands still for a moment. That moment is drawn in ink when `ink` gives
## it a colour.
func strike(at: Vector3, weight: Weight, ripple := 0.0, ink := Color.TRANSPARENT) -> void:
	camera.shake(SHAKE[weight])
	arena.flare(FLARE[weight])
	if ripple > 0.0:
		fx.wave(camera.unproject_position(at), ripple)
	var inked := ink.a > 0.0 and shows_cut_ins()
	if inked:
		fx.ink(camera.unproject_position(at), ink)
	await _hit_stop(HIT_STOP[weight])
	if inked:
		fx.dry()


func _hit_stop(time: float) -> void:
	var speed := Engine.time_scale
	Engine.time_scale = speed * HIT_STOP_SPEED
	await get_tree().create_timer(time, true, false, true).timeout
	# Unless the duel was left meanwhile.
	if is_equal_approx(Engine.time_scale, speed * HIT_STOP_SPEED):
		Engine.time_scale = speed


## Gives the view back to the player, unless what comes next still belongs to the scene.
func close(next := "") -> void:
	if next in AFTERMATH:
		return
	camera.rest(RETURN_TIME)
	if _staged:
		_staged = false
		sounds.hush(false)
		_hands_back = create_tween()
		_hands_back.tween_interval(HANDS_BACK)
		_hands_back.tween_callback(move_hands.bind(false, HANDS_TIME))
