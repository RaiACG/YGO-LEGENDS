extends Node3D
## The duel screen: connects the rules engine (link.gd) to the table (board.gd) and the panels (hud.gd), and turns taps
## into answers. Around the duel it shows the main menu and the other full screens (screens.gd). Messages are listed in android/web/src/duel-link/duel-host.js.

const USABLE := Color(0.25, 0.75, 1.0, 1.0)
const CHOOSABLE := Color(1.0, 0.78, 0.3, 1.0)
const PICKED := Color(0.35, 1.0, 0.6, 1.0)
const TAP_SLOP := 14.0
const PILE_NAMES := {
	Places.GRAVE: "Graveyard", Places.BANISHED: "Banished", Places.EXTRA: "Extra Deck", Places.DECK: "Deck",
}
const PHASE_ACTIONS := ["battle-phase", "main-2", "end-turn"]
## The space between the display's safe area and what is drawn over the table, and that to the display's own edges: enough
## that not even the roundest corners cut into a button.
const EDGE := 8.0
const ROUND_CORNER := 24.0
# The rules engine needs the processor more than the table does while it loads.
const LOADING_FPS := 10
## How long the two decks face each other before the duel, and how fast an abandoned move plays out unseen.
const VERSUS_TIME := 1.9
## How hard the table shakes under a boss who has just stepped up.
const BOSS_WAVE := 2.0
const BOSS_SHAKE := 0.35
const SKIP_SPEED := 20.0
## The coin toss: until it flies, how long it is looked at, and how long the word after it stays.
const TOSS_DELAY := 0.7
const TOSS_REST := 0.45
const TOSS_WORD := 0.75
const SCREENS_LAYER := 3
## The heroines behind the title, in turn: Dark Magician Girl the Dragon Knight, Silent Magician, Selene and Kagari.
const TITLE_ART: Array[int] = [43892408, 41175645, 45819647, 63288573]
## Behind the home screen: Blue-Eyes White Dragon.
const HOME_ART: Array[int] = [89631139]
const TOUCH_LAYER := 4

var _link := DuelLink.new()
var _art := CardArt.new()
var _arena: Arena
var _arena_kind := ""
var _effects := Effects.new()
var _sounds := Sounds.new()
var _camera := DuelCamera.new()
var _board := Board.new()
var _fx := ScreenFx.new()
var _hud := Hud.new()
var _pace := Pace.new()
# Whether the lights of a duel have been drawn once.
var _warm := false
var _screens: Screens
var _showcase: Showcase
var _queue: Array[Dictionary] = []
var _playing := false
var _ask := {}
# Why the player's scales allow no Pendulum Summon now, or "".
var _pendulum := ""
var _picks: Array[int] = []
var _in_duel := false
var _loading := true
var _last := ["", ""]
var _press := Vector2.INF
var _safe := Rect2()
var _on_title := false
# While the screen asks something of its own (which card of a pile).
var _choosing := false
# While the duel belongs to a roguelike run.
var _in_run := false
# Told on the next page of the run.
var _run_news := ""
var _against_boss := false
var _waiting_for_table := false
# While the coin decides who begins; a free duel is sent to the engine only after it.
var _tossing := false
# The two of the last duel: {title, ace or picture}.
var _fighters := []


func _ready() -> void:
	if Autoplay.is_on():
		get_viewport().scaling_3d_scale = Autoplay.DETAIL
		add_child(Autoplay.Report.new())
	if OS.has_feature("mobile"):
		get_window().content_scale_factor = maxf(DisplayServer.screen_get_scale(), 1.0)
	Settings.read()
	Profile.read()
	DeckBook.read()
	CardPictures.read()
	Finish.read()
	_hud.art = _art
	_board.art = _art
	_board.effects = _effects
	_board.sounds = _sounds
	_board.hud = _hud
	_board.camera = _camera
	_board.fx = _fx
	for node: Node in [_link, _art, _effects, _sounds, _camera, _hud, _fx, _board, _pace]:
		add_child(node)
	_build_arena()
	_camera.make_current()
	_camera.moved.connect(_place_stats)
	_link.received.connect(_on_message)
	_hud.answered.connect(answer)
	_hud.command.connect(_command)
	_hud.effects_tapped.connect(_choose_effect)
	_hud.asking_tapped.connect(_change_asking)
	_hud.wants_card.connect(func(code: int) -> void: _link.send({"t": "card", "code": code}))
	_hud.relic_tapped.connect(_show_relic)
	_hud.paused.connect(_pause)
	_add_screens()
	get_window().size_changed.connect(_layout)
	_layout()
	_leave_table()
	_screens.loading()
	Engine.max_fps = LOADING_FPS


