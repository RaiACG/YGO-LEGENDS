class_name CardFacts
## What is known of every card without the rules engine: Master Duel's rarity and whether the artwork is a Pendulum
## Monster's wide one. The list comes from tools/godot/card_facts.py.

const LIST := preload("res://art/card-facts.json")
## The rarity of a card that shows its full-frame scan (Finish.rarity()).
const FULL_FRAME := "FF"
const COLORS := {
	"N": Color(0.72, 0.76, 0.84), "R": Color(0.38, 0.72, 1.0), "SR": Color(1.0, 0.74, 0.28), "UR": Color(0.86, 0.5, 1.0),
	FULL_FRAME: Color(1.0, 0.42, 0.5),
}

static var _rarities := {}
static var _wide := {}


static func _read() -> void:
	for rarity: String in LIST.data.rarity:
		for code: float in LIST.data.rarity[rarity]:
			_rarities[int(code)] = rarity
	for code: float in LIST.data.wide:
		_wide[int(code)] = true


## "N", "R", "SR" or "UR"; "" for a card that is not in Master Duel.
static func rarity(code: int) -> String:
	if not _rarities:
		_read()
	return _rarities.get(code, "")


static func is_wide(code: int) -> bool:
	if not _rarities:
		_read()
	return _wide.has(code)
