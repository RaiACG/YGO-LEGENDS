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
## Monsters lie a little larger than the other cards.
const MONSTER_SCALE := 1.1
const LAYER_HEIGHT := 0.045
const MATERIAL_STEP := Vector3(0.09, -0.012, 0.07)

## The seal of a summoning: its star's corners and colour. Fusion, Ritual, Synchro, Xyz, Link.
const PLAIN_SEAL := 3.0
const SEALS := {
	0x40: [5.0, Color(0.78, 0.4, 1.0)], 0x80: [6.0, Color(0.35, 0.6, 1.0)], 0x2000: [4.0, Color(0.5, 1.0, 0.7)],
	0x800000: [7.0, Color(1.0, 0.82, 0.4)], 0x4000000: [8.0, Color(0.3, 0.75, 1.0)],
}
const SPELL := 2
const TRAP := 4
const SPELL_COLOR := Color(0.25, 0.95, 0.72)
const TRAP_COLOR := Color(1.0, 0.35, 0.75)
const SHARD_LIGHT := Color(0.7, 0.85, 1.0)
const SPIRIT_HEIGHT := 4.6
## How long an attacker's phantom stays once its blow is under way: it must not hide it.
const ATTACK_SPIRIT := 0.2
## How long an attack gathers, and that of a strong monster.
const AIM_PAUSE := 0.36
const SWEEP_PAUSE := 0.3
const CHARGE := 0.24
const STRONG_CHARGE := 0.45
## How far the attacker leans back before it flies, how long its blow stands alone, and its way home.
const DRAW_TILT := 0.6
const BLOW_REST := 0.1
const HOME_TIME := 0.5
## Life Points lost at once that crack the display.
const HEAVY_DAMAGE := 2000
const BATTLE_PHASE := 8
## The camera moves around what it shows, towards the side the blow comes from.
const STAGE_HEIGHT := Vector3(0, 0.8, 0)
const SUMMON_TURN := 0.16
const ATTACK_TURN := 0.22
## A monster shows itself above its zone before it falls: how high, how much larger, and how far it turns to the camera.
const PRESENT_HEIGHT := 3.2
const PRESENT_SCALE := 2.0
const PRESENT_TURN := 0.75
## How far it is drawn to the middle of the view, clear of the panels, and how far behind it the darkness starts.
const PRESENT_CENTRING := 0.75
const PRESENT_CLEARANCE := 1.2
const PRESENT_TIME := 0.24
const PRESENT_REST := 0.36
const FALL_TIME := 0.1
## A great monster hangs over its zone after its scene, then strikes the table: how long each takes.
const ACE_REST := 0.42
## The card appears this long before its scene has faded.
const ACE_OVERLAP := 0.14
const ACE_FALL_TIME := 0.15
const ACE_BLOW := 8.5
const BLOW := 5.0
## A Tribute or a material turns into light.
const OFFERINGS: Array[String] = ["material", "tribute"]
const ASCENT := 2.4
const ASCENT_TIME := 0.5
const OFFERING_LIGHT := Color(0.75, 0.88, 1.0)
## How brightly a plain summon lights the table, and the chunks an ace throws up.
const SUMMON_LAMP := 4.0
const ACE_DEBRIS := 40
## How long the seal under it is seen before the gate opens.
const GATE_DELAY := 0.22
const ACE_TIME := 1.6
## How long Life Points take to fly into their plate, and to be paid.
const LIFE_PAUSE := FlyingNumber.TIME + 0.05
## The burst where a duelist is struck, and that of the blow that ends the duel.
const DIRECT_SIZE := 7.0
const FINISH_SIZE := 17.0
const FINISH_TIME := 1.2
const FINISH_REST := 0.7
const FINISH_LAMP := 14.0
const FINISH_DEBRIS := 110
const FINISH_THROW := 14.0
const FINISH_COLOR := Color(1.0, 0.16, 0.2)
## The size of the swords over an attacking monster, and the speed lines after them.
const SWORDS_SIZE := 2.2
const RUSH_TIME := 0.4
## The light of a pile that takes a card in.
const PILE_LIGHTS := {Places.GRAVE: Color(0.25, 0.6, 1.0), Places.BANISHED: Color(0.75, 0.3, 1.0)}
const SWALLOW_DELAY := 0.26
## The first phases of a turn follow each other quickly.
const PHASE_TIME := 0.62
const PHASE_PAUSE := 0.42
## How long an activated card and what it does can be read, and how long CHAIN and RESOLVE stand.
const ACTIVATION_TIME := 1.05
const WORD_REST := 0.22
const RESOLVE_PAUSE := 0.5
## Whose turn it is before the first.
const NOBODY := -1
## The opening hands: a card's flight, the time between two, and how long the player's are held up.
const DEAL_TIME := 0.36
const DEAL_STEP := 0.13
const DEAL_LOOK := 0.35
const DEAL_ARC := 0.8
const DEAL_PITCH := 0.92
const DEAL_PITCH_STEP := 0.05
## How strongly the arena answers to a plain summon, an effect and a card that breaks; an ace is 1.
const SUMMON_WAVE := 0.45
const EFFECT_WAVE := 0.5
const BROKEN_WAVE := 0.55
## Cards destroyed together burst almost at once.
const DESTROYED_PAUSE := 0.07
## An effect strikes the card it destroys with a bolt from above.
const BOLT_HEIGHT := 9.0
const BOLT_TIME := 0.4
const BOLT_BLOW := 4.6
const TARGET_TIME := 0.5
## How much longer the scene is when the monster bursts out of its card.
const BURST_TIME := 0.5
const ATTRIBUTE_COLORS := {
	1: Color(0.8, 0.55, 0.25), 2: Color(0.25, 0.6, 1.0), 4: Color(1.0, 0.35, 0.15),
	8: Color(0.3, 0.95, 0.5), 16: Color(1.0, 0.92, 0.6), 32: Color(0.66, 0.35, 1.0), 64: Color(1.0, 0.8, 0.3),
}