func _add_screens() -> void:
	_screens = Screens.new(_hud)
	_screens.started.connect(start)
	_screens.menu_asked.connect(_open_menu)
	_screens.decks_changed.connect(func() -> void: _link.send({"t": "decks", "decks": DeckBook.decks}))
	_screens.card_searched.connect(func(wish: Dictionary) -> void: _link.send(wish.merged({"t": "find"})))
	_screens.deck_pasted.connect(func(text: String) -> void: _link.send({"t": "read-deck", "text": text}))
	_screens.title_asked.connect(_open_title)
	_screens.picture_asked.connect(func(from: String) -> void:
		_link.send({"t": "pick-picture", "from": from, "to": PickedPicture.path(), "outline": PickedPicture.outline_path()}))
	_screens.music_asked.connect(func(piece: String) -> void:
		_link.send({"t": "pick-music", "to": OwnMusic.target(piece)}))
	_screens.music_changed.connect(_sounds.music.renew)
	_screens.rematch_asked.connect(func() -> void: start(_last[0], _last[1]))
	_screens.card_shown.connect(func(code: int) -> void:
		_show_space(true)
		_showcase.show_card(code))
	_screens.tapped.connect(_sounds.play.bind("tap"))
	_screens.setting_changed.connect(func(_key: String) -> void: _apply_settings())
	var layer := CanvasLayer.new()
	layer.layer = SCREENS_LAYER
	layer.add_child(_screens)
	add_child(layer)
	var top := CanvasLayer.new()
	top.layer = TOUCH_LAYER
	top.add_child(TouchGlow.new())
	add_child(top)
	_showcase = Showcase.new(_art)
	add_child(_showcase)
	_screens.run_asked.connect(_ask_run)
	_screens.surrendered.connect(_surrender)
	add_child(PictureBook.new())


func _apply_settings() -> void:
	var volume: float = Settings.value("volume")
	AudioServer.set_bus_mute(0, volume == 0.0)
	AudioServer.set_bus_volume_linear(0, volume)
	Music.set_volume(Settings.value("music"))
	_build_arena()
	_pace.hold(Settings.value("picture"))
	_set_speed()
	_link.send({"t": "chains", "mode": Settings.value("chains")})
	_hud.show_asking(Settings.value("chains"))


# The next way of asking the player whether to activate a card, from the button on the field.
func _change_asking() -> void:
	var modes := Hud.ASKING.keys()
	var mode: String = modes[(modes.find(Settings.value("chains")) + 1) % modes.size()]
	Settings.change("chains", mode)
	_sounds.play("tap")
	_link.send({"t": "chains", "mode": mode})
	_hud.show_asking(mode, true)


# Builds the arena that is set, unless it stands already.
func _build_arena() -> void:
	var kind: String = Settings.value("arena")
	if kind == _arena_kind:
		return
	var shown := true
	if _arena:
		shown = _arena.visible
		_arena.queue_free()
	_arena_kind = kind
	_arena = Arena.create(kind)
	_arena.visible = shown
	add_child(_arena)
	_pace.take(_arena.environment)
	_arena.show_table(_board.visible)
	_board.enter(_arena)


func _set_speed() -> void:
	Engine.time_scale = Settings.value("speed") if _in_duel else 1.0
	_pace.measuring = _in_duel
	_camera.look_through(Lavish.on and _in_duel)


