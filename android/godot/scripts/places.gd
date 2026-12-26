class_name Places
## Where everything lies on the field, in world units (a card is CARD wide and high). Player 0 is the person playing, on
## the near side (+z); the CPU's half is the same turned by 180 degrees.

const DECK := 1
const HAND := 2
const MONSTERS := 4
const SPELLS := 8
const GRAVE := 16
## The Spell & Trap Zones that are Pendulum Zones too.
const SCALES := [0, 4]
const BANISHED := 32
const EXTRA := 64
const OVERLAY := 128
const PILES := DECK | GRAVE | BANISHED | EXTRA

const FACE_UP := 5
const ATTACK := 3
const DEFENSE := 12

const CARD := Vector2(1.0, 1.46)
const COLUMN := 1.72
const MONSTER_ROW := 2.0
const SPELL_ROW := 3.67
const EXTRA_MONSTER_COLUMN := 1.0
const FIELD_ZONE := 5
const PILE_COLUMN := 3.05
const BANISHED_ROW := 0.36
const HALF_WIDTH := 6.05 # the field with its outer zones
const HALF_DEPTH := 4.6
const MAT := Vector2(HALF_WIDTH + 0.4, HALF_DEPTH + 0.12) # half the table, with its golden edge
const LIFT := 0.02


static func key(player: int, location: int, sequence: int) -> String:
	return "%d:%d:%d" % [player, location, sequence]


static func key_of(at: Dictionary) -> String:
	return key(int(at.p), int(at.l), int(at.s))


static func on_field(location: int) -> bool:
	return location == MONSTERS or location == SPELLS


## The middle of a zone or pile.
static func spot(player: int, location: int, sequence: int) -> Vector3:
	var x := 0.0
	var z := MONSTER_ROW
	match location:
		MONSTERS:
			if sequence > 4:
				x = EXTRA_MONSTER_COLUMN * (-1 if sequence == 5 else 1)
				z = 0.0
			else:
				x = sequence - 2
		SPELLS:
			if sequence == FIELD_ZONE:
				x = -PILE_COLUMN
			else:
				# Pendulum Zones are the outer Spell & Trap Zones under the newest rules.
				x = {6: -2, 7: 2}.get(sequence, sequence - 2)
				z = SPELL_ROW
		GRAVE:
			x = PILE_COLUMN
		BANISHED:
			x = PILE_COLUMN
			z = BANISHED_ROW
		DECK:
			x = PILE_COLUMN
			z = SPELL_ROW
		EXTRA:
			x = -PILE_COLUMN
			z = SPELL_ROW
	var side := 1.0 if player == 0 else -1.0
	return Vector3(x * COLUMN * side, LIFT, z * side)


## Whether a card is a set Spell or Trap of the player's own, which lies with its face up for them (Card3D.shroud).
static func shows_set(player: int, location: int, position: int) -> bool:
	return player == 0 and location == SPELLS and not position & FACE_UP


## How a card lies: flat, turned to its owner, sideways in Defense Position, face-down cards on their front.
static func lie(player: int, location: int, position: int) -> Basis:
	var turn := 0.0 if player == 0 else PI
	if location == MONSTERS and position & DEFENSE:
		turn += PI / 2
	var basis := Basis(Vector3.UP, turn) * Basis(Vector3.RIGHT, -PI / 2)
	var face_up := bool(position & FACE_UP) or shows_set(player, location, position)
	if location == DECK or location == EXTRA:
		face_up = false
	return basis if face_up else basis * Basis(Vector3.UP, PI)