var art: CardArt
var effects: Effects
var bursts := Bursts.new()
var strikes := Strikes.new()
var arena: Arena
var sounds: Sounds
var hud: Hud
var camera: DuelCamera
var fx: ScreenFx
var director := Director.new()
var state := {}
## Whether a summoned card is held up over the table, where the monsters' numbers would cover it.
var holds_up_card := false
var _veil := Veil.new()
var _cards := {}
var _hands: Array[Array] = [[], []]
var _piles := {}
var _zones := {}
var _materials := {}
# The pictures of the cards just given up for a summon, and whether the next card to move is the one summoned.
var _offered: Array[Texture2D] = []
var _entering := false
var _turn_of := NOBODY
# The numbers over the cards of the chain (ChainMark), and whether it has begun to resolve.
var _chain_marks: Array[ChainMark] = []
# Each link's colour and place on the table, and the colour of the one that takes effect now (no colour: none does).
var _acts: Array[Dictionary] = []
var _effect_color := Color.TRANSPARENT
var _resolving := false
# Where the last blow landed, and the monster that will burst from it.
var _struck_at := Vector3.INF
var _beaten: Card3D
# Points from the attacker to its target while an attack is under way, and the attacker's place (Places.key).
var _aim: AimLine
var _attacker := ""


func _ready() -> void:
	director.camera = camera
	camera.add_child(_veil)
	director.fx = fx
	director.sounds = sounds
	director.move_hands = _move_hands
	add_child(director)
	bursts.effects = effects
	add_child(bursts)
	strikes.effects = effects
	bursts.sounds = sounds
	strikes.sounds = sounds
	hud.chain.sounds = sounds
	add_child(strikes)
	for player in 2:
		for sequence in 5:
			_add_zone(player, Places.MONSTERS, sequence)
			_add_zone(player, Places.SPELLS, sequence)
		_add_zone(player, Places.SPELLS, Places.FIELD_ZONE)
		for location: int in [Places.GRAVE, Places.BANISHED, Places.DECK, Places.EXTRA]:
			_add_zone(player, location, 0)
	for sequence: int in [5, 6]:
		_add_zone(0, Places.MONSTERS, sequence, GOLD)


## Moves the duel to an arena.
func enter(new_arena: Arena) -> void:
	arena = new_arena
	director.arena = arena
	sounds.surround(arena.ambience)
	for zone: ShaderMaterial in _zones.values():
		zone.set_shader_parameter("glass", arena.zone_glass)
	for player in 2:
		arena.wound(player, hud.life_lost(player))
	if state:
		arena.show_turn(int(state.player))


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
	var turn := Places.lie(player, location, pos)
	return Transform3D(turn.scaled_local(Vector3.ONE * MONSTER_SCALE) if location == Places.MONSTERS else turn, spot)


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
	card.wake(false)
	card.shroud(false)
	return card


func layout_hand(player: int, time := 0.28) -> void:
	var hand := _hands[player]
	for i in hand.size():
		var card: Card3D = hand[i]
		card.travel(camera.hand_place(player, i, hand.size(), card.code != 0), time)


# Takes both hands out of the view for a scene, or brings them back.
func _move_hands(away: bool, time: float) -> void:
	camera.hands_away = away
	for player in 2:
		layout_hand(player, time)


func hands() -> Array[Array]:
	return _hands


## Clears the table for another duel.
func reset() -> void:
	_effect_color = Color.TRANSPARENT
	_acts.clear()
	_let_go()
	state = {}
	_offered.clear()
	_end_aim()
	_clear_marks_of_chain()
	for cards: Array in _hands + _piles.values() + _materials.values() + [_cards.values()]:
		for card: Card3D in cards:
			card.queue_free()
	_hands = [[], []]
	_turn_of = NOBODY
	for kept: Dictionary in [_piles, _materials, _cards]:
		kept.clear()
	clear_marks()