func _layout() -> void:
	var view := get_viewport().get_visible_rect().size
	var safe := Rect2(Vector2.ZERO, view)
	if OS.has_feature("mobile"):
		var scale_factor := get_window().content_scale_factor
		var free := DisplayServer.get_display_safe_area()
		safe = safe.intersection(Rect2(Vector2(free.position) / scale_factor, Vector2(free.size) / scale_factor))
	for argument in OS.get_cmdline_user_args():
		# --safe=left,top,right,bottom: tries out a display's margins on a computer.
		if argument.begins_with("--safe="):
			var margins := argument.trim_prefix("--safe=").split_floats(",")
			safe = Rect2(margins[0], margins[1], view.x - margins[0] - margins[2], view.y - margins[1] - margins[3])
	# The display's glass is round at its corners, which the safe area leaves out.
	safe = safe.grow(-EDGE).intersection(Rect2(Vector2.ZERO, view).grow(-ROUND_CORNER))
	_hud.layout(safe)
	_screens.layout(safe, view)
	_safe = safe
	_stand_key_art()
	_camera.safe = safe
	_camera.hand_height = _hud.hand_room()
	_camera.far_hand_area = _hud.far_hand_area()
	_camera.fit(_hud.field_area(), view)
	for player in 2:
		_board.layout_hand(player, 0.1)
	if not _in_duel:
		_camera.enter_menu()


# --- main menu ---


# The table goes away and the camera looks at the star.
func _leave_table() -> void:
	_in_duel = false
	_drop_own_question()
	_set_speed()
	_hud.end_duel()
	_clear_question()
	_board.reset()
	_board.visible = false
	_arena.show_table(false)
	_camera.enter_menu()


func _open_title() -> void:
	_on_title = true
	_show_key_art()
	_screens.title()


func _open_menu() -> void:
	if _in_duel:
		_link.send({"t": "leave"})
		await _finish_moves()
	_in_run = false
	_leave_table()
	_on_title = false
	_show_key_art()
	_screens.menu()


# Space is behind everything but the key art, which fills the display itself.
func _show_space(shown: bool) -> void:
	_arena.visible = shown


func _stand_key_art() -> void:
	var view := get_viewport().get_visible_rect().size
	_showcase.stand(_camera, _safe, Screens.title_spot(view) if _on_title else Home.art_spot(_safe, view))


# The player's own pictures behind title and home screen, or those that come with the game.
func _show_key_art() -> void:
	_sounds.music.play("menu")
	_show_space(false)
	_stand_key_art()
	var own := TitlePictures.all()
	if own:
		_showcase.show_pictures(own)
	else:
		_showcase.show_art(TITLE_ART if _on_title else HOME_ART)


# Lets a move that is still playing run out quickly: its cards must not vanish under it.
func _finish_moves() -> void:
	_queue.clear()
	Engine.time_scale = SKIP_SPEED
	while _playing:
		await get_tree().process_frame
	_set_speed()


func _pause() -> void:
	_sounds.play("tap")
	_screens.pause(_in_run)


# --- messages ---


func _on_message(message: Dictionary) -> void:
	match message.t:
		"card":
			_hud.learn(message)
		"screen":
			if not _in_duel:
				_screens.run_page(message)
				if _run_news:
					_screens.say(_run_news)
					_run_news = ""
		"saves":
			RunSave.write(message.text)
		"note":
			_screens.say(message.text)
		"legacy":
			for code in Finish.take_legacy(message.rarities):
				_hud.renew_card(code)
		"look":
			for code: String in message.cards:
				_art.looks[code.to_int()] = int(message.cards[code])
		"run-duel":
			_start_run_duel(message)
		"decks":
			_screens.take_decks(message.decks)
		"deck-read":
			_screens.take_shared_deck(message)
		"picture":
			_screens.take_picture(message.found)
		"music":
			_screens.take_music(int(message.added), int(message.failed))
		"found":
			_screens.show_found(message)
		"ready":
			Engine.max_fps = Pace.FRAMES
			_on_ready_message(message)
		"error":
			push_error(message.text)
		_:
			# A left duel may still have sent something.
			if _in_duel or _waiting_for_table:
				_queue.append(message)
				_play_queue()


