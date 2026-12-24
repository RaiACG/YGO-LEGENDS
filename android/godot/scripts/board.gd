class_name Board
extends Node3D
## The cards on the table. It plays what happened (duel-host.js events) one after the other, then puts every card where
## the engine says it is, so nothing can drift.

const ZONE := preload("res://shaders/zone.gdshader")
const ZONE_SIZE := Vector2(1.56, 1.6)
const NEAR_RIM := Color(0.35, 0.75, 1.0, 0.75)
const FAR_RIM := Color(1.0, 0.38, 0.42, 0.75)
const GOLD := Color(1.0, 0.8, 0.35)
const PILE_LAYERS := 6
const CARDS_PER_LAYER := 7
const LAYER_HEIGHT := 0.045
const MATERIAL_STEP := Vector3(0.09, -0.012, 0.07)

const TYPE_EXTRA := 0x40 | 0x2000 | 0x800000 | 0x4000000
const TYPE_RITUAL := 0x80
const ACE_ATTACK := 2500
const ACE_TIME := 1.25
const ATTRIBUTE_COLORS := {
	1: Color(0.8, 0.55, 0.25), 2: Color(0.25, 0.6, 1.0), 4: Color(1.0, 0.35, 0.15),
	8: Color(0.3, 0.95, 0.5), 16: Color(1.0, 0.92, 0.6), 32: Color(0.66, 0.35, 1.0), 64: Color(1.0, 0.8, 0.3),
}

var art: CardArt
var effects: Effects
var arena: Arena
var sounds: Sounds
var hud: Hud
var camera: DuelCamera
var state := {}
var _cards := {}
var _hands: Array[Array] = [[], []]
var _piles := {}
var _zones := {}
var _materials := {}


func _ready() -> void:
	for player in 2:
		for sequence in 5:
			_add_zone(player, Places.MONSTERS, sequence)
			_add_zone(player, Places.SPELLS, sequence)
		_add_zone(player, Places.SPELLS, Places.FIELD_ZONE)
		for location: int in [Places.GRAVE, Places.BANISHED, Places.DECK, Places.EXTRA]:
			_add_zone(player, location, 0)
	for sequence: int in [5, 6]:
		_add_zone(0, Places.MONSTERS, sequence, GOLD)


func _add_zone(player: int, location: int, sequence: int, color := Color.TRANSPARENT) -> void:
	var mesh := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = ZONE_SIZE
	var material := ShaderMaterial.new()
	material.shader = ZONE
	material.render_priority = -1
	material.set_shader_parameter("size", ZONE_SIZE)
	if color.a == 0:
		color = NEAR_RIM if player == 0 else FAR_RIM
		if location != Places.MONSTERS:
			color.a = 0.5
	material.set_shader_parameter("rim", color)
	mesh.mesh = quad
	mesh.material_override = material
	mesh.rotation.x = -PI / 2
	mesh.position = Places.spot(player, location, sequence) * Vector3(1, 0, 1) + Vector3.UP * 0.006
	add_child(mesh)
	_zones[Places.key(player, location, sequence)] = material


# --- where cards go ---


func place_of(player: int, location: int, sequence: int, pos: int) -> Transform3D:
	var spot := Places.spot(player, location, sequence)
	if location & Places.PILES:
		spot.y += _pile_height(player, location)
	return Transform3D(Places.lie(player, location, pos), spot)


func _pile_count(player: int, location: int) -> int:
	if state.is_empty():
		return 0
	var side: Dictionary = state.sides[player]
	match location:
		Places.DECK:
			return int(side.deck)
		Places.EXTRA:
			return int(side.extra)
		Places.GRAVE:
			return side.grave.size()
	return side.banished.size()


func _pile_height(player: int, location: int) -> float:
	return ceili(_pile_count(player, location) / float(CARDS_PER_LAYER)) * LAYER_HEIGHT


func card_at(player: int, location: int, sequence: int) -> Card3D:
	if location == Places.HAND:
		var hand := _hands[player]
		return hand[sequence] if sequence < hand.size() else null
	return _cards.get(Places.key(player, location, sequence))


func _card_from(at: Dictionary) -> Card3D:
	return card_at(int(at.p), int(at.l), int(at.s))


## Takes a card from its place for a move: the one lying there, or a new one on top of a pile.
func _take(at: Dictionary, code: int) -> Card3D:
	var player := int(at.p)
	var location := int(at.l)
	var sequence := int(at.s)
	var card := card_at(player, location, sequence)
	if location == Places.HAND and card:
		_hands[player].remove_at(sequence)
	elif card:
		_cards.erase(Places.key_of(at))
	else:
		card = Card3D.new(art)
		add_child(card)
		var from := location & ~Places.OVERLAY
		card.transform = place_of(player, from if from else Places.DECK, sequence, int(at.pos))
	if code:
		card.show_code(code)
	return card


