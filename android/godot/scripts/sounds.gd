class_name Sounds
extends Node
## Plays the short effects in res://sound, several at once, over the arena's ambience and the music (music.gd).

const VOICES := 14
const AMBIENCE_LEVEL := -17.0
const HUSHED_LEVEL := -26.0
const SILENT := -60.0
const HUSH_TIME := 0.35
const FADE_TIME := 1.6
## The animations' sounds are mixed from recordings by tools/godot/mix_sounds.py.
const MIXED := "res://sound/%s.ogg"
const SIMPLE := "res://sound/%s.wav"

var music := Music.new()
var _voices: Array[AudioStreamPlayer] = []
var _next := 0
var _air := AudioStreamPlayer.new()
var _air_fade: Tween


func _ready() -> void:
	# Many sounds at once stay clean.
	AudioServer.add_bus_effect(0, AudioEffectHardLimiter.new())
	add_child(music)
	add_child(_air)
	for i in VOICES:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)


func play(sound: String, pitch := 1.0, volume := 0.0) -> void:
	var voice := _voices[_next]
	_next = (_next + 1) % VOICES
	voice.stream = load(MIXED % sound if ResourceLoader.exists(MIXED % sound) else SIMPLE % sound)
	voice.pitch_scale = pitch
	voice.volume_db = volume
	voice.play()


## Starts the loop of an arena, from silence.
func surround(loop: String) -> void:
	var stream: AudioStreamOggVorbis = load(MIXED % loop)
	if _air.stream == stream:
		return
	stream.loop = true
	_air.stream = stream
	_air.volume_db = SILENT
	_air.play()
	_fade_air(AMBIENCE_LEVEL, FADE_TIME)


## Quiets ambience and music for a great moment, or lets it come back.
func hush(quiet: bool) -> void:
	music.hush(quiet)
	_fade_air(HUSHED_LEVEL if quiet else AMBIENCE_LEVEL, HUSH_TIME if quiet else FADE_TIME)


func _fade_air(level: float, time: float) -> void:
	if _air_fade:
		_air_fade.kill()
	_air_fade = create_tween()
	_air_fade.tween_property(_air, "volume_db", level, time)