# The engine is there: for the first time, or again after iOS closed the connection.
func _on_ready_message(message: Dictionary) -> void:
	_screens.filters = message.filters
	_screens.limits = message.limits
	_screens.take_decks(message.decks)
	_screens.version = message.version
	_apply_settings()
	var first := _loading
	_loading = false
	if message.playing and (first or _in_duel):
		_clear_question()
		if first:
			_screens.close()
			_enter_duel()
	elif message.playing:
		_link.send({"t": "leave"})
	elif first or (_in_duel and not _tossing):
		if first:
			_open_title()
			# Its page works while the menu shows, so that the roguelike opens at once.
			_start_run_host("prepare")
		else:
			_in_duel = false
			_open_menu()
		if first and Autoplay.is_on():
			add_child(Autoplay.new(self))


func _play_queue() -> void:
	if _playing or _waiting_for_table:
		return
	_playing = true
	while not _queue.is_empty():
		var message: Dictionary = _queue.pop_front()
		match message.t:
			"step":
				await _board.play(message)
				_hud.offer_extra(message.state.sides[0].get("extraCards", []))
			"ask":
				_hud.end_activation()
				_show_ask(message)
			"over":
				_hud.end_activation()
				await get_tree().create_timer(0.6).timeout
				_show_result(int(message.winner))
	_playing = false


func start(player: String, cpu: String) -> void:
	_last = [player, cpu]
	await _face_off(_screens.deck(player), _screens.deck(cpu))
	var first := await _toss_coin(randi() % 2, true)
	if _in_duel:
		_link.send({"t": "start", "player": player, "cpu": cpu, "seed": randi(), "first": first})


# The two decks face each other, or a boss makes an entrance; then the table appears.
func _face_off(own: Dictionary, foe: Dictionary, entrance := false) -> void:
	_in_duel = false
	_fighters = [own, foe]
	_art.preload_cards(own.all + foe.all)
	if entrance and Director.shows_cut_ins():
		_screens.boss(foe, _sounds)
		await _screens.boss_entered
	else:
		_sounds.play("ace")
		_screens.versus(_fighters)
		await _wait(VERSUS_TIME)
	_board.reset()
	_screens.close()
	_hud.show_fighters(own, foe)
	# The relics may need room beside the field.
	_layout()
	_enter_duel()


# A coin decides who begins: 0 the player, 1 the CPU. `may_choose`: whether a player who wins it can let the CPU begin.
func _toss_coin(winner: int, may_choose: bool) -> int:
	_tossing = true
	var coin: CoinToss
	if Director.shows_cut_ins():
		await _wait(TOSS_DELAY)
		coin = CoinToss.new(_hud, _fighters)
		_camera.add_child(coin)
		_sounds.play("coin")
		await coin.fly(winner)
		_sounds.play("coin_land")
		_arena.react(Vector3.ZERO, Hud.GOLD, 1.0)
		await _wait(TOSS_REST)
	var first := winner
	if winner == 0 and may_choose and _in_duel and not Autoplay.is_on():
		var choices := [["FIRST", _hud.answered.emit.bind([0]), Hud.GOLD], ["SECOND", _hud.answered.emit.bind([1]), Hud.BLUE]]
		_hud.ask_on_table("You won the toss! Go...", choices, true)
		var chosen: Variant = await _own_answer()
		first = chosen[0] if chosen else 0
	if coin:
		coin.leave()
	if _in_duel:
		_sounds.play("word")
		_hud.sweep("YOU GO FIRST" if first == 0 else "YOU GO SECOND", first)
		await _wait(TOSS_WORD)
	_tossing = false
	return first


func _wait(time: float) -> void:
	await get_tree().create_timer(time).timeout


# --- roguelike ---


# Passes a tap on a page of the run to the host; the page that follows comes back as a message.
func _ask_run(action: String, value: Variant) -> void:
	if action == "open":
		_screens.waiting("OPENING THE RUN")
		_start_run_host(action)
		return
	if action == "get-duelists":
		_get_duelists()
		return
	_link.send({"t": "run", "action": action, "value": value})
	if action == "leave":
		_open_menu()