func layout_hand(player: int, time := 0.28) -> void:
	var hand := _hands[player]
	for i in hand.size():
		var card: Card3D = hand[i]
		card.travel(camera.hand_place(player, i, hand.size(), card.code != 0), time)


func hands() -> Array[Array]:
	return _hands


# --- playing what happened ---


func play(step: Dictionary) -> void:
	if state.is_empty():
		state = step.state
	for event: Dictionary in step.events:
		var method := "_on_" + (event.k as String).replace("-", "_")
		if has_method(method):
			await call(method, event)
	sync(step.state)


func _pause(time: float) -> void:
	await get_tree().create_timer(time).timeout


func _on_draw(event: Dictionary) -> void:
	var player := int(event.p)
	for code: float in event.codes:
		var card := Card3D.new(art)
		add_child(card)
		card.transform = place_of(player, Places.DECK, 0, 0)
		card.show_code(int(code))
		_hands[player].append(card)
		sounds.play("draw", randf_range(0.94, 1.06))
		layout_hand(player, 0.42)
		await _pause(0.1)
	await _pause(0.3)


func _on_move(event: Dictionary) -> void:
	var from: Dictionary = event.from
	var to: Dictionary = event.to
	var goal := int(to.l)
	var player := int(to.p)
	var card := _take(from, int(event.code))
	if goal == Places.HAND:
		_hands[player].append(card)
		layout_hand(player, 0.4)
		if int(from.l) == Places.HAND:
			layout_hand(int(from.p))
		sounds.play("draw")
		await _pause(0.3)
		return
	if int(from.l) == Places.HAND:
		layout_hand(int(from.p))
	if goal == 0 or goal & Places.OVERLAY:
		await _absorb(card, to)
		return
	var destroyed := Places.on_field(int(from.l)) and goal == Places.GRAVE
	if destroyed:
		_shatter(card)
	var key := Places.key_of(to)
	var place := place_of(player, goal, int(to.s), int(to.pos))
	if Places.on_field(goal):
		if _cards.has(key):
			_cards[key].queue_free()
		_cards[key] = card
		card.travel(place, 0.3, 1.0)
		sounds.play("card")
		await _pause(0.3)
	else:
		sounds.play("card", 0.85, -4)
		card.travel(place, 0.34, 0.8).tween_callback(card.queue_free)
		await _pause(0.18)


# A token leaving the game, or a card that becomes an Xyz Monster's material.
func _absorb(card: Card3D, to: Dictionary) -> void:
	if int(to.l) & Places.OVERLAY:
		var spot := place_of(int(to.p), int(to.l) & ~Places.OVERLAY, int(to.s), Places.FACE_UP)
		effects.sparks(card.global_position, GOLD, 14, 3.0)
		card.travel(spot.scaled_local(Vector3.ONE * 0.6), 0.3, 1.2).tween_callback(card.queue_free)
	else:
		card.queue_free()
	await _pause(0.2)


func _shatter(card: Card3D) -> void:
	card.flash(0.3)
	effects.sparks(card.global_position, Color(0.75, 0.85, 1.0), 34, 6.0)
	effects.ring(card.global_position, 2.6, Color(0.7, 0.85, 1.0, 0.8), 0.4)
	sounds.play("break", randf_range(0.9, 1.1))


func _on_summon(event: Dictionary) -> void:
	var card := _card_from(event.at)
	if not card:
		return
	var type := int(event.type)
	var color: Color = ATTRIBUTE_COLORS.get(int(event.attribute), GOLD)
	card.show_code(int(event.code))
	var ace: bool = type & (TYPE_EXTRA | TYPE_RITUAL) or event.attack >= ACE_ATTACK
	var spot := card.transform
	var at := Places.spot(int(event.at.p), int(event.at.l), int(event.at.s))
	if ace:
		sounds.play("ace")
		effects.beam(at, 2.2, 9.0, color, 1.0)
		hud.cut_in(int(event.code), event.name, color, ACE_TIME, int(event.at.p) == 1)
		arena.flare(1.0)
		await _pause(ACE_TIME)
	else:
		sounds.play("summon", 1.0 if event.how == "normal" else 1.12, -4)
		effects.beam(at, 1.4, 5.0, color, 0.6)
	# The card hangs in the air, then slams down.
	var raised := place_of(int(event.at.p), int(event.at.l), int(event.at.s), card.pos)
	raised.origin += Vector3.UP * (3.2 if ace else 1.6)
	card.transform = raised.scaled_local(Vector3.ONE * 1.15)
	card.flash(0.5)
	card.travel(spot, 0.2 if ace else 0.24)
	await _pause(0.2)
	sounds.play("slam", 0.85 if ace else 1.1, 0 if ace else -5)
	effects.ring(at, 7.5 if ace else 4.0, color, 0.7)
	effects.sparks(at, color, 90 if ace else 30, 8.0 if ace else 4.5)
	camera.shake(0.22 if ace else 0.05)
	await _pause(0.45 if ace else 0.25)