# --- playing what happened ---


func play(step: Dictionary) -> void:
	if state.is_empty():
		state = step.state
		for player in 2:
			_sync_pile(player, Places.DECK, 0)
			_sync_pile(player, Places.EXTRA, 0)
	_struck_at = Vector3.INF
	for i: int in step.events.size():
		var event: Dictionary = step.events[i]
		var method := "_on_" + (event.k as String).replace("-", "_")
		var next: String = step.events[i + 1].k if i + 1 < step.events.size() else ""
		_entering = next == "summon"
		if has_method(method):
			await call(method, event)
		director.close(next)
	sync(step.state)


func _pause(time: float) -> void:
	await get_tree().create_timer(time).timeout


func _on_relic(event: Dictionary) -> void:
	hud.relic_acts(int(event.p), event.id)
	sounds.play("card")


func _on_draw(event: Dictionary) -> void:
	var player := int(event.p)
	if _turn_of == NOBODY and Director.shows_cut_ins():
		await _deal(player, event.codes)
		return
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


# The opening hand, card by card: the player's own are held up for a look before they go into the hand.
func _deal(player: int, codes: Array) -> void:
	for i in codes.size():
		var card := Card3D.new(art)
		add_child(card)
		card.transform = place_of(player, Places.DECK, 0, 0)
		card.show_code(int(codes[i]))
		_hands[player].append(card)
		sounds.play("draw", DEAL_PITCH + i * DEAL_PITCH_STEP)
		if player == 0:
			card.travel(camera.deal_place(i, codes.size()), DEAL_TIME, DEAL_ARC, Tween.EASE_OUT)
		else:
			layout_hand(player, DEAL_TIME)
		await _pause(DEAL_STEP if player == 0 else DEAL_STEP / 2)
	if player == 0:
		await _pause(DEAL_TIME + DEAL_LOOK)
		sounds.play("card")
		layout_hand(player, DEAL_TIME)
	await _pause(DEAL_TIME)


func _on_move(event: Dictionary) -> void:
	var from: Dictionary = event.from
	var to: Dictionary = event.to
	var goal := int(to.l)
	var player := int(to.p)
	var why: String = event.get("why", "")
	var destroyed := Places.on_field(int(from.l)) and why == "destroyed"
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
	if why in OFFERINGS or goal & Places.OVERLAY:
		await _offer(card, to)
		return
	if goal == 0:
		await _absorb(card)
		return
	if destroyed or card == _beaten:
		_beaten = null
		_shatter(card)
	var key := Places.key_of(to)
	var place := place_of(player, goal, int(to.s), int(to.pos))
	if Places.on_field(goal):
		if _cards.has(key):
			_cards[key].queue_free()
		_cards[key] = card
		if _entering:
			# Its summon shows how it comes to its place.
			card.pos = int(to.pos)
			return
		card.travel(place, 0.3, 1.0)
		card.shroud(Places.shows_set(player, goal, int(to.pos)))
		sounds.play("card")
		await _pause(0.3)
	else:
		sounds.play("card", 0.85, -4)
		card.travel(place, 0.34, 0.8).tween_callback(card.queue_free)
		if destroyed:
			effects.wisp(card.global_position, place.origin, SHARD_LIGHT)
		if PILE_LIGHTS.has(goal):
			effects.after(SWALLOW_DELAY, _swallow.bind(place.origin, PILE_LIGHTS[goal]))
		await _pause(DESTROYED_PAUSE if destroyed else 0.18)


func _swallow(at: Vector3, color: Color) -> void:
	effects.swallow(at, color)
	sounds.play("swallow", randf_range(0.94, 1.06), -9)


# A card given up for a summon: it rises as light, or slips under an Xyz Monster that is there already.
func _offer(card: Card3D, to: Dictionary) -> void:
	var under: Card3D = _cards.get(Places.key(int(to.p), Places.MONSTERS, int(to.s))) if int(to.l) & Places.OVERLAY else null
	if card.code:
		_offered.append(card.picture())
	sounds.play("draw", 1.3, -6)
	effects.sparks(card.global_position, OFFERING_LIGHT, 18, 3.0)
	if under and under != card:
		card.travel(under.transform.scaled_local(Vector3.ONE * 0.6), 0.3, 1.2).tween_callback(card.queue_free)
	else:
		effects.beam(card.global_position, 0.9, 3.4, OFFERING_LIGHT, 0.55)
		card.ascend(card.global_position + Vector3.UP * ASCENT, ASCENT_TIME)
	await _pause(0.16)