func _start_run_host(action: String) -> void:
	_link.send({"t": "run", "action": action, "saves": RunSave.read(), "duelists": DuelistLibrary.places()})


# Fetches the duelists of the later eras; the roguelike then opens with them.
func _get_duelists() -> void:
	var library := DuelistLibrary.new()
	add_child(library)
	_screens.waiting("FETCHING THE DUELISTS")
	library.progressed.connect(_screens.show_progress)
	library.fetch()
	var done: bool = await library.finished
	library.queue_free()
	if not done:
		_run_news = "The duelists did not arrive. Check your connection and try again."
	_ask_run("open", null)


# The engine starts at once: its first moves wait in the queue until the table is there.
func _start_run_duel(message: Dictionary) -> void:
	_in_run = true
	_against_boss = message.boss
	_queue.clear()
	_waiting_for_table = true
	await _face_off(message.own, message.foe, _against_boss and not message.resumed)
	if _against_boss:
		_arena.react(Vector3.ZERO, Hud.RED, BOSS_WAVE)
		_camera.shake(BOSS_SHAKE)
	if not message.resumed:
		await _toss_coin(int(message.first), false)
	_waiting_for_table = false
	if _in_duel:
		_play_queue()


func _surrender() -> void:
	if not _in_run:
		_open_menu()
		return
	_link.send({"t": "surrender"})
	await _finish_moves()
	_clear_question()
	_show_result(1)


# Back from a run's duel to the page that follows it.
func _continue_run() -> void:
	_in_run = false
	_leave_table()
	_show_key_art()
	_screens.waiting("...")
	_ask_run("show", "")


func _enter_duel() -> void:
	_in_duel = true
	_sounds.music.play("boss" if _in_run and _against_boss else "duel")
	_set_speed()
	_showcase.put_away()
	_board.visible = true
	_show_space(true)
	_arena.show_table(true)
	_board.enter(_arena)
	_hud.start_duel()
	if not _warm:
		_warm = true
		_effects.warm_up(Vector3.UP, _art.back)
		_board.strikes.impacts.warm_up(Vector3.UP)
		_hud.warm_up()
	_camera.swoop()


func _show_result(winner: int) -> void:
	# The table stays in view behind the result.
	_in_duel = false
	_set_speed()
	if winner in [0, 1]:
		Profile.record(winner == 0)
	_sounds.play("ace" if winner == 0 else "crack")
	_sounds.music.play("win" if winner == 0 else "lose")
	_hud.end_duel()
	var fighter: Dictionary = _fighters[winner] if winner in range(_fighters.size()) else {}
	_screens.result(winner, fighter, _duel_facts(winner), [["Continue", Hud.GOLD, _continue_run]] if _in_run else [])


# What the duel came to, in a line.
func _duel_facts(winner: int) -> String:
	if _board.state.is_empty():
		return ""
	var turns := int(_board.state.turn)
	var facts := "%d %s" % [turns, "TURN" if turns == 1 else "TURNS"]
	return facts + "   ·   %d LP LEFT" % int(_board.state.lp[winner]) if winner in [0, 1] else facts


# --- questions ---


func _show_ask(ask: Dictionary) -> void:
	_drop_own_question()
	_ask = ask
	_picks.clear()
	_board.clear_marks()
	_hud.offer_phases([])
	var options: Array = ask.options
	_hud.offer_relics(_usable_relics(ask))
	match ask.kind:
		"command":
			var phases := []
			for i in options.size():
				if options[i].action in PHASE_ACTIONS:
					phases.append([i, options[i].action])
				elif int(options[i].at.l):
					_board.mark(options[i].at, USABLE)
			_hud.offer_phases(phases)
			_hud.offer_effects(_usable_effects().size())
			_tell_pendulum(ask.get("pendulum", ""))
		"zone":
			for option: Dictionary in options:
				_board.light_zone(option.at)
			_hud.ask_on_table(ask.title, [], true)
		"position":
			_hud.ask_position(ask)
		"chain":
			for option: Dictionary in options:
				if _on_table(option.at):
					_board.mark(option.at, CHOOSABLE)
			_hud.ask_chain(ask)
		"cards":
			if options.all(func(option: Dictionary) -> bool: return _on_table(option.at)):
				for option: Dictionary in options:
					_board.mark(option.at, PICKED if option.get("on") else CHOOSABLE)
				_ask_on_table()
			else:
				_hud.ask_cards(ask)
		_:
			_hud.ask_buttons(ask)