func _on_position(event: Dictionary) -> void:
	var card := _card_from(event.at)
	if not card:
		return
	card.show_code(int(event.code))
	card.pos = int(event.pos)
	card.travel(place_of(int(event.at.p), int(event.at.l), int(event.at.s), card.pos), 0.3, 0.7)
	sounds.play("card", 1.15)
	await _pause(0.3)


func _on_chain(event: Dictionary) -> void:
	var at := Places.spot(int(event.at.p), int(event.at.l), int(event.at.s))
	var card := _card_from(event.at)
	if card and int(event.at.l) != Places.HAND:
		card.flash(0.5)
		effects.ring(at, 3.4, GOLD, 0.6)
	sounds.play("chain", 1.0 + 0.12 * (event.size - 1))
	hud.activation(int(event.code), event.name, int(event.size), int(event.at.p) == 1)
	await _pause(0.75)


func _on_resolve(_event: Dictionary) -> void:
	hud.end_activation()


func _on_negated(_event: Dictionary) -> void:
	hud.note("NEGATED", FAR_RIM)
	await _pause(0.5)


func _on_target(event: Dictionary) -> void:
	for at: Dictionary in event.cards:
		var card := _card_from(at)
		if card:
			effects.ring(card.global_position, 2.8, FAR_RIM, 0.6)
	await _pause(0.3)


func _on_turn(event: Dictionary) -> void:
	sounds.play("turn")
	arena.show_turn(int(event.p))
	hud.turn_banner(int(event.p) == 0)
	await _pause(0.9)


func _on_phase(event: Dictionary) -> void:
	hud.show_phase(int(event.phase))


func _on_damage(event: Dictionary) -> void:
	hud.life_change(int(event.p), -int(event.amount))
	sounds.play("life")
	camera.shake(clampf(event.amount / 8000.0, 0.04, 0.35))
	await _pause(0.55)


func _on_pay(event: Dictionary) -> void:
	hud.life_change(int(event.p), -int(event.amount))
	sounds.play("life", 1.2, -6)
	await _pause(0.4)


func _on_recover(event: Dictionary) -> void:
	hud.life_change(int(event.p), int(event.amount))
	sounds.play("chain", 0.8)
	await _pause(0.4)


func _on_coin(event: Dictionary) -> void:
	hud.note("  ".join(event.results.map(func(r: float) -> String: return "HEADS" if r else "TAILS")), GOLD)
	await _pause(0.8)


func _on_dice(event: Dictionary) -> void:
	hud.note("  ".join(event.results.map(func(r: float) -> String: return str(int(r)))), GOLD)
	await _pause(0.8)


func _on_attack(event: Dictionary) -> void:
	var card := _card_from(event.from)
	if not card:
		return
	effects.ring(card.global_position, 2.6, FAR_RIM, 0.4)
	card.flash(0.3)
	sounds.play("chain", 0.7)
	await _pause(0.28)


# The attacker rises, strikes its target (or the duelist) and returns.
func _on_battle(event: Dictionary) -> void:
	var card := _card_from(event.from)
	if not card:
		return
	var player := int(event.from.p)
	var home := card.transform
	var goal := Vector3(0, 0.6, -6.2 if player == 0 else 6.2)
	var target: Card3D = null
	if event.to:
		target = _card_from(event.to)
		goal = Places.spot(int(event.to.p), int(event.to.l), int(event.to.s)) + Vector3.UP * 0.35
	var away := (goal - home.origin).normalized()
	var windup := Transform3D(home.basis, home.origin - away * 0.7 + Vector3.UP * 0.9)
	card.travel(windup, 0.2)
	await _pause(0.2)
	sounds.play("attack")
	card.travel(Transform3D(home.basis, goal - away * 0.5), 0.13)
	await _pause(0.12)
	var color := NEAR_RIM if player == 0 else FAR_RIM
	sounds.play("hit")
	effects.ring(goal, 5.0, Color(1.0, 0.85, 0.6), 0.45)
	effects.sparks(goal, color.lightened(0.3), 80, 9.0, 0.14)
	camera.shake(0.24)
	arena.flare(0.4)
	if target:
		target.flash(0.35)
	await _pause(0.1)
	card.travel(home, 0.3, 0.5)
	await _pause(0.25)