# A token that leaves the game.
func _absorb(card: Card3D) -> void:
	card.ascend(card.global_position + Vector3.UP * ASCENT, ASCENT_TIME)
	await _pause(0.2)


func _shatter(card: Card3D) -> void:
	effects.shatter(card.global_transform, card.picture(), SHARD_LIGHT)
	effects.sparks(card.global_position, SHARD_LIGHT, 40, 6.0)
	if _effect_color.a:
		_strike_down(card.global_position)
	else:
		effects.blast(card.global_position, 5.2, SHARD_LIGHT)
	arena.react(card.global_position, SHARD_LIGHT, BROKEN_WAVE)
	# What is left of it reaches the Graveyard unseen.
	card.visible = false
	sounds.play("break", randf_range(0.9, 1.1))


# The effect that takes place now destroys what lies at `at`.
func _strike_down(at: Vector3) -> void:
	effects.beam(at, 1.4, BOLT_HEIGHT, _effect_color, BOLT_TIME)
	effects.lightning(at, 2.6, _effect_color, 4)
	effects.hit(at + Strikes.HIT_HEIGHT, BOLT_BLOW, _effect_color, _effect_color.lightened(0.7))
	strikes.impacts.lamp(at, _effect_color, SUMMON_LAMP, BOLT_TIME)


func _on_summon(event: Dictionary) -> void:
	var card := _card_from(event.at)
	if not card:
		return
	var color: Color = ATTRIBUTE_COLORS.get(int(event.attribute), GOLD)
	var seal := _seal_of(int(event.type))
	var ace: bool = seal[0] != PLAIN_SEAL or event.attack >= Director.GRAND_ATTACK
	var at := Places.spot(int(event.at.p), int(event.at.l), int(event.at.s))
	card.show_code(int(event.code))
	if ace:
		await _enter_ace(event, card, at, color)
		await _hang(event, card, at, color)
	else:
		await _present(event, card, at, color)
	await _fall(event, card, at, color, ace)


# The scales of a Pendulum Summon open their gate; its monsters follow one by one.
func _on_pendulum(event: Dictionary) -> void:
	bursts.herald(Bursts.PENDULUM)
	if not Director.is_cinematic():
		return
	var pictures: Array[Texture2D] = []
	for code: float in event.cards:
		pictures.append(art.texture(int(code)))
	await hud.gate(Bursts.PENDULUM, event, hud.safe.get_center(), pictures)


# The monster shows itself above its zone, large and turned to the player.
func _present(event: Dictionary, card: Card3D, at: Vector3, color: Color) -> void:
	sounds.play("summon", 1.0 if event.how == "normal" else 1.12, -4)
	effects.circle(at, 3.4, color, PLAIN_SEAL, 1.0)
	effects.beam(at, 1.4, 5.0, color, 0.6)
	card.travel(_hold_up(event, card, at), PRESENT_TIME, 0.6)
	card.flash(0.4)
	await _pause(PRESENT_TIME + PRESENT_REST)


# The table darkens behind a card that shows itself above its zone at `at`; returns the card's place.
func _hold_up(event: Dictionary, card: Card3D, at: Vector3) -> Transform3D:
	holds_up_card = true
	var place := _held_up(event, card, at)
	_veil.fall(camera.depth_of(place.origin) + PRESENT_CLEARANCE)
	return place


func _let_go() -> void:
	holds_up_card = false
	_veil.lift()


func _held_up(event: Dictionary, card: Card3D, at: Vector3) -> Transform3D:
	var lie := Places.lie(int(event.at.p), int(event.at.l), card.pos)
	# Not all the way towards the camera: it stays above the table.
	var facing := lie.slerp(camera.basis.orthonormalized(), PRESENT_TURN)
	var toward := (camera.position - at).normalized()
	var above := at + toward * PRESENT_HEIGHT
	var middle := camera.position - camera.basis.z * camera.depth_of(above)
	return Transform3D(facing.scaled_local(Vector3.ONE * PRESENT_SCALE), above.lerp(middle, PRESENT_CENTRING))


# A great monster's card comes out of the light of its scene and hangs over its zone for a moment.
func _hang(event: Dictionary, card: Card3D, at: Vector3, color: Color) -> void:
	card.transform = _hold_up(event, card, at)
	card.visible = true
	card.flash(ACE_REST)
	effects.lightning(card.position, 3.4, color, 5)
	await _pause(ACE_REST)


