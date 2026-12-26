class_name Music
extends Node
## The music (tools/godot/compose_music.py): one piece at a time, each melting into the next. A duel's pieces have a
## second layer of drums, brass and choir that runs in step with the first and joins it when the duel gets tense. The
## player's own songs (own_music.gd) take the place of a piece.

const PIECE := "res://sound/music_%s.ogg"
const FULL := "res://sound/music_%s_full.ogg"
## A piece that has others to take turns with.
const TURNS := {"duel": ["duel", "sands", "deep", "summit"]}
const BUS := &"Music"
const LEVEL := -3.0
const HUSHED_LEVEL := -12.0
const SILENT := -60.0
const FADE_TIME := 1.4
const HUSH_TIME := 0.35
const JOIN_TIME := 2.0

## The share of the player's or the opponent's Life Points whose loss makes a duel tense.
const TENSE := 0.6

var _piece := ""
var _tense := false
var _player: AudioStreamPlayer
var _streams: AudioStreamSynchronized
var _fade: Tween
var _join: Tween


func _init() -> void:
	AudioServer.add_bus()
	AudioServer.set_bus_name(AudioServer.bus_count - 1, BUS)


## 0 turns it off.
static func set_volume(volume: float) -> void:
	var bus := AudioServer.get_bus_index(BUS)
	AudioServer.set_bus_mute(bus, volume == 0.0)
	AudioServer.set_bus_volume_linear(bus, volume)


## Goes over to a piece: "menu", "duel", "boss", "win" or "lose".
func play(piece: String) -> void:
	if piece == _piece:
		return
	_piece = piece
	_tense = false
	if _player:
		_leave(_player)
	_streams = AudioStreamSynchronized.new()
	_streams.stream_count = 1
	var own := OwnMusic.pick(piece)
	if own:
		_streams.set_sync_stream(0, own)
		_streams.set_sync_stream_volume(0, Loudness.gain(own))
	else:
		_take_piece(TURNS[piece].pick_random() if TURNS.has(piece) else piece)
	_player = AudioStreamPlayer.new()
	_player.stream = _streams
	_player.bus = BUS
	_player.volume_db = SILENT
	add_child(_player)
	# Only a song of the player's that has others to take turns with ever ends.
	_player.finished.connect(renew)
	_player.play()
	_fade_to(LEVEL, FADE_TIME)


## Begins the piece anew: the player's songs for it changed, or the next of them is due.
func renew() -> void:
	var piece := _piece
	_piece = ""
	play(piece)


func _take_piece(piece: String) -> void:
	_streams.set_sync_stream(0, _loop(PIECE % piece))
	if ResourceLoader.exists(FULL % piece):
		_streams.stream_count = 2
		_streams.set_sync_stream(1, _loop(FULL % piece))
		_streams.set_sync_stream_volume(1, SILENT)


## Lets the full layer join in, or leave. `lost`: the larger share of Life Points a side has lost.
func follow(lost: float) -> void:
	var tense := lost >= TENSE
	if tense == _tense or not _streams or _streams.stream_count < 2:
		return
	_tense = tense
	if _join:
		_join.kill()
	_join = create_tween()
	_join.tween_method(_set_full_level.bind(_streams), 0.0 if tense else 1.0, 1.0 if tense else 0.0, JOIN_TIME)


## Makes room for the sounds of a great moment.
func hush(quiet: bool) -> void:
	if _player:
		_fade_to(HUSHED_LEVEL if quiet else LEVEL, HUSH_TIME if quiet else FADE_TIME)


static func _loop(file: String) -> AudioStreamOggVorbis:
	var stream: AudioStreamOggVorbis = load(file)
	stream.loop = true
	return stream


func _set_full_level(share: float, streams: AudioStreamSynchronized) -> void:
	streams.set_sync_stream_volume(1, maxf(linear_to_db(share), SILENT))


func _fade_to(level: float, time: float) -> void:
	if _fade:
		_fade.kill()
	_fade = create_tween()
	# As loudness, not as decibels: from silence those would only be heard at the very end.
	_fade.tween_property(_player, "volume_linear", db_to_linear(level), time)


func _leave(player: AudioStreamPlayer) -> void:
	if _fade:
		_fade.kill()
	player.finished.disconnect(renew)
	var leaving := create_tween()
	leaving.tween_property(player, "volume_linear", 0.0, FADE_TIME)
	leaving.tween_callback(player.queue_free)