# --- the engine's board ---


func sync(new_state: Dictionary) -> void:
	state = new_state
	var seen := {}
	for player in 2:
		var side: Dictionary = state.sides[player]
		_sync_row(player, Places.MONSTERS, side.monsters, seen)
		_sync_row(player, Places.SPELLS, side.spells, seen)
		_sync_hand(player, side.hand)
		_sync_pile(player, Places.DECK, 0)
		_sync_pile(player, Places.EXTRA, 0)
		_sync_pile(player, Places.GRAVE, int(side.grave.back()) if side.grave else 0)
		_sync_pile(player, Places.BANISHED, int(side.banished.back()) if side.banished else 0)
	for key: String in _cards.keys():
		if not seen.has(key):
			_cards[key].queue_free()
			_cards.erase(key)
	hud.sync(state)


func _sync_row(player: int, location: int, row: Array, seen: Dictionary) -> void:
	for sequence in row.size():
		if row[sequence] == null:
			continue
		var info: Dictionary = row[sequence]
		var key := Places.key(player, location, sequence)
		seen[key] = true
		var place := place_of(player, location, sequence, int(info.pos))
		var card: Card3D = _cards.get(key)
		if not card:
			card = Card3D.new(art)
			add_child(card)
			card.transform = place
			_cards[key] = card
		card.show_code(int(info.code))
		card.pos = int(info.pos)
		if not card.transform.is_equal_approx(place):
			card.travel(place, 0.2)
		_sync_materials(key, info.get("materials", []), place)


# Xyz materials peek out from under their monster.
func _sync_materials(key: String, codes: Array, place: Transform3D) -> void:
	var shown: Array = _materials.get(key, [])
	for card: Card3D in shown:
		card.queue_free()
	shown = []
	for i in codes.size():
		var card := Card3D.new(art)
		add_child(card)
		card.show_code(int(codes[i]))
		card.dim(0.35)
		card.transform = place.translated(MATERIAL_STEP * (i + 1))
		shown.append(card)
	_materials[key] = shown


func _sync_hand(player: int, cards: Array) -> void:
	var hand := _hands[player]
	while hand.size() > cards.size():
		hand.pop_back().queue_free()
	while hand.size() < cards.size():
		var card := Card3D.new(art)
		add_child(card)
		card.transform = place_of(player, Places.DECK, 0, 0)
		hand.append(card)
	for i in cards.size():
		hand[i].show_code(int(cards[i].code))
	layout_hand(player)


# Decks and piles: a few stacked cards, thicker with more cards, the top one face up in the Graveyard.
func _sync_pile(player: int, location: int, top: int) -> void:
	var key := Places.key(player, location, 0)
	var count := _pile_count(player, location)
	var pile: Array = _piles.get(key, [])
	var layers := ceili(count / float(CARDS_PER_LAYER))
	while pile.size() > layers:
		pile.pop_back().queue_free()
	while pile.size() < layers:
		var card := Card3D.new(art)
		add_child(card)
		pile.append(card)
	for i in pile.size():
		var card: Card3D = pile[i]
		var place := Transform3D(
			Places.lie(player, location, Places.FACE_UP if top else 0), Places.spot(player, location, 0)
		)
		place.origin.y += i * LAYER_HEIGHT
		card.transform = place
		card.show_code(top)
	_piles[key] = pile


# --- lights for choices ---


func clear_marks() -> void:
	for card: Card3D in _cards.values():
		card.glow(Color.TRANSPARENT)
	for cards: Array in _hands + _piles.values():
		for card: Card3D in cards:
			card.glow(Color.TRANSPARENT)
	for zone: ShaderMaterial in _zones.values():
		zone.set_shader_parameter("lit", 0.0)


func mark(at: Dictionary, color: Color) -> void:
	var card := _card_from(at)
	if int(at.l) & Places.PILES:
		# The top card stands for its pile.
		var pile: Array = _piles.get(Places.key(int(at.p), int(at.l), 0), [])
		card = pile.back() if pile else null
	if card:
		card.glow(color)


func light_zone(at: Dictionary, on := true) -> void:
	var zone := _zone(at)
	if zone:
		zone.set_shader_parameter("lit", 1.0 if on else 0.0)


# Both players share the two Extra Monster Zones, each counting them from their own left.
func _zone(at: Dictionary) -> ShaderMaterial:
	var player := int(at.p)
	var sequence := int(at.s)
	if int(at.l) == Places.MONSTERS and sequence > 4 and player == 1:
		return _zones[Places.key(0, Places.MONSTERS, 11 - sequence)]
	return _zones.get(Places.key(player, int(at.l), sequence))
