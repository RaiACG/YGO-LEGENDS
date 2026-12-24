class_name Sounds
extends Node
## Plays the short effects in res://sound, several at once.

const VOICES := 10

var _voices: Array[AudioStreamPlayer] = []
var _next := 0


func _ready() -> void:
	for i in VOICES:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)


func play(sound: String, pitch := 1.0, volume := 0.0) -> void:
	var voice := _voices[_next]
	_next = (_next + 1) % VOICES
	voice.stream = load("res://sound/%s.wav" % sound)
	voice.pitch_scale = pitch
	voice.volume_db = volume
	voice.play()
