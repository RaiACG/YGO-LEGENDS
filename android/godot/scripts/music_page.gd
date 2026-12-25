class_name MusicPage
extends Control
## The page of the player's own songs: for every piece how many there are, with ways to add more and to go back to the
## game's own music.

signal add_asked(piece: String)
signal clear_asked(piece: String)

const GAP := Hud.MARGIN
const MOST_WIDTH := 620.0
const ROW := 58.0
const WORDS_HEIGHT := 64.0
const NAME_SIZE := 18
const COUNT_SIZE := 13
const ADD_SHARE := 0.24
const CLEAR_SHARE := 0.28
const HELP := "Play your own songs instead of the game's music. Add several and they take turns. MP3 files work best."


func _init(hud: Hud, area: Rect2) -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	var width := minf(area.size.x, MOST_WIDTH)
	var room := Rect2(area.get_center().x - width / 2, area.position.y, width, area.size.y)
	var words := _words(hud, HELP, COUNT_SIZE + 2, Rect2(room.position, Vector2(width, WORDS_HEIGHT)))
	words.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	# In one line it was wider.
	words.size = Vector2(width, WORDS_HEIGHT)
	var row := minf((room.size.y - WORDS_HEIGHT) / OwnMusic.PIECES.size(), ROW + GAP)
	var top := room.position.y + WORDS_HEIGHT
	for piece: String in OwnMusic.PIECES:
		_add_row(hud, piece, Rect2(room.position.x, top, width, row - GAP))
		top += row


func _add_row(hud: Hud, piece: String, place: Rect2) -> void:
	var count := OwnMusic.songs(piece).size()
	var half := Vector2(place.size.x * (1.0 - ADD_SHARE - CLEAR_SHARE), place.size.y / 2)
	_words(hud, OwnMusic.PIECES[piece], NAME_SIZE, Rect2(place.position, half))
	var state := "Game music" if count == 0 else "1 song of yours" if count == 1 else "%d songs of yours" % count
	var line := _words(hud, state, COUNT_SIZE, Rect2(place.position + Vector2(0, half.y), half))
	line.modulate = Hud.GOLD if count else Color(1, 1, 1, 0.6)
	var add := Rect2(place.end.x - place.size.x * ADD_SHARE, place.position.y, place.size.x * ADD_SHARE, place.size.y)
	_button("ADD", Hud.GOLD, add, add_asked.emit.bind(piece))
	if count:
		var wide := place.size.x * CLEAR_SHARE - GAP
		var beside := Rect2(add.position.x - GAP - wide, add.position.y, wide, add.size.y)
		_button("REMOVE", Hud.RED, beside, clear_asked.emit.bind(piece))


func _words(hud: Hud, text: String, letters: int, place: Rect2) -> Label:
	var label := hud.text_label(text, letters)
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.position = place.position
	label.size = place.size
	add_child(label)
	return label


func _button(text: String, color: Color, place: Rect2, action: Callable) -> void:
	var button := CutButton.new(text, color)
	button.position = place.position
	button.size = place.size
	button.pressed.connect(action)
	add_child(button)
