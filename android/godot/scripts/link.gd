class_name DuelLink
extends Node
## Listens for the rules engine (android/web/src/duel-link/socket-link.js) on this device and trades JSON with it.

signal received(message: Dictionary)

const PORT := 47811
const BUFFER := 4 * 1024 * 1024

var _server := TCPServer.new()
var _socket: WebSocketPeer


func _ready() -> void:
	var error := _server.listen(PORT, "127.0.0.1")
	if error != OK:
		push_error("The duel link cannot listen on port %d: %s" % [PORT, error_string(error)])


func send(message: Dictionary) -> void:
	if _socket and _socket.get_ready_state() == WebSocketPeer.STATE_OPEN:
		_socket.send_text(JSON.stringify(message))


func _process(_delta: float) -> void:
	if _server.is_connection_available():
		_socket = WebSocketPeer.new()
		_socket.inbound_buffer_size = BUFFER
		_socket.accept_stream(_server.take_connection())
	if not _socket:
		return
	_socket.poll()
	while _socket.get_available_packet_count() > 0:
		var message: Variant = JSON.parse_string(_socket.get_packet().get_string_from_utf8())
		if message is Dictionary:
			received.emit(message)