# It falls onto its zone, and the table answers.
func _fall(event: Dictionary, card: Card3D, at: Vector3, color: Color, ace: bool) -> void:
	var seal := _seal_of(int(event.type))
	var light: Color = seal[1] if seal[1] else color
	var spot := place_of(int(event.at.p), int(event.at.l), int(event.at.s), card.pos)
	var fall := ACE_FALL_TIME if ace else FALL_TIME
	card.wake(bool(card.pos & Places.FACE_UP))
	effects.trail(card, color, fall)
	card.travel(spot, fall, 0.0, Tween.EASE_IN)
	await _pause(fall)
	_let_go()
	sounds.play("slam", 0.85 if ace else 1.1, 0 if ace else -3)
	effects.dome(at, 6.4 if ace else 3.8, light, bool(int(event.type) & Bursts.LINK))
	effects.slam(spot, 8.0 if ace else 5.0, light, 0.8 if ace else 0.6)
	effects.flash(at + Vector3.UP * 0.06, "smoke_09", 7.0 if ace else 4.2, Color(color, 0.4), 0.8, true)
	arena.react(at, light, 1.0 if ace else SUMMON_WAVE)
	strikes.impacts.lamp(at, light, SUMMON_LAMP * (2.0 if ace else 1.0), 0.7)
	strikes.impacts.shock(at, 9.0 if ace else 4.5, light)
	# First the blow alone, clear to see, then what the monster's kind and attribute do.
	effects.after(Strikes.ANSWER_DELAY, _answer_summon.bind(event, at, color, light, ace))
	effects.hit(at + Strikes.HIT_HEIGHT, ACE_BLOW if ace else BLOW, light, light.lightened(0.7))
	if ace:
		# After its own scene a phantom would only hide the summon's light.
		if not Director.shows_cut_ins():
			effects.spirit(at, card, SPIRIT_HEIGHT, color)
		# The camera drifts on around it.
		director.frame(at + STAGE_HEIGHT, Director.Weight.GRAND, 1.0, SUMMON_TURN)
		await director.strike(at, Director.Weight.GRAND, 1.0)
	else:
		camera.shake(0.06)
	await _pause(0.75 if ace else 0.25)


func _answer_summon(event: Dictionary, at: Vector3, color: Color, light: Color, ace: bool) -> void:
	effects.element(at, int(event.attribute), color, 60 if ace else 24)
	bursts.summon(int(event.type), int(event.level), at, light)
	if ace:
		effects.sparks(at, color, 90, 8.0)
		strikes.impacts.debris(at, light, ACE_DEBRIS, 8.0)
		strikes.arrive(at, Strikes.attribute_of(int(event.attribute)), light)


# The seal's corners and, for the kinds of the Extra Deck, its own colour.
func _seal_of(type: int) -> Array:
	for kind: int in SEALS:
		if type & kind:
			return SEALS[kind]
	return [PLAIN_SEAL, null]


# Whether an ace's scene shows it bursting out of its card.
func _breaks_out(code: int) -> bool:
	return Director.shows_cut_ins() and CardArt.can_break_out(code)


# The gate of its kind opens, then the monster's artwork sweeps over the display.
func _enter_ace(event: Dictionary, card: Card3D, at: Vector3, color: Color) -> void:
	var kind := SummonGate.kind_of(int(event.type))
	var seal := _seal_of(int(event.type))
	var offered := _offered
	_offered = []
	card.visible = false
	effects.circle(at, 5.2, seal[1] if seal[1] else color, seal[0], 1.6)
	effects.beam(at, 2.4, 10.0, color, 1.0)
	director.frame(at + STAGE_HEIGHT, Director.Weight.GRAND, 0.7, -SUMMON_TURN)
	if kind:
		bursts.herald(kind)
	if kind and Director.is_cinematic():
		await _pause(GATE_DELAY)
		await hud.gate(kind, event, camera.unproject_position(at), offered)
	sounds.play("ace")
	effects.lightning(at, 5.0, color, 7)
	if not Director.shows_cut_ins():
		await _pause(0.4)
		return
	var breaks_out := _breaks_out(int(event.code))
	var time := ACE_TIME + (BURST_TIME if breaks_out else 0.0)
	if breaks_out:
		effects.after(MonsterReveal.BURST_DELAY, sounds.play.bind("burst"))
	hud.reveal(event, color, time)
	await _pause(time - ACE_OVERLAP)


func _on_position(event: Dictionary) -> void:
	var card := _card_from(event.at)
	if not card:
		return
	card.show_code(int(event.code))
	card.pos = int(event.pos)
	card.travel(place_of(int(event.at.p), int(event.at.l), int(event.at.s), card.pos), 0.3, 0.7)
	card.shroud(Places.shows_set(int(event.at.p), int(event.at.l), card.pos))
	sounds.play("card", 1.15)
	await _pause(0.3)


