class_name DuelLink
extends Node
## Listens for the rules engine (android/web/src/duel-link/connect-duel.js) on this device and trades JSON with it, one
## message per line. When iOS closes the connection (a locked phone), the engine connects again and says where the duel
## stands.

signal received(message: Dictionary)

const PORT := 47811
const NEWLINE := 10

var _server := TCPServer.new()
var _peer: StreamPeerTCP
var _pending := PackedByteArray()


func _ready() -> void:
	_listen()


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_RESUMED:
		_listen()


func _listen() -> void:
	_server.stop()
	var error := _server.listen(PORT, "127.0.0.1")
	if error != OK:
		push_error("The duel link cannot listen on port %d: %s" % [PORT, error_string(error)])


func send(message: Dictionary) -> void:
	if _peer:
		_peer.put_data((JSON.stringify(message) + "\n").to_utf8_buffer())


func _process(_delta: float) -> void:
	if _server.is_connection_available():
		_peer = _server.take_connection()
		_peer.set_no_delay(true)
		_pending.clear()
		send({"t": "hello", "decks": DeckBook.decks})
	if not _peer:
		return
	_peer.poll()
	if _peer.get_status() != StreamPeerTCP.STATUS_CONNECTED:
		_peer = null
		return
	var available := _peer.get_available_bytes()
	if available <= 0:
		return
	_pending.append_array(_peer.get_data(available)[1])
	var end := _pending.find(NEWLINE)
	while end >= 0:
		var message: Variant = JSON.parse_string(_pending.slice(0, end).get_string_from_utf8())
		_pending = _pending.slice(end + 1)
		if message is Dictionary:
			received.emit(message)
		end = _pending.find(NEWLINE)
