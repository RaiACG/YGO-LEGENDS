class_name Sounds
extends Node
## Plays the short effects in res://sound, several at once.

const VOICES := 14
## The animations' sounds are mixed from recordings by tools/godot/mix_sounds.py.
const MIXED := "res://sound/%s.ogg"
const SIMPLE := "res://sound/%s.wav"

var _voices: Array[AudioStreamPlayer] = []
var _next := 0


func _ready() -> void:
	# Many sounds at once stay clean.
	AudioServer.add_bus_effect(0, AudioEffectHardLimiter.new())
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