func _on_chain(event: Dictionary) -> void:
	var color := GOLD
	if int(event.type) & (SPELL | TRAP):
		color = SPELL_COLOR if int(event.type) & SPELL else TRAP_COLOR
	var at := Places.spot(int(event.at.p), int(event.at.l), int(event.at.s))
	var card := _card_from(event.at)
	if card and int(event.at.l) != Places.HAND:
		card.flash(0.5)
		effects.circle(at, 3.6, color, PLAIN_SEAL * 2, 1.2)
		arena.react(at, color, EFFECT_WAVE)
		if int(event.type) & SPELL:
			bursts.spell(at, color)
		elif int(event.type) & TRAP:
			bursts.trap(at, color)
		else:
			bursts.monster(at, int(event.attribute), ATTRIBUTE_COLORS.get(int(event.attribute), GOLD))
	sounds.play("chain", 1.0 + 0.12 * (event.size - 1))
	hud.chain.add(int(event.code), int(event.size))
	_acts.resize(int(event.size) - 1)
	_acts.append({"color": color, "at": card.global_position if card else at})
	_mark_link(int(event.size), card.global_position if card else at)
	if hud.chain.count() > 1 and Director.shows_cut_ins():
		hud.end_activation()
		hud.fly("CHAIN", ChainMark.COLOR, WORD_REST)
		sounds.play("word", 1.1, -4)
		await hud.chain.play()
	else:
		hud.activation(event, _on_display(card, at), color)
		await _pause(ACTIVATION_TIME)


func _on_resolve(event: Dictionary) -> void:
	var number := int(event.get("size", 0))
	_effect_color = _acts[number - 1].color if number and number <= _acts.size() else SHARD_LIGHT
	hud.end_activation()
	if _chain_marks.size() > 1 and not _resolving and Director.shows_cut_ins():
		hud.fly("RESOLVE", GOLD, WORD_REST)
		sounds.play("word", 0.9, -4)
		await _pause(RESOLVE_PAUSE)
	_resolving = true
	if Director.shows_cut_ins():
		await hud.chain.resolve()
	if _chain_marks:
		_chain_marks.pop_back().burst(effects)


# Puts the number of a new link over its card.
func _mark_link(number: int, at: Vector3) -> void:
	if number == 1:
		_clear_marks_of_chain()
	var mark := ChainMark.new(number, hud.headline)
	add_child(mark)
	mark.show_at(at, camera)
	_chain_marks.append(mark)


func _clear_marks_of_chain() -> void:
	for mark in _chain_marks:
		mark.queue_free()
	_chain_marks.clear()
	_resolving = false


func _on_chain_end(_event: Dictionary) -> void:
	_effect_color = Color.TRANSPARENT
	_acts.clear()
	_clear_marks_of_chain()


# The place on the display that a card covers, or that a card would at `at`.
func _on_display(card: Card3D, at: Vector3) -> Rect2:
	var place := card.global_transform if card else Transform3D(Places.lie(0, Places.GRAVE, Places.FACE_UP), at)
	var covered := Rect2(camera.unproject_position(place.origin), Vector2.ZERO)
	for corner: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(-1, 1), Vector2(1, 1)]:
		var half := Places.CARD / 2 * corner
		covered = covered.expand(camera.unproject_position(place * Vector3(half.x, half.y, 0)))
	return covered


func _on_negated(event: Dictionary) -> void:
	if not Director.shows_cut_ins():
		hud.note("NEGATED", FAR_RIM)
		await _pause(0.5)
		return
	hud.fly("NEGATED", FAR_RIM, WORD_REST)
	await hud.chain.negate(int(event.size))


func _on_target(event: Dictionary) -> void:
	var places: Array[Rect2] = []
	for at: Dictionary in event.cards:
		var card := _card_from(at)
		if card:
			effects.ring(card.global_position, 2.8, FAR_RIM, 0.6)
			places.append(_on_display(card, card.global_position))
	if places:
		var from := camera.unproject_position(_acts.back().at) if _acts else Hud.NOWHERE
		hud.lock_on(from, places, FAR_RIM)
		sounds.play("aim", 1.25, -4)
	await _pause(TARGET_TIME)


func _on_turn(event: Dictionary) -> void:
	_offered.clear()
	sounds.play("turn")
	arena.show_turn(int(event.p))
	_turn_of = int(event.p)
	hud.turn_banner(_turn_of == 0)
	await _pause(0.9)


func _on_phase(event: Dictionary) -> void:
	_beaten = null
	_end_aim()
	hud.show_phase(int(event.phase))
	if not Hud.PHASE_NAMES.has(int(event.phase)):
		return
	if int(event.phase) == BATTLE_PHASE:
		sounds.play("attack", 0.7, -6)
	else:
		sounds.play("phase", 1.0, -8)
	hud.phase_banner(int(event.phase), _turn_of == 0, PHASE_TIME)
	if Director.shows_cut_ins():
		await _pause(PHASE_PAUSE)