# Says once why the two scales allow no Pendulum Summon; a tap on a scale says it again.
func _tell_pendulum(reason: String) -> void:
	if reason and reason != _pendulum:
		_hud.tell(reason)
	_pendulum = reason


# The relic an option comes from, or "".
func _relic_of(option: Dictionary) -> String:
	return option.get("relic", "")


# Every relic behind the question or one of its options.
func _usable_relics(ask: Dictionary) -> Array:
	var keys := {}
	for source: Dictionary in [ask] + ask.options:
		if _relic_of(source):
			keys[_relic_of(source)] = true
	return keys.keys()


# A closer look at a relic, with a button to use it when it can be.
func _show_relic(player: int, item: Dictionary) -> void:
	_sounds.play("tap")
	_hud.clear_tools()
	var shown := item.duplicate()
	var uses := []
	if player == 0 and _ask:
		uses = range(_ask.options.size()).filter(func(i: int) -> bool: return _relic_of(_ask.options[i]) == item.id)
	if uses:
		shown.merge({"verb": "ACTIVATE", "send": uses})
	_hud.show_relic(shown, _use_relic.bind(item.name))


# One of the options a relic gives: the player picks the card when there are several.
func _use_relic(options: Array, title: String) -> void:
	if options.size() == 1:
		answer(options)
	else:
		_choose_option(options, title)


func _on_table(at: Dictionary) -> bool:
	return Places.on_field(int(at.l)) or (int(at.l) == Places.HAND and int(at.p) == 0)


func _ask_on_table() -> void:
	var buttons := []
	if _ask.max > 1:
		var ready := Hud.complete(_ask, _picks)
		var word := Hud.confirm_name(_ask, _picks)
		if word == Hud.CONFIRM:
			word += " %d" % _picks.size()
		buttons.append([word, _confirm, Hud.GOLD if ready else Hud.BLUE])
	if _ask.cancel:
		buttons.append([Hud.cancel_name(_ask), answer.bind(null), Hud.GOLD if _ask.get("finish") else Hud.BLUE])
	var in_hand := func(option: Dictionary) -> bool: return int(option.at.l) == Places.HAND
	_hud.ask_on_table(_ask.title, buttons, not _ask.options.any(in_hand))


func _confirm() -> void:
	if Hud.complete(_ask, _picks):
		answer(_picks.duplicate())


## The question on screen, empty when there is none.
func question() -> Dictionary:
	return _ask


func answer(picks: Variant) -> void:
	if _ask.is_empty():
		return
	_sounds.play("tap")
	var id: float = _ask.id
	_clear_question()
	_link.send({"t": "answer", "id": id, "picks": picks})


func _clear_question() -> void:
	_drop_own_question()
	_ask = {}
	_board.clear_marks()
	_hud.clear_tools()
	_hud.close_question()
	_hud.hide_card()
	_hud.offer_phases([])
	_hud.offer_effects(0)
	_hud.offer_relics([])
	_lift(-1)


# --- taps ---


func _unhandled_input(event: InputEvent) -> void:
	if not (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT):
		return
	if event.pressed:
		_press = event.position
	elif _press.distance_to(event.position) < TAP_SLOP:
		_tap(event.position)


