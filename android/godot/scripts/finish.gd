class_name Finish
## How a card is finished, as in Master Duel: basic, glossy, or royal with an artwork that lives (finish.gdshaderinc).
## A full-frame card, whose artwork breaks out of its frame, has the royal foil but does not move.
## It follows the card's rarity unless the player chose another, which user://finishes.cfg keeps. The roguelike's legacy
## cards have the rarity the player gave them (legacy_cards.py).

enum {BASIC, GLOSSY, ROYAL, FULL_FRAME}

const NAMES := ["BASIC", "GLOSSY", "ROYAL", "FULL FRAME"]
const FILE := "user://finishes.cfg"
const SECTION := "cards"
const LEGACY_SECTION := "legacy"
const OF_RARITY := {"SR": GLOSSY, "UR": ROYAL, CardFacts.FULL_FRAME: FULL_FRAME}
## Values of the setting "finishes".
const ALIVE := "alive"
const FOIL := "foil"
const OFF := "off"
const FLAT := preload("res://shaders/card_flat.gdshader")
## The window every cut-out of a monster was made from, as shares of the scan.
const CUT_WINDOW := Rect2(0.1218, 0.1899, 0.7565, 0.5139)
## Backgrounds continued behind the monsters (tools/godot/card_layers.py).
const BEHIND := "res://art/behind/%d.webp"

static var _chosen := {}
# The rarities of legacy cards.
static var _legacy := {}


static func read() -> void:
	var file := ConfigFile.new()
	file.load(FILE)
	_chosen = _read_section(file, SECTION)
	_legacy = _read_section(file, LEGACY_SECTION)


static func _read_section(file: ConfigFile, section: String) -> Dictionary:
	var values := {}
	if file.has_section(section):
		for code in file.get_section_keys(section):
			values[code.to_int()] = file.get_value(section, code)
	return values


static func _save() -> void:
	var file := ConfigFile.new()
	for code: int in _chosen:
		file.set_value(SECTION, str(code), _chosen[code])
	for code: int in _legacy:
		file.set_value(LEGACY_SECTION, str(code), _legacy[code])
	file.save(FILE)


## Takes the rarities of the legacy cards, {code: rarity}; returns the cards that look different now.
static func take_legacy(rarities: Dictionary) -> Array[int]:
	var changed: Array[int] = []
	for key: Variant in rarities:
		var code := int(key)
		if _legacy.get(code) != rarities[key]:
			_legacy[code] = rarities[key]
			_chosen.erase(code)
			changed.append(code)
	if changed:
		_save()
	return changed


static func of(code: int) -> int:
	var full_frame := CardArt.has_overframe(code)
	if _chosen.has(code) and (full_frame or _chosen[code] != FULL_FRAME):
		return _chosen[code]
	if _legacy.has(code) and (full_frame or _legacy[code] != CardFacts.FULL_FRAME):
		return OF_RARITY.get(_legacy[code], BASIC)
	# A card that is printed full-frame stays the way it is printed.
	if full_frame:
		return FULL_FRAME
	if CardPictures.has(code):
		return ROYAL
	return OF_RARITY.get(CardFacts.rarity(code), BASIC)


## Whether a card's artwork moves.
static func is_alive(code: int) -> bool:
	return code != 0 and of(code) == ROYAL and Settings.value("finishes") == ALIVE


## Whether light rises around a card on the field.
static func has_aura(code: int) -> bool:
	return code != 0 and of(code) >= ROYAL and Settings.value("finishes") == ALIVE


## The rarity shown for a card; being full-frame is one of its own.
static func rarity(code: int) -> String:
	return CardFacts.FULL_FRAME if of(code) == FULL_FRAME else _legacy.get(code, CardFacts.rarity(code))


## Whether a legacy card can change to a rarity: not the one it has, and only a card with a full-frame print to that.
static func can_become(code: int, wanted: String) -> bool:
	return wanted != rarity(code) and (wanted != CardFacts.FULL_FRAME or CardArt.has_overframe(code))


## Changes a card to the next finish it can have.
static func choose_next(code: int) -> void:
	var count := NAMES.size() if CardArt.has_overframe(code) else FULL_FRAME
	_chosen[code] = (of(code) + 1) % count
	_save()


## A finish for a card drawn flat, or null for a basic one.
static func flat(code: int) -> ShaderMaterial:
	if code == 0 or of(code) == BASIC or Settings.value("finishes") == OFF:
		return null
	var look := ShaderMaterial.new()
	look.shader = FLAT
	dress(look, code)
	return look


## Gives a material whose shader includes finish.gdshaderinc the finish of a card.
static func dress(look: ShaderMaterial, code: int) -> void:
	var mode: String = Settings.value("finishes")
	var finish := of(code) if code and mode != OFF else BASIC
	look.set_shader_parameter("foil", float(mini(finish, ROYAL)))
	look.set_shader_parameter("living", float(is_alive(code)))
	if finish < ROYAL:
		return
	var own := CardPictures.of(code)
	var window := CardPictures.WIDE_WINDOW if CardFacts.is_wide(code) else CardPictures.WINDOW
	if own:
		window = CardPictures.window(own)
	elif finish == FULL_FRAME:
		window = Hud.OVERFRAME_WINDOW
	var framed: bool = own.style == CardPictures.IN_FRAME if own else finish == ROYAL
	look.set_shader_parameter("art_window", _shares(window))
	look.set_shader_parameter("framed", framed)
	look.set_shader_parameter("phase", fmod(code * 0.37, 60.0))
	_outline(look, code, own)


static func _outline(look: ShaderMaterial, code: int, own: Dictionary) -> void:
	var outline: Texture2D = null
	var window := CUT_WINDOW
	if CardArt.has_figure(code):
		outline = CardArt.figure(code)
		if own:
			window = CardPictures.window(own)
	var behind: Texture2D = CardPictures.behind(code)
	if not own and outline and ResourceLoader.exists(BEHIND % code):
		behind = load(BEHIND % code)
	look.set_shader_parameter("behind", behind)
	look.set_shader_parameter("layered", behind != null)
	look.set_shader_parameter("outlined", outline != null)
	look.set_shader_parameter("outline", outline)
	look.set_shader_parameter("outline_window", _shares(window))


static func _shares(window: Rect2) -> Vector4:
	return Vector4(window.position.x, window.position.y, window.size.x, window.size.y)