func _on_damage(event: Dictionary) -> void:
	hud.life_change(int(event.p), -int(event.amount), _struck_on_display())
	if arena.wound(int(event.p), hud.life_lost(int(event.p), event.amount)):
		sounds.play("crack")
	sounds.play("life")
	camera.shake(clampf(event.amount / 8000.0, 0.04, 0.3))
	if int(event.p) == 0:
		fx.pain(clampf(event.amount / float(HEAVY_DAMAGE), 0.3, 1.0))
	if event.amount >= HEAVY_DAMAGE:
		fx.crack(hud.plate_centre(int(event.p)))
	if hud.life_lost(int(event.p), event.amount) >= 1.0:
		await _finish(int(event.p))
	await _pause(LIFE_PAUSE)


# The last Life Points are gone: the picture stands still in ink, then a red burst covers the table.
func _finish(loser: int) -> void:
	var at := _duelist_place(loser)
	fx.crack(camera.unproject_position(at))
	fx.rush(camera.unproject_position(at), FINISH_TIME)
	sounds.play("divine_hit", 0.8)
	# A white burst of this size would dazzle: only its heart is bright.
	effects.blast(at, FINISH_SIZE, FINISH_COLOR.darkened(0.25), FINISH_TIME, 0.0)
	effects.blast(at, DIRECT_SIZE, FINISH_COLOR, FINISH_TIME * 0.6, 0.6)
	effects.dome(at, FINISH_SIZE, FINISH_COLOR, false, FINISH_TIME)
	strikes.impacts.explode(at, FINISH_SIZE * 0.45, FINISH_COLOR, Color.WHITE, Impacts.SMOKE, FINISH_TIME)
	strikes.impacts.shock(at, FINISH_SIZE, FINISH_COLOR, FINISH_TIME * 0.7)
	strikes.impacts.lamp(at, FINISH_COLOR, FINISH_LAMP, FINISH_TIME, FINISH_SIZE)
	strikes.impacts.debris(at, FINISH_COLOR, FINISH_DEBRIS, FINISH_THROW)
	effects.sparks(at, FINISH_COLOR, 120, 12.0)
	arena.react(at, FINISH_COLOR, 1.0)
	await director.strike(at, Director.Weight.GRAND, 0.0, FINISH_COLOR)
	await _pause(FINISH_REST)


# Where a player is struck: at their end of the table.
static func _duelist_place(player: int) -> Vector3:
	return Vector3(0, 0.6, 6.2 if player == 0 else -6.2)


# Where on the display the last blow landed, once; NOWHERE when the damage comes from no blow.
func _struck_on_display() -> Vector2:
	var at := _struck_at
	_struck_at = Vector3.INF
	return camera.unproject_position(at) if at.is_finite() else Hud.NOWHERE


func _on_pay(event: Dictionary) -> void:
	hud.life_change(int(event.p), -int(event.amount))
	sounds.play("life", 1.2, -6)
	await _pause(LIFE_PAUSE)


func _on_recover(event: Dictionary) -> void:
	hud.life_change(int(event.p), int(event.amount))
	sounds.play("chain", 0.8)
	await _pause(LIFE_PAUSE)


func _on_coin(event: Dictionary) -> void:
	hud.note("  ".join(event.results.map(func(r: float) -> String: return "HEADS" if r else "TAILS")), GOLD)
	await _pause(0.8)


func _on_dice(event: Dictionary) -> void:
	hud.note("  ".join(event.results.map(func(r: float) -> String: return str(int(r)))), GOLD)
	await _pause(0.8)


func _on_attack(event: Dictionary) -> void:
	_beaten = null
	var card := _card_from(event.from)
	if not card:
		return
	effects.ring(card.global_position, 2.6, FAR_RIM, 0.4)
	sounds.play("aim", 1.0, -5)
	_end_aim()
	var player := int(event.from.p)
	var from := card.global_position
	var to := _duelist_place(1 - player)
	if event.to:
		to = Places.spot(int(event.to.p), int(event.to.l), int(event.to.s))
	_aim = AimLine.new(from, to, NEAR_RIM if player == 0 else FAR_RIM, camera.position - (from + to) / 2)
	_attacker = Places.key_of(event.from)
	add_child(_aim)
	effects.swords(from + Vector3.UP * 0.5, SWORDS_SIZE, Strikes.COLORS[_attribute_at(event.from)])
	sounds.play("clash", randf_range(0.94, 1.06), -6)
	if _would_end_duel(event):
		hud.announce_final_blow(player)
	if not event.to and Director.shows_cut_ins():
		hud.sweep("DIRECT ATTACK", player)
		await _pause(SWEEP_PAUSE)
	await _pause(AIM_PAUSE)


# Whether an attack takes the last Life Points, by what the monsters' numbers say.
func _would_end_duel(event: Dictionary) -> bool:
	var loss := _attack_of(event.from)
	if event.to:
		if not int(_fighter(event.to).get("pos", 0)) & Places.ATTACK:
			return false
		loss -= _attack_of(event.to)
	return hud.life_lost(1 - int(event.from.p), loss) >= 1.0