## The place under a point: a hand card first, then the field.
func _place_at(point: Vector2) -> Dictionary:
	var hand := _board.hands()[0]
	for i in range(hand.size() - 1, -1, -1):
		if Geometry2D.is_point_in_polygon(point, _camera.outline(hand[i].global_transform, Places.CARD)):
			return {"p": 0, "l": Places.HAND, "s": i}
	for player in 2:
		for location: int in [Places.MONSTERS, Places.SPELLS, Places.GRAVE, Places.BANISHED, Places.EXTRA, Places.DECK]:
			var count := {Places.MONSTERS: 7, Places.SPELLS: 8}.get(location, 1) as int
			for sequence in count:
				var place := Transform3D(Basis(Vector3.RIGHT, -PI / 2), Places.spot(player, location, sequence))
				if Geometry2D.is_point_in_polygon(point, _camera.outline(place, Board.ZONE_SIZE)):
					# A shared Extra Monster Zone belongs to whoever has a card there.
					if location == Places.MONSTERS and sequence > 4 and player == 0 and not _board.card_at(0, location, sequence):
						if _board.card_at(1, location, 11 - sequence):
							return {"p": 1, "l": location, "s": 11 - sequence}
					return {"p": player, "l": location, "s": sequence}
	return {}


func _options_at(place: Dictionary) -> Array:
	var found := []
	if _ask.is_empty() or place.is_empty():
		return found
	for i in _ask.options.size():
		var option: Dictionary = _ask.options[i]
		if option.has("at") and _same_place(option.at, place):
			found.append(i)
	return found


## A pile counts as one place, whichever of its cards is meant.
func _same_place(one: Dictionary, other: Dictionary) -> bool:
	if int(one.l) & Places.PILES:
		return one.p == other.p and one.l == other.l
	return Places.key_of(one) == Places.key_of(other)


func _tap(point: Vector2) -> void:
	if not _in_duel or _choosing or _hud.covers(point):
		return
	_hud.clear_tools()
	var place := _place_at(point)
	if place.is_empty():
		_lift(-1)
		_hud.hide_card()
		return
	_lift(int(place.s) if int(place.l) == Places.HAND else -1)
	var options := _options_at(place)
	match _ask.get("kind", ""):
		"zone":
			if options:
				answer([options[0]])
				return
		"cards", "chain":
			if options:
				_pick(options, place)
		"command":
			if options.size() > 1 and int(place.l) & Places.PILES:
				_choose_option(options, PILE_NAMES[int(place.l)])
				return
			if options:
				_sounds.play("tap")
				_hud.show_card(int(_ask.options[options[0]].code), point)
				var actions := options.map(func(i: int) -> Array: return [i, _ask.options[i].action])
				_hud.show_actions(actions, _top_of(place))
	var card := _board.card_at(int(place.p), int(place.l), int(place.s))
	if card and card.code:
		_hud.show_card(card.code, point)
		if _pendulum and int(place.p) == 0 and int(place.l) == Places.SPELLS and int(place.s) in Places.SCALES:
			_hud.tell(_pendulum)
	elif options.is_empty() and int(place.l) & (Places.GRAVE | Places.BANISHED):
		_browse(place)
	elif options.is_empty() and int(place.l) == Places.EXTRA and int(place.p) == 0:
		_hud.show_extra()


# One of the buttons over a card. An effect cannot be taken back, so a card that could do something else asks first.
func _command(option: int) -> void:
	var chosen: Dictionary = _ask.options[option]
	if chosen.action != "effect" or _options_at(chosen.at).size() == 1:
		answer([option])
		return
	_confirm_effect([option])


# Everything the player can activate now. Copies of a card in the same place count once, and relics have a bar of their own.
func _usable_effects() -> Array:
	var found := []
	var seen := []
	for i in _ask.options.size():
		var option: Dictionary = _ask.options[i]
		if not option.has("text") or _relic_of(option):
			continue
		var same := [option.code, option.what, option.at.l]
		if same not in seen:
			seen.append(same)
			found.append(i)
	return found


# Shows all effects to choose from.
func _choose_effect() -> void:
	if not _ask.is_empty() and not _choosing:
		_confirm_effect(_usable_effects())


# Shows what options do and uses the one the player settles on, if any.
func _confirm_effect(options: Array) -> void:
	_hud.clear_tools()
	_hud.hide_card()
	_lift(-1)
	_hud.ask_effects(options.map(func(i: int) -> Dictionary: return _ask.options[i]))
	var chosen: Variant = await _own_answer()
	if chosen != null:
		answer([options[chosen[0]]])