func _attribute_at(at: Dictionary) -> int:
	return Strikes.attribute_of(int(_fighter(at).get("attribute", 0)))


func _on_attack_stopped(_event: Dictionary) -> void:
	_end_aim()


func _end_aim() -> void:
	hud.call_off_final_blow()
	if _aim:
		_aim.fade()
	_aim = null


# The attacker draws back, flies at its target (or the duelist) and glides home while the damage shows; only then does a
# beaten monster burst (_on_move).
func _on_battle(event: Dictionary) -> void:
	var card := _card_from(event.from)
	if not card:
		return
	var attribute := _attribute_at(event.from)
	var home := card.transform
	var target: Card3D = _card_from(event.to) if event.to else null
	var goal := _duelist_place(1 - int(event.from.p))
	if event.to:
		goal = Places.spot(int(event.to.p), int(event.to.l), int(event.to.s)) + Vector3.UP * 0.35
	var weight := Director.weigh(_attack_of(event.from))
	var away := (goal - home.origin).normalized()
	var turn := ATTACK_TURN * signf(goal.x - home.origin.x)
	var windup := Transform3D(home.basis * Basis(Vector3.RIGHT, DRAW_TILT), home.origin - away * 0.9 + Vector3.UP * 1.1)
	await _draw_back(card, attribute, windup, goal, weight, turn)
	_end_aim()
	var strong := weight == Director.Weight.GRAND
	strikes.sound(attribute, "launch", strong)
	# The camera follows the blow to its target.
	director.frame(goal, weight, Strikes.FLIGHT, -turn * 0.5)
	strikes.launch(card, windup.origin, goal, attribute, strong)
	card.travel(Transform3D(home.basis, goal - away * 0.6 + Vector3.UP * 0.3), Strikes.FLIGHT, 0.0, Tween.EASE_IN, 1)
	await _pause(Strikes.FLIGHT)
	await _land_blow(goal, attribute, weight, target)
	if target and event.to.get("lost", false):
		_beaten = target
	card.travel(home, HOME_TIME, 0.7)


# A great monster's phantom rises behind it as it gathers its power.
func _draw_back(
		card: Card3D, attribute: int, windup: Transform3D, goal: Vector3, weight: Director.Weight, turn: float) -> void:
	var strong := weight == Director.Weight.GRAND
	var charge := STRONG_CHARGE if strong else CHARGE
	var from := card.position
	director.frame(from.lerp(goal, 0.3) + STAGE_HEIGHT, weight, charge, turn)
	card.travel(windup, charge * 0.8, 0.0, Tween.EASE_OUT)
	strikes.charge(windup.origin, attribute, strong, charge)
	if strong:
		var color: Color = Strikes.COLORS[attribute]
		effects.circle(from, 3.4, color, PLAIN_SEAL, 0.9)
		effects.spirit(from, card, SPIRIT_HEIGHT * 0.8, color, charge + ATTACK_SPIRIT)
		if Director.shows_cut_ins():
			fx.rush(camera.unproject_position(windup.origin), charge + RUSH_TIME)
	await _pause(charge)


# `target`: the monster that is struck, or none when it is the duelist.
func _land_blow(goal: Vector3, attribute: int, weight: Director.Weight, target: Card3D) -> void:
	var strong := weight == Director.Weight.GRAND
	var color: Color = Strikes.COLORS[attribute]
	_struck_at = goal
	strikes.sound(attribute, "hit", strong)
	strikes.land(goal, attribute, strong)
	if target:
		target.flash(0.35)
	else:
		fx.crack(camera.unproject_position(goal))
		effects.blast(goal, DIRECT_SIZE, color)
		effects.dome(goal, DIRECT_SIZE, color)
	arena.react(goal, color, 1.0 if strong else BROKEN_WAVE)
	await director.strike(goal, weight, (1.0 if strong else 0.6) if target else 0.0, color if strong else Color.TRANSPARENT)
	await _pause(BLOW_REST)


func _attack_of(at: Dictionary) -> int:
	return int(_fighter(at).get("atk", 0))


# What the engine last said of a monster; empty when it is not known.
func _fighter(at: Dictionary) -> Dictionary:
	if state.is_empty():
		return {}
	var info: Variant = state.sides[int(at.p)].monsters[int(at.s)]
	return info if info else {}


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
	if _aim and not _cards.has(_attacker):
		_end_aim()
	hud.sync(state)
	sounds.music.follow(maxf(hud.life_lost(0), hud.life_lost(1)))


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
		card.visible = true
		card.show_code(int(info.code))
		card.pos = int(info.pos)
		card.shroud(Places.shows_set(player, location, card.pos))
		card.wake(location == Places.MONSTERS and bool(card.pos & Places.FACE_UP))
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