func _pick(options: Array, place: Dictionary) -> void:
	if _ask.max == 1:
		# A card with several usable effects needs a second question.
		if options.size() == 1:
			answer([options[0]])
		else:
			var labels := options.map(func(i: int) -> Dictionary: return {"label": _ask.options[i].label})
			_hud.ask_buttons({"title": "Which effect?", "options": labels})
			var chosen: Variant = await _own_answer()
			if chosen != null:
				answer([options[chosen[0]]])
		return
	var option: int = options[0]
	if option in _picks:
		_picks.erase(option)
	elif _picks.size() < _ask.max:
		_picks.append(option)
	_board.mark(place, PICKED if option in _picks else CHOOSABLE)
	_ask_on_table()


# Whoever waits for an answer to a question of the screen's own gets none: the duel goes on, and the next answer is for
# the engine.
func _drop_own_question() -> void:
	if _choosing:
		_hud.answered.emit(null)


## The answer to a question the screen asks for itself, which the engine must not see.
func _own_answer() -> Variant:
	_choosing = true
	_hud.answered.disconnect(answer)
	var chosen: Variant = await _hud.answered
	_hud.answered.connect(answer)
	_hud.close_question()
	_hud.hide_card()
	_choosing = false
	return chosen


func _show_cards(title: String, cards: Array) -> Variant:
	_hud.ask_cards({"title": title, "options": cards, "min": 1, "max": 1, "cancel": true})
	return await _own_answer()


# Lets the player pick one of the question's options by its card.
func _choose_option(options: Array, title: String) -> void:
	var asked: float = _ask.id
	var chosen: Variant = await _show_cards(title, options.map(func(i: int) -> Dictionary: return _ask.options[i]))
	if chosen != null and _ask.get("id") == asked:
		answer([options[chosen[0]]])


## Looks through a Graveyard or the banished cards.
func _browse(place: Dictionary) -> void:
	if _board.state.is_empty() or not _ask.get("kind", "") in ["", "command"]:
		return
	var side: Dictionary = _board.state.sides[int(place.p)]
	var codes: Array = side.grave if int(place.l) == Places.GRAVE else side.banished
	if codes:
		_show_cards(PILE_NAMES[int(place.l)], codes.map(func(code: float) -> Dictionary: return {"code": code}))


func _top_of(place: Dictionary) -> Vector2:
	var card := _board.card_at(int(place.p), int(place.l), int(place.s))
	if not card:
		return _camera.unproject_position(Places.spot(int(place.p), int(place.l), int(place.s)))
	var top := Vector2(card_center(card).x, INF)
	for corner in _camera.outline(card.global_transform, Places.CARD):
		top.y = minf(top.y, corner.y)
	if int(place.l) == Places.HAND:
		top.y -= _camera.hand_height * 0.22
	return top


func card_center(card: Card3D) -> Vector2:
	return _camera.unproject_position(card.global_position)


func _lift(index: int) -> void:
	if _camera.lifted != index:
		_camera.lifted = index
		_board.layout_hand(0, 0.12)


# --- numbers under the monsters ---


func _process(_delta: float) -> void:
	_place_stats()


# Also after each move of the camera: tweens move it later in the frame than _process, and the numbers would trail.
func _place_stats() -> void:
	var stats := {}
	# In a close-up they would stand before the scene.
	if not _board.state.is_empty() and not _board.director.is_staged() and not _board.holds_up_card:
		for player in 2:
			var row: Array = _board.state.sides[player].monsters
			for sequence in row.size():
				var card := _board.card_at(player, Places.MONSTERS, sequence)
				if card and card.lies() and row[sequence] and row[sequence].code:
					stats[Places.key(player, Places.MONSTERS, sequence)] = _stat_line(row[sequence], card)
	_hud.show_stats(stats)


func _stat_line(info: Dictionary, card: Card3D) -> Dictionary:
	var text := "%d / %d" % [info.atk, info.def]
	return {"text": text, "at": _camera.unproject_position(card.global_position + Vector3(0, 0, 0.92))}
