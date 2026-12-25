"""Relic effects made of blocks, without code (mods, docs/modding/DESIGN.md; user, 2026-12-07).

A relic's "blocks" is a list of effects: {"when": block, "if": [blocks], "do": [blocks]}. Each block is {"k": key,
...parameters}. This module writes the game's own Lua for them (the mod sends no code) and the relic's English text.
The Mod Maker draws the same blocks in Blockly from CATALOGUE (tools/export_mod_maker_data.py).

The relic's owner is player 0, as in every relic script (passives.py). Challenge Levels of mods use the same blocks for
the player (owner 0) or for the opponent as if it owned a relic (owner 1): lua(effects, owner). Blocks whose "when" is
a campaign moment (CAMPAIGN_WHENS: after a duel) have no Lua; mod_hooks.py applies them to the run. An effect with no
"when" block is always active ("always": during every duel, and its shop blocks for the whole run; user, 2026-12-07).

Summon procedures (DwayneHardt on Discord, Dec 10: "a relic much like the blue eyes radiance relic with the blocks";
"I will make it possible with blocks i promise"): the "when" blocks summon_procedure(_ignoring) give each copy of a card
a way to be Special Summoned, the game's own method for Blue-Eyes Radiance (approved_relic_effects.summon_proc). Their
costs are "if" blocks (cost_*), paid as the summon starts; "it" blocks (it_*) act on the summoned monster, and on the
monster of a "When ... is Summoned" moment.
"""

import game_path
from game_types import Rng, Run

# Monster Type name (as the card data and the Mod Maker spell it) -> the EDOPro Lua constant.
RACE_CONST = {
    "Warrior": "RACE_WARRIOR",
    "Spellcaster": "RACE_SPELLCASTER",
    "Fairy": "RACE_FAIRY",
    "Fiend": "RACE_FIEND",
    "Zombie": "RACE_ZOMBIE",
    "Machine": "RACE_MACHINE",
    "Aqua": "RACE_AQUA",
    "Pyro": "RACE_PYRO",
    "Rock": "RACE_ROCK",
    "Winged Beast": "RACE_WINGEDBEAST",
    "Plant": "RACE_PLANT",
    "Insect": "RACE_INSECT",
    "Thunder": "RACE_THUNDER",
    "Dragon": "RACE_DRAGON",
    "Beast": "RACE_BEAST",
    "Beast-Warrior": "RACE_BEASTWARRIOR",
    "Dinosaur": "RACE_DINOSAUR",
    "Fish": "RACE_FISH",
    "Sea Serpent": "RACE_SEASERPENT",
    "Reptile": "RACE_REPTILE",
    "Psychic": "RACE_PSYCHIC",
    "Divine-Beast": "RACE_DIVINE",
}
# Attribute names; the Lua constant is ATTRIBUTE_<name> (see _monster_filter).
ATTRIBUTES = ["DARK", "LIGHT", "EARTH", "WATER", "FIRE", "WIND", "DIVINE"]
# "whose" parameter -> the word used in the relic's English text.
WHOSE_TEXT = {"you": "your", "opponent": "your opponent's", "each": "each"}


# Archetypes (player question, Dec 10: "a block that affects a whole Weight/Archetype (i.e. all Harpie monsters gain XX)"):
# a monster parameter may be "set:<name>" with a name from data/archetypes.json; the Lua checks the card's set code
# (c:IsSetCard), as the real archetype rules do, and the text quotes the name: '"Harpie" monsters you control gain 300 ATK'.
# Every other EDOPro archetype counts too (data/archetype-names.json, tools/archetype_names.py), and so do the mods' own:
# mod-merge.js withModArchetypes adds them, and the EDOPro ones mod cards are in, to data/archetypes.json (user, Dec 11:
# archetypes by name, "it should also work with new archetypes").
_edopro_archetypes = None


def archetypes():
    """{archetype name: set code} from data/archetypes.json (empty if the file cannot be read)."""
    import json

    global _edopro_archetypes
    if _edopro_archetypes is None:
        try:
            rows = json.loads(
                (game_path.DATA / "archetype-names.json").read_text(encoding="utf8")
            )["archetypes"]
            _edopro_archetypes = {name: int(code) for code, name, _ in reversed(rows)}
        except (OSError, ValueError, KeyError):
            _edopro_archetypes = {}
    try:
        rows = json.loads(
            (game_path.DATA / "archetypes.json").read_text(encoding="utf8")
        )["archetypes"]
    except (OSError, ValueError, KeyError):
        rows = []
    return {
        **_edopro_archetypes,
        **{
            archetype["name"]: int(archetype["setcode"])
            for archetype in rows
            if archetype.get("name") and archetype.get("setcode") is not None
        },
    }


# The Mod Maker's archetype menu: the game's own list (data/archetypes.json); it adds the mod's own and those its cards
# are in, and a relic may name any other EDOPro archetype.
def _game_archetypes():
    import json

    try:
        return [
            archetype["name"]
            for archetype in json.loads(
                (game_path.DATA / "archetypes.json").read_text(encoding="utf8")
            )["archetypes"]
            if archetype.get("name")
        ]
    except (OSError, ValueError, KeyError):
        return []


# Card names (a "card" parameter): the card pool's names (campaign.BY_NAME, mods' cards included once the run content is
# loaded), else the card database. The Lua checks the card's code (c:IsCode also matches its alternate artworks).
_names = None


def is_card_name(name: str) -> bool:
    """Whether card_codes() knows `name`, without listing every card."""
    import campaign

    if campaign.BY_NAME:
        card = campaign.BY_NAME.get(name)
        return isinstance(card, dict) and bool(card.get("id"))
    return bool(card_codes().get(name))


def card_codes():
    """Card name -> card id for the "card" parameters (see above)."""
    global _names
    try:
        import campaign

        if campaign.BY_NAME:
            return {
                name: int(card["id"])
                for name, card in campaign.BY_NAME.items()
                if isinstance(card, dict) and card.get("id")
            }
    except Exception:
        pass
    if _names is None:
        import json

        _names = {}
        for name in ("era-cards", "custom-cards"):
            try:
                for card in json.loads(
                    (game_path.DATA / f"{name}.json").read_text(encoding="utf8")
                ):
                    _names.setdefault(card["name"], int(card["id"]))
            except (OSError, ValueError, KeyError, TypeError):
                pass
    return _names


def card_code(name):
    """The id of the card named `name`; ValueError when no card has that name."""
    code = card_codes().get(str(name or ""))
    if not code:
        raise ValueError(f'no card is named "{name}"')
    return code


# "from" parameter values: (words in the relic text, EDOPro LOCATION_* flags the Lua searches).
FROM = {
    "hand": ("your hand", "LOCATION_HAND"),
    "deck": ("your Deck", "LOCATION_DECK"),
    "hand_deck": ("your hand or Deck", "LOCATION_HAND|LOCATION_DECK"),
    "gy": ("your GY", "LOCATION_GRAVE"),
    "hand_gy": ("your hand or GY", "LOCATION_HAND|LOCATION_GRAVE"),
}
# "from_field" values of the cost_send blocks (hand and/or Monster Zones), shaped like FROM.
FROM_FIELD = {
    "hand": ("your hand", "LOCATION_HAND"),
    "field": ("your field", "LOCATION_MZONE"),
    "hand_field": ("your hand and/or field", "LOCATION_HAND|LOCATION_MZONE"),
}


def _monster_name(m):
    # The monster parameter as shown in text: None for 'any', a quoted name for 'set:<name>', else the Type/Attribute.
    if not m or m == "any":
        return None
    if str(m).startswith("kind:"):
        return MONSTER_KINDS.get(m, (m[5:],))[0]
    return f'"{m[4:]}"' if str(m).startswith("set:") else m


# A number parameter that must lie between lo and hi (checked by _number).
N = lambda lo, hi: ("number", lo, hi)
# Parameter kinds: number (min, max), whose, side (you/opponent), monster (a Type, an Attribute or any).
CATALOGUE = {
    "when": {
        "duel_start": dict(text="At the start of the duel", params={}),
        "turn_start": dict(
            text="At the start of {whose} turn", params={"whose": "whose"}
        ),
        "standby": dict(text="During {whose} Standby Phase", params={"whose": "whose"}),
        "battle_phase": dict(
            text="At the start of {whose} Battle Phase", params={"whose": "whose"}
        ),
        "end_phase": dict(text="At the end of {whose} turn", params={"whose": "whose"}),
        # User, Dec 12: with "if you choose to", the moment for "You can Special Summon ..." as an action.
        "main_phase": dict(
            text="At the start of {whose} Main Phase 1", params={"whose": "whose"}
        ),
        "summon": dict(
            text="When {side} {monster} monster is Summoned",
            params={"side": "side", "monster": "monster"},
        ),
        "tribute_summon": dict(
            text="When {side} monster is Tribute Summoned", params={"side": "side"}
        ),
        # Normal Summons only (Tribute Summons too), not Special or Flip Summons (Dragunfire on Discord, Dec 9).
        "normal_summon": dict(
            text="When {side} {monster} monster is Normal Summoned",
            params={"side": "side", "monster": "monster"},
        ),
        "flipped": dict(
            text="When {side} monster is flipped face-up", params={"side": "side"}
        ),
        # More basic moments (user, Dec 12: "add more blocks that you think make sense, are basic enough").
        "direct_attack": dict(
            text="When {side} monster declares a direct attack", params={"side": "side"}
        ),
        "attack_targeted": dict(
            text="When {side} monster is targeted for an attack",
            params={"side": "side"},
        ),
        "added_to_hand": dict(
            text="When a card is added to {side} hand, except by drawing it",
            params={"side": "side"},
        ),
        "discarded": dict(
            text="When a card is discarded from {side} hand", params={"side": "side"}
        ),
        "tributed": dict(
            text="When {side} monster is Tributed", params={"side": "side"}
        ),
        "leaves_field": dict(
            text="When {side} monster leaves the field", params={"side": "side"}
        ),
        "attack_declared": dict(
            text="When {side} monster declares an attack", params={"side": "side"}
        ),
        "battle_damage": dict(
            text="When {side} monster inflicts battle damage", params={"side": "side"}
        ),
        "battle_destroyed": dict(
            text="When {side} monster is destroyed by battle", params={"side": "side"}
        ),
        "destroyed": dict(
            text="When {side} card is destroyed", params={"side": "side"}
        ),
        "sent_to_gy": dict(
            text="When a card is sent to {side} Graveyard", params={"side": "side"}
        ),
        "drawn": dict(text="When {side} draws", params={"side": "side"}),
        "damage_taken": dict(text="When you take damage", params={}),
        "opponent_damaged": dict(text="When your opponent takes damage", params={}),
        "lp_gained": dict(text="When you gain LP", params={}),
        "spell_activated": dict(
            text="When {side} Spell Card resolves", params={"side": "side"}
        ),
        "trap_activated": dict(
            text="When {side} Trap Card resolves", params={"side": "side"}
        ),
        # More moments (user 2026-12-07: "more blocks that would make sense for a relic").
        "special_summon": dict(
            text="When {side} {monster} monster is Special Summoned",
            params={"side": "side", "monster": "monster"},
        ),
        "fusion_summon": dict(
            text="When {side} monster is Fusion Summoned", params={"side": "side"}
        ),
        "ritual_summon": dict(
            text="When {side} monster is Ritual Summoned", params={"side": "side"}
        ),
        "card_set": dict(
            text="When a card is Set on {side} field", params={"side": "side"}
        ),
        "banished": dict(text="When {side} card is banished", params={"side": "side"}),
        "monster_effect": dict(
            text="When {side} monster effect resolves", params={"side": "side"}
        ),
        "always": dict(text="While you own this relic", params={}),
        # Summon procedures (Blue-Eyes Radiance): the card gets a way to be Special Summoned. Costs are cost_* "if" blocks.
        "summon_procedure": dict(
            text="You can Special Summon 1 {card} from {from}",
            params={"card": "card", "from": "from"},
        ),
        "summon_procedure_ignoring": dict(
            text="You can Special Summon 1 {card} from {from}, ignoring its Summoning conditions",
            params={"card": "card", "from": "from"},
        ),
        # Campaign moments (no Lua): mod_hooks.py applies their "do" to the run.
        "duel_won": dict(text="After you win a duel", params={}),
        "boss_won": dict(text="After you beat a boss", params={}),
        "duel_lost": dict(text="After you lose a duel", params={}),
        "acquired": dict(text="When you get this relic", params={}),
        "shop_opened": dict(text="When a shop opens", params={}),
        "shop_rerolled": dict(text="When you reroll a shop", params={}),
        "item_bought": dict(text="When you buy something in a shop", params={}),
        "relic_bought": dict(text="When you buy a relic", params={}),
        "pack_bought": dict(text="When you buy a booster pack", params={}),
        "single_bought": dict(text="When you buy a single card", params={}),
    },
    "if": {
        "lp_at_most": dict(text="your LP are {n} or less", params={"n": N(0, 100000)}),
        "lp_at_least": dict(text="your LP are {n} or more", params={"n": N(0, 100000)}),
        "opponent_lp_at_most": dict(
            text="your opponent's LP are {n} or less", params={"n": N(0, 100000)}
        ),
        "opponent_lp_at_least": dict(
            text="your opponent's LP are {n} or more", params={"n": N(0, 100000)}
        ),
        "lp_lower": dict(text="your LP are lower than your opponent's", params={}),
        "monsters_at_least": dict(
            text="you control {n} or more monsters", params={"n": N(0, 5)}
        ),
        "monsters_at_most": dict(
            text="you control {n} or fewer monsters", params={"n": N(0, 5)}
        ),
        "opponent_monsters_at_least": dict(
            text="your opponent controls {n} or more monsters", params={"n": N(0, 5)}
        ),
        "opponent_monsters_at_most": dict(
            text="your opponent controls {n} or fewer monsters", params={"n": N(0, 5)}
        ),
        "opponent_more_monsters": dict(
            text="your opponent controls more monsters than you", params={}
        ),
        "control_monster": dict(
            text="you control a face-up {monster} monster",
            params={"monster": "monster"},
        ),
        "no_spell_trap": dict(text="you control no Spells or Traps", params={}),
        "hand_at_most": dict(
            text="you have {n} or fewer cards in your hand", params={"n": N(0, 60)}
        ),
        "hand_at_least": dict(
            text="you have {n} or more cards in your hand", params={"n": N(0, 60)}
        ),
        "gy_at_least": dict(
            text="you have {n} or more cards in your Graveyard", params={"n": N(0, 60)}
        ),
        "deck_at_most": dict(
            text="you have {n} or fewer cards in your Deck", params={"n": N(0, 60)}
        ),
        "turn_at_least": dict(text="it is turn {n} or later", params={"n": N(1, 99)}),
        "your_turn": dict(text="it is your turn", params={}),
        "opponent_turn": dict(text="it is your opponent's turn", params={}),
        "lp_higher": dict(text="your LP are higher than your opponent's", params={}),
        "opponent_hand_at_most": dict(
            text="your opponent has {n} or fewer cards in their hand",
            params={"n": N(0, 60)},
        ),
        "opponent_hand_at_least": dict(
            text="your opponent has {n} or more cards in their hand",
            params={"n": N(0, 60)},
        ),
        "spell_trap_at_least": dict(
            text="you control {n} or more Spells and Traps", params={"n": N(0, 6)}
        ),
        "opponent_spell_trap_at_least": dict(
            text="your opponent controls {n} or more Spells and Traps",
            params={"n": N(0, 6)},
        ),
        "opponent_gy_at_least": dict(
            text="your opponent has {n} or more cards in their Graveyard",
            params={"n": N(0, 60)},
        ),
        "banished_at_least": dict(
            text="you have {n} or more banished cards", params={"n": N(0, 60)}
        ),
        "control_atk_at_least": dict(
            text="you control a face-up monster with {n} or more ATK",
            params={"n": N(0, 100000)},
        ),
        "opponent_control_atk_at_least": dict(
            text="your opponent controls a face-up monster with {n} or more ATK",
            params={"n": N(0, 100000)},
        ),
        "turn_at_most": dict(text="it is turn {n} or earlier", params={"n": N(1, 99)}),
        "chance": dict(text="{n}% of the time", params={"n": N(1, 100)}),
        "control_card": dict(
            text="you control a face-up {card}", params={"card": "card"}
        ),
        "card_in_gy": dict(text="{card} is in your Graveyard", params={"card": "card"}),
        "card_in_hand": dict(
            text="you have {card} in your hand", params={"card": "card"}
        ),
        "control_monsters_of": dict(
            text="you control {n} or more face-up {monster} monsters",
            params={"n": N(1, 5), "monster": "monster"},
        ),
        "gy_monsters_at_least": dict(
            text="you have {n} or more {monster} monsters in your Graveyard",
            params={"n": N(1, 40), "monster": "monster"},
        ),
        "control_level_at_least": dict(
            text="you control a face-up Level {n} or higher monster",
            params={"n": N(1, 12)},
        ),
        "field_spell": dict(text="a Field Spell is face-up on the field", params={}),
        "battle_phase_now": dict(text="it is the Battle Phase", params={}),
        "once_per_turn": dict(text="once per turn", params={}),
        "once_per_duel": dict(text="once per duel", params={}),
        # Optional (user, Dec 12): the relic asks its owner first ("...: you can draw 1 card"). Not with "While you own".
        "you_choose": dict(text="you choose to", params={}),
        # Costs of a summon procedure, paid as the summon starts (in this order).
        "cost_send": dict(
            text="send {n} {card} from {from_field} to the GY",
            params={"n": N(1, 5), "card": "card", "from_field": "from_field"},
        ),
        "cost_send_monster": dict(
            text="send {n} {monster} monster{s} from {from_field} to the GY",
            params={"n": N(1, 5), "monster": "monster", "from_field": "from_field"},
        ),
        "cost_tribute": dict(
            text="Tribute {n} {monster} monster{s}",
            params={"n": N(1, 5), "monster": "monster"},
        ),
        "cost_discard": dict(text="discard {n} card{s}", params={"n": N(1, 5)}),
        "cost_banish_gy": dict(
            text="banish {n} {monster} monster{s} from your GY",
            params={"n": N(1, 5), "monster": "monster"},
        ),
        "cost_lp": dict(text="pay {n} LP", params={"n": N(1, 100000)}),
    },
    "do": {
        "gain_lp": dict(text="gain {n} LP", params={"n": N(1, 100000)}),
        "lose_lp": dict(text="lose {n} LP", params={"n": N(1, 100000)}),
        "set_lp": dict(text="your LP become {n}", params={"n": N(1, 100000)}),
        "damage": dict(
            text="inflict {n} damage to your opponent", params={"n": N(1, 100000)}
        ),
        "opponent_gain_lp": dict(
            text="your opponent gains {n} LP", params={"n": N(1, 100000)}
        ),
        "draw": dict(text="draw {n} card{s}", params={"n": N(1, 5)}),
        "opponent_draw": dict(
            text="your opponent draws {n} card{s}", params={"n": N(1, 5)}
        ),
        "discard_random": dict(text="discard 1 random card", params={}),
        "opponent_discard_random": dict(
            text="your opponent discards 1 random card", params={}
        ),
        "search_deck": dict(
            text="add 1 random {monster} monster from your Deck to your hand",
            params={"monster": "monster"},
        ),
        "search_spell": dict(
            text="add 1 random Spell from your Deck to your hand", params={}
        ),
        "search_trap": dict(
            text="add 1 random Trap from your Deck to your hand", params={}
        ),
        # The player picks the card (Dragunfire, Dec 9: "I only see options to get a random one, how can I specify?").
        "search_deck_choose": dict(
            text="add 1 Level {n} or lower {monster} monster from your Deck to your hand",
            params={"n": N(1, 12), "monster": "monster"},
        ),
        "recover_gy": dict(
            text="add 1 random {monster} monster from your Graveyard to your hand",
            params={"monster": "monster"},
        ),
        "revive": dict(
            text="Special Summon 1 random {monster} monster from your Graveyard",
            params={"monster": "monster"},
        ),
        "boost_atk": dict(
            text="{monster} monsters you control gain {n} ATK",
            params={"monster": "monster", "n": N(1, 10000)},
        ),
        "boost_def": dict(
            text="{monster} monsters you control gain {n} DEF",
            params={"monster": "monster", "n": N(1, 10000)},
        ),
        "lower_atk": dict(
            text="{monster} monsters you control lose {n} ATK",
            params={"monster": "monster", "n": N(1, 10000)},
        ),
        "weaken_atk": dict(
            text="monsters your opponent controls lose {n} ATK",
            params={"n": N(1, 10000)},
        ),
        "weaken_def": dict(
            text="monsters your opponent controls lose {n} DEF",
            params={"n": N(1, 10000)},
        ),
        "opponent_boost_atk": dict(
            text="monsters your opponent controls gain {n} ATK",
            params={"n": N(1, 10000)},
        ),
        "opponent_boost_def": dict(
            text="monsters your opponent controls gain {n} DEF",
            params={"n": N(1, 10000)},
        ),
        "destroy_random": dict(
            text="destroy 1 random monster your opponent controls", params={}
        ),
        "destroy_random_spell_trap": dict(
            text="destroy 1 random Spell or Trap your opponent controls", params={}
        ),
        "destroy_own_random": dict(
            text="destroy 1 random monster you control", params={}
        ),
        "banish_random": dict(
            text="banish 1 random monster your opponent controls", params={}
        ),
        "bounce_random": dict(
            text="return 1 random monster your opponent controls to the hand", params={}
        ),
        "opponent_defense": dict(
            text="change all monsters your opponent controls to Defense Position",
            params={},
        ),
        "mill_opponent": dict(
            text="send the top {n} card{s} of your opponent's Deck to the GY",
            params={"n": N(1, 10)},
        ),
        "mill_self": dict(
            text="send the top {n} card{s} of your Deck to the GY",
            params={"n": N(1, 10)},
        ),
        "banish_opponent_gy": dict(
            text="banish 1 random card from your opponent's Graveyard", params={}
        ),
        "recover_spell": dict(
            text="add 1 random Spell from your Graveyard to your hand", params={}
        ),
        "gy_to_deck": dict(
            text="shuffle {n} random card{s} from your Graveyard into your Deck",
            params={"n": N(1, 10)},
        ),
        "set_spell_trap": dict(
            text="Set 1 random Spell or Trap from your Deck", params={}
        ),
        "summon_from_deck": dict(
            text="Special Summon 1 random Level 4 or lower {monster} monster from your Deck",
            params={"monster": "monster"},
        ),
        "opponent_attack_position": dict(
            text="change all monsters your opponent controls to face-up Attack Position",
            params={},
        ),
        "destroy_opponent_spell_traps": dict(
            text="destroy all Spells and Traps your opponent controls", params={}
        ),
        "damage_both": dict(
            text="inflict {n} damage to each player", params={"n": N(1, 100000)}
        ),
        # The player chooses (not targeting), where the older blocks pick at random.
        "destroy_choose": dict(
            text="destroy 1 monster your opponent controls", params={}
        ),
        "destroy_spell_trap_choose": dict(
            text="destroy 1 Spell or Trap your opponent controls", params={}
        ),
        "bounce_choose": dict(
            text="return 1 monster your opponent controls to the hand", params={}
        ),
        "banish_choose": dict(
            text="banish 1 monster your opponent controls", params={}
        ),
        "destroy_highest_atk": dict(
            text="destroy 1 face-up monster your opponent controls with the highest ATK",
            params={},
        ),
        "destroy_all_monsters": dict(
            text="destroy all monsters on the field", params={}
        ),
        "search_choose": dict(
            text="add 1 {monster} monster from your Deck to your hand",
            params={"monster": "monster"},
        ),
        "search_spell_choose": dict(
            text="add 1 Spell from your Deck to your hand", params={}
        ),
        "search_trap_choose": dict(
            text="add 1 Trap from your Deck to your hand", params={}
        ),
        "recover_gy_choose": dict(
            text="add 1 {monster} monster from your Graveyard to your hand",
            params={"monster": "monster"},
        ),
        "revive_choose": dict(
            text="Special Summon 1 {monster} monster from your Graveyard",
            params={"monster": "monster"},
        ),
        "draw_until": dict(
            text="draw until you have {n} cards in your hand", params={"n": N(1, 10)}
        ),
        "gain_lp_per_monster": dict(
            text="gain {n} LP for each monster you control", params={"n": N(1, 10000)}
        ),
        "damage_per_monster": dict(
            text="inflict {n} damage to your opponent for each monster you control",
            params={"n": N(1, 10000)},
        ),
        "damage_per_opponent_hand": dict(
            text="inflict {n} damage to your opponent for each card in their hand",
            params={"n": N(1, 10000)},
        ),
        # A Token the modder makes (user, Dec 12: "allow for modifying the individual stats and effects and attributes etc.
        # of tokens ... connect it to a token card ... different ways to select how they get their stats"): TOKEN_PARAMS.
        "token": dict(
            text="Special Summon {n} Token{s} (its card, Type, Attribute, Level, ATK and DEF are yours to choose)",
            params={},
        ),
        "boost_atk_turn": dict(
            text="{monster} monsters you control gain {n} ATK until the end of this turn",
            params={"monster": "monster", "n": N(1, 10000)},
        ),
        "weaken_atk_turn": dict(
            text="monsters your opponent controls lose {n} ATK until the end of this turn",
            params={"n": N(1, 10000)},
        ),
        "negate_attack": dict(text="negate the attack", params={}),
        # One named card from one place (user, Dec 12: "a block that allows modders to decide which card is searched
        # specifically. One for from the field, one for from the grave, ... the deck ... the fusion deck ... the hand"):
        # where it goes is the "to" choice (NAMED_TO lists what makes sense from each place).
        "named_from_deck": dict(
            text="{move} 1 {card} from your Deck{dest}",
            params={"to": "to", "card": "card"},
        ),
        "named_from_hand": dict(
            text="{move} 1 {card} from your hand{dest}",
            params={"to": "to", "card": "card"},
        ),
        "named_from_gy": dict(
            text="{move} 1 {card} from your GY{dest}",
            params={"to": "to", "card": "card"},
        ),
        "named_from_banished": dict(
            text="{move} 1 of your banished {card}{dest}",
            params={"to": "to", "card": "card"},
        ),
        "named_from_field": dict(
            text="{move} 1 {card} you control{dest}",
            params={"to": "to", "card": "card"},
        ),
        "named_from_extra": dict(
            text="{move} 1 {card} from your Extra Deck{dest}",
            params={"to": "to", "card": "card"},
        ),
        # Dennis on Discord, Dec 11: a relic that moves an opponent's attack to another monster you control, if you want.
        # Only after "When your opponent's monster declares an attack" (REDIRECT_WHEN).
        "redirect_attack": dict(
            text="you can change the attack target to another {monster} monster you control",
            params={"monster": "monster"},
        ),
        # The summoned monster: of a summon procedure, or of a "When ... is Summoned" moment.
        "it_unaffected": dict(
            text="it is unaffected by other card effects until the end of your opponent's next turn",
            params={},
        ),
        "it_gain_atk": dict(text="it gains {n} ATK", params={"n": N(1, 10000)}),
        "it_gain_def": dict(text="it gains {n} DEF", params={"n": N(1, 10000)}),
        "it_pierce": dict(text="it inflicts piercing battle damage", params={}),
        "it_indestructible_battle": dict(
            text="it cannot be destroyed by battle", params={}
        ),
        # Continuous ("While you own this relic") only.
        "pierce": dict(
            text="{monster} monsters you control inflict piercing battle damage",
            params={"monster": "monster"},
        ),
        "halve_battle_damage": dict(text="battle damage you take is halved", params={}),
        "no_battle_damage": dict(text="you take no battle damage", params={}),
        "double_battle_damage": dict(
            text="battle damage your opponent takes is doubled", params={}
        ),
        "no_effect_damage": dict(text="you take no effect damage", params={}),
        "extra_attack": dict(
            text="{monster} monsters you control can make a second attack during each Battle Phase",
            params={"monster": "monster"},
        ),
        "indestructible_battle": dict(
            text="{monster} monsters you control cannot be destroyed by battle",
            params={"monster": "monster"},
        ),
        "indestructible_effect": dict(
            text="{monster} monsters you control cannot be destroyed by card effects",
            params={"monster": "monster"},
        ),
        "cannot_be_targeted": dict(
            text="{monster} monsters you control cannot be targeted by your opponent's card effects",
            params={"monster": "monster"},
        ),
        "direct_attack_all": dict(
            text="{monster} monsters you control can attack directly",
            params={"monster": "monster"},
        ),
        "extra_draw": dict(
            text="draw {n} additional card{s} during your Draw Phase",
            params={"n": N(1, 2)},
        ),
        "extra_normal_summon": dict(
            text="you can Normal Summon 1 {monster} monster in addition to your Normal Summon each turn",
            params={"monster": "monster"},
        ),
        # Campaign moments (After you win a duel...) only.
        "gain_coins": dict(text="gain {n} coins", params={"n": N(1, 100000)}),
        "lose_coins": dict(text="lose {n} coins", params={"n": N(1, 100000)}),
        "heal_run": dict(text="heal {n} LP", params={"n": N(1, 100000)}),
        "gain_coins_percent": dict(
            text="gain coins equal to {n}% of your coins", params={"n": N(1, 100)}
        ),
        "lose_lp_run": dict(
            text="lose {n} LP (not below 1)", params={"n": N(1, 100000)}
        ),
        "reset_reroll": dict(
            text="the next shop reroll costs as little as the first", params={}
        ),
        # Run-wide ("While you own this relic") only: they add to the same totals as the game's own shop relics
        # (campaign_expansion.amount), so they stack with Bargain, Treasure Map, Golden Urn and the rest.
        "shop_discount": dict(
            text="shop prices are {n}% lower", params={"n": N(1, 90)}
        ),
        "extra_relic_slot": dict(
            text="shops offer {n} additional relic{s}", params={"n": N(1, 5)}
        ),
        "duel_coins": dict(
            text="earn {n} additional coins after each victory",
            params={"n": N(1, 10000)},
        ),
        "interest": dict(
            text="after each victory, earn coins equal to {n}% of your held coins",
            params={"n": N(1, 100)},
        ),
        "victory_heal": dict(
            text="after each victory, gain {n} LP, up to your healing limit",
            params={"n": N(1, 100000)},
        ),
        "extra_reward_card": dict(
            text="after each victory, add {n} additional random card{s} from your opponent's decklist to your card pool",
            params={"n": N(1, 5)},
        ),
        "pack_refund": dict(
            text="after buying a booster pack, receive a refund of {n} coins (up to the price paid minus 1)",
            params={"n": N(1, 1000)},
        ),
        "purchase_copy": dict(
            text="each card you buy in a shop has a {n}% chance to come with a second copy",
            params={"n": N(1, 100)},
        ),
        "coin_heal": dict(
            text="after each victory, gain {n} LP for every 10 coins you hold, up to your healing limit",
            params={"n": N(1, 1000)},
        ),
    },
}
# Blocks that change ATK/DEF; in an "always" effect they become a field effect (STATS says which side and sign).
STAT_ACTIONS = {
    "boost_atk",
    "boost_def",
    "lower_atk",
    "weaken_atk",
    "weaken_def",
    "opponent_boost_atk",
    "opponent_boost_def",
}
# Blocks that only make sense as a lasting effect ("While you own this relic"), never at a single moment.
CONTINUOUS_ONLY = {
    "pierce",
    "halve_battle_damage",
    "no_battle_damage",
    "double_battle_damage",
    "no_effect_damage",
    "extra_attack",
    "indestructible_battle",
    "indestructible_effect",
    "extra_normal_summon",
    "cannot_be_targeted",
    "direct_attack_all",
    "extra_draw",
}
# Run-wide block -> the effect kind whose amount it adds to (campaign_expansion.amount via mod_hooks.relic_amount).
PASSIVE_ACTIONS = {
    "shop_discount": "discount",
    "extra_relic_slot": "extra_artifact",
    "duel_coins": "gold",
    "interest": "interest",
    "victory_heal": "victory_heal",
    "extra_reward_card": "reward_card",
    "pack_refund": "pack_refund",
    "purchase_copy": "purchase_clone",
    "coin_heal": "coin_heal",
}
# The "do" blocks a "While you own this relic" effect accepts.
ALWAYS_ACTIONS = STAT_ACTIONS | CONTINUOUS_ONLY | set(PASSIVE_ACTIONS)
# Moments outside duels: no Lua, mod_hooks.relic_moment applies their "do" to the run.
CAMPAIGN_WHENS = {
    "duel_won",
    "boss_won",
    "duel_lost",
    "acquired",
    "shop_opened",
    "shop_rerolled",
    "item_bought",
    "relic_bought",
    "pack_bought",
    "single_bought",
}
# The only "do" blocks a moment outside duels takes: coins, the run's LP and the shop reroll price.
CAMPAIGN_ACTIONS = {
    "gain_coins",
    "lose_coins",
    "heal_run",
    "gain_coins_percent",
    "lose_lp_run",
    "reset_reroll",
}
# "if" blocks that limit how often an effect fires instead of testing the board.
LIMITS = ("once_per_turn", "once_per_duel", "chance")
# "when" blocks that give a card a way to be Special Summoned instead of reacting to a moment.
PROCEDURES = {"summon_procedure", "summon_procedure_ignoring"}
# "if" blocks that are costs paid for a summon procedure, not conditions (allowed only with PROCEDURES).
COSTS = {
    "cost_send",
    "cost_send_monster",
    "cost_tribute",
    "cost_discard",
    "cost_banish_gy",
    "cost_lp",
}
# "do" blocks that act on "it", the monster just Summoned (need a moment in SUMMON_WHENS).
IT_ACTIONS = {
    "it_unaffected",
    "it_gain_atk",
    "it_gain_def",
    "it_pierce",
    "it_indestructible_battle",
}
# Moments with a summoned monster for the "it" blocks.
SUMMON_WHENS = PROCEDURES | {
    "summon",
    "normal_summon",
    "special_summon",
    "tribute_summon",
    "fusion_summon",
    "ritual_summon",
    "flipped",
}
# Safety cap on how many times one effect may fire in a single turn (see lua()).
USES_PER_TURN = 20

# ---- Tokens ----------------------------------------------------------------------------------------------------------
# The "token" block: which Token card (a mod's own Token card keeps its effects; none: a plain Sheep Token, Beast/EARTH
# Level 1 0/0), its Type, Attribute and Level ("own" keeps the card's), and where its ATK and DEF come from, times a
# multiplier. {"k": "token", "n": 2} alone is the plain 0/0 Token in Defense Position, as before.
PLAIN_TOKEN = 73915052
STAT_FROM = {
    "own": ("its card's own {stat}", None),
    "number": ("a number", None),
    "opp_highest": ("the highest {stat} among monsters your opponent controls", "opp"),
    "own_highest": ("the highest {stat} among monsters you control", "me"),
    "choose": ("the {stat} of a face-up monster you choose", None),
    "gy_highest": ("the highest {stat} among monsters in your Graveyard", None),
    "event": ("that monster's {stat}", None),
}
MULTIPLIERS = {
    "equal": ("equal to", None),
    "half": ("equal to half", "math.ceil(v/2)"),
    "double": ("equal to double", "v*2"),
    "triple": ("equal to triple", "v*3"),
}
TOKEN_CHOICES = {
    "race": [("own", "its card's Type")] + [(r, r) for r in RACE_CONST],
    "attr": [("own", "its card's Attribute")] + [(a, a) for a in ATTRIBUTES],
    "atk_from": [(k, v[0].format(stat="ATK")) for k, v in STAT_FROM.items()],
    "def_from": [(k, v[0].format(stat="DEF")) for k, v in STAT_FROM.items()]
    + [("atk", "its ATK")],
    "atk_mult": [(k, v[0]) for k, v in MULTIPLIERS.items()],
    "def_mult": [(k, v[0]) for k, v in MULTIPLIERS.items()],
    "position": [("defense", "Defense Position"), ("attack", "Attack Position")],
}
TOKEN_PARAMS = {
    "n": N(1, 5),
    "token": "token",
    "position": "choice",
    "race": "choice",
    "attr": "choice",
    "level": N(0, 12),
    "atk_from": "choice",
    "atk_mult": "choice",
    "atk": N(0, 100000),
    "def_from": "choice",
    "def_mult": "choice",
    "def": N(0, 100000),
}
TOKEN_DEFAULTS = dict(
    n=1,
    token=0,
    position="defense",
    race="own",
    attr="own",
    level=0,
    atk_from="own",
    atk_mult="equal",
    atk=0,
    def_from="own",
    def_mult="equal",
    def_=0,
)
# "that monster": the summoned or attacking monster of the moment.
EVENT_SOURCE_WHENS = {
    "summon",
    "normal_summon",
    "special_summon",
    "tribute_summon",
    "fusion_summon",
    "ritual_summon",
    "flipped",
    "attack_declared",
    "direct_attack",
    "attack_targeted",
}


def _token(block):
    """The token block with every setting filled in (TOKEN_DEFAULTS)."""
    out = {k.rstrip("_"): v for k, v in TOKEN_DEFAULTS.items()} | {
        k: v for k, v in block.items() if v not in (None, "")
    }
    try:
        out["token"] = int(out["token"] or 0)
    except (TypeError, ValueError):
        raise ValueError(f'"token": {out["token"]!r} is not a Token card ID')
    return out


def _token_name(t):
    """The Token's name for the text: the Maker writes token_name; the game's tokens are found by ID."""
    if not t["token"]:
        return None
    if t.get("token_name"):
        return str(t["token_name"])
    try:
        import json

        for row in json.loads(
            (game_path.DATA / "tokens.json").read_text(encoding="utf8")
        ):
            if row["id"] == t["token"]:
                return row["name"]
    except (OSError, ValueError, KeyError):
        pass
    return f"Token {t['token']}"


def _token_text(block):
    t = _token(block)
    n, name = t["n"], _token_name(t)
    plain = not t["token"]
    props = []
    race = t["race"] if t["race"] != "own" else ("Beast" if plain else None)
    attr = t["attr"] if t["attr"] != "own" else ("EARTH" if plain else None)
    level = t["level"] or (1 if plain else None)
    props += [x for x in (race, attr) if x] + ([f"Level {level}"] if level else [])
    dynamic = []
    for stat in ("atk", "def"):
        word = stat.upper()
        src, mult = t[f"{stat}_from"], t[f"{stat}_mult"]
        if src == "number":
            props.append(f"{word} {t[stat]:,}")
        elif src == "own":
            if plain:
                props.append(f"{word} 0")
        elif src == "atk":
            dynamic.append(f"DEF {MULTIPLIERS[mult][0]} its ATK")
        else:
            dynamic.append(
                f"{word} {MULTIPLIERS[mult][0]} {STAT_FROM[src][0].format(stat=word)}"
            )
    what = f"{n} Token{'' if n == 1 else 's'}" if plain else f'{n} "{name}"'
    out = f"Special Summon {what}" + (f" ({'/'.join(props)})" if props else "")
    out += (
        " in Attack Position" if t["position"] == "attack" else " in Defense Position"
    )
    if dynamic:
        out += " with " + " and ".join(dynamic)
    return out


def _token_stat(t, stat, me, op):
    """Lua: the value a Token's ATK or DEF takes (v), or nil to keep the card's own."""
    src, mult = t[f"{stat}_from"], t[f"{stat}_mult"]
    get = "Card.GetAttack" if stat == "atk" else "Card.GetDefense"
    if src == "own":
        return "nil"
    if src == "number":
        return str(t[stat])
    if src == "atk":
        v = "atk or tk:GetBaseAttack()"
    elif src in ("opp_highest", "own_highest"):
        who = op if src == "opp_highest" else me
        v = (
            f"(function() local g=Duel.GetMatchingGroup(Card.IsFaceup,{who},LOCATION_MZONE,0,nil) if #g==0 then return 0 end "
            f"local _,x=g:GetMaxGroup({get}) return x or 0 end)()"
        )
    elif src == "gy_highest":
        v = (
            f"(function() local g=Duel.GetMatchingGroup(function(c) return c:IsType(TYPE_MONSTER) end,{me},LOCATION_GRAVE,0,nil) "
            f"if #g==0 then return 0 end local _,x=g:GetMaxGroup({get}) return x or 0 end)()"
        )
    elif src == "choose":
        v = f"(src and {get}(src) or 0)"
    else:  # event
        v = f"(evc and {get}(evc) or 0)"
    expr = MULTIPLIERS[mult][1]
    return f"(function(v) return math.max(0,{expr or 'v'}) end)({v})"


def _token_lua(block, me, op):
    t = _token(block)
    code = t["token"] or PLAIN_TOKEN
    pos = "POS_FACEUP_ATTACK" if t["position"] == "attack" else "POS_FACEUP_DEFENSE"
    choose = "choose" in (t["atk_from"], t["def_from"])
    event = "event" in (t["atk_from"], t["def_from"])
    sets = []
    if t["race"] != "own":
        sets.append(f"set(tk,EFFECT_CHANGE_RACE,{RACE_CONST[t['race']]})")
    if t["attr"] != "own":
        sets.append(f"set(tk,EFFECT_CHANGE_ATTRIBUTE,ATTRIBUTE_{t['attr']})")
    if t["level"]:
        sets.append(f"set(tk,EFFECT_CHANGE_LEVEL,{t['level']})")
    return (
        "do local ft=math.min("
        + str(t["n"])
        + f",Duel.GetLocationCount({me},LOCATION_MZONE)) if ft>0 then "
        "local function set(c,code,v) local x=Effect.CreateEffect(c) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode(code) "
        "x:SetProperty(EFFECT_FLAG_CANNOT_DISABLE) x:SetValue(v) x:SetReset(RESET_EVENT+RESETS_STANDARD-RESET_TOFIELD) c:RegisterEffect(x,true) end "
        + (
            f"local src=nil if Duel.IsExistingMatchingCard(Card.IsFaceup,{me},LOCATION_MZONE,LOCATION_MZONE,1,nil) then "
            f"Duel.Hint(HINT_SELECTMSG,{me},HINTMSG_FACEUP) local g=Duel.SelectMatchingCard({me},Card.IsFaceup,{me},LOCATION_MZONE,LOCATION_MZONE,1,1,nil) "
            f"src=g:GetFirst() Duel.HintSelection(g) end "
            if choose
            else ""
        )
        + (
            "local evc=(eg and eg:Filter(function(c) return c:IsFaceup() and c:IsLocation(LOCATION_MZONE) end,nil):GetFirst()) or Duel.GetAttacker() "
            if event
            else ""
        )
        + f"for i=1,ft do local tk=Duel.CreateToken({me},{code}) "
        f"if Duel.SpecialSummonStep(tk,0,{me},{me},false,false,{pos}) then "
        f"local atk={_token_stat(t, 'atk', me, op)} if atk then set(tk,EFFECT_SET_BASE_ATTACK,atk) end "
        f"local def={_token_stat(t, 'def', me, op)} if def then set(tk,EFFECT_SET_BASE_DEFENSE,def) end "
        + " ".join(sets)
        + " end end Duel.SpecialSummonComplete() end end"
    )


def _check_token(block):
    t = _token(block)
    for key, kind in TOKEN_PARAMS.items():
        if isinstance(kind, tuple):
            _number(t, key, kind)
        elif kind == "choice" and t[key] not in dict(TOKEN_CHOICES[key]):
            raise ValueError(
                f'"token": {key} must be one of {", ".join(dict(TOKEN_CHOICES[key]))}'
            )
    if t["token"] < 0:
        raise ValueError('"token": token must be a Token card ID')


# "negate the attack" needs an attack going on.
ATTACK_WHENS = {"attack_declared", "direct_attack", "attack_targeted"}
LIMITS = LIMITS + ("you_choose",)  # type: ignore[assignment]

# ---- Blocks for 100 relic ideas -------------------------------------------------------------------------------------
# User, Dec 12: "think of 100 creative relic ideas and see which would be doable with the existing relic maker blocks,
# and for those that wouldn't be possible add more blocks so that it would be possible" (tools/relic_ideas.py holds the
# ideas and checks each one; docs/modding/RELIC_IDEAS.md lists them). What the ideas needed:
#   - "it" at more moments: the attacking or attacked monster, the monster that destroyed one by battle or dealt battle
#     damage, and the card that was destroyed, sent to the GY, banished, Tributed or left the field (_it_group); blocks
#     that do something to it or with its ATK, and conditions on it (its Level, its ATK, its kind);
#   - the opposing monster in a battle (foe_move), the amount of damage of the moment (*_event);
#   - a coin toss or a die roll before the actions (ROLLS), ATK that grows with a count (*_per), and a few lasting
#     effects (your battle damage doubled, Spells/Traps safe, effect damage doubled);
#   - monster kinds besides Types, Attributes and archetypes: Normal, Effect, Fusion, Ritual, Token, Level 4 or lower,
#     Level 5 or higher (MONSTER_KINDS), for every block with a monster choice.
MONSTER_KINDS = {
    "kind:normal": ("Normal", "c:IsType(TYPE_NORMAL)"),
    "kind:effect": ("Effect", "c:IsType(TYPE_EFFECT)"),
    "kind:fusion": ("Fusion", "c:IsType(TYPE_FUSION)"),
    "kind:ritual": ("Ritual", "c:IsType(TYPE_RITUAL)"),
    "kind:token": ("Token", "c:IsType(TYPE_TOKEN)"),
    "kind:low": ("Level 4 or lower", "c:IsLevelBelow(4)"),
    "kind:high": ("Level 5 or higher", "c:IsLevelAbove(5)"),
}
# Choice parameters: (value, the words it puts in the text), the first one the default.
PARAM_CHOICES = {
    "mult": [
        ("equal", "equal to"),
        ("half", "equal to half"),
        ("double", "equal to double"),
    ],
    "count": [
        ("hand", "card in your hand"),
        ("gy", "card in your Graveyard"),
        ("gy_monster", "monster in your Graveyard"),
        ("banished", "of your banished cards"),
        ("monster", "monster you control"),
        ("spell_trap", "Spell and Trap you control"),
        ("opp_hand", "card in your opponent's hand"),
        ("opp_monster", "monster your opponent controls"),
        ("opp_gy", "card in your opponent's Graveyard"),
    ],
    "dest": [
        ("destroy", "destroy it"),
        ("banish", "banish it"),
        ("hand", "return it to its owner's hand"),
        ("add_hand", "add it to its owner's hand"),
        ("deck", "shuffle it into its owner's Deck"),
        ("summon", "Special Summon it to your field"),
        ("gy", "send it to the GY"),
    ],
    "foe": [
        ("destroy", "destroy the opposing monster"),
        ("banish", "banish the opposing monster"),
        ("hand", "return the opposing monster to its owner's hand"),
        ("deck", "shuffle the opposing monster into its owner's Deck"),
    ],
}
MULT_LUA = {"equal": "v", "half": "math.floor(v/2)", "double": "v*2"}
COUNT_LUA = {
    "hand": "Duel.GetFieldGroupCount({me},LOCATION_HAND,0)",
    "gy": "Duel.GetFieldGroupCount({me},LOCATION_GRAVE,0)",
    "gy_monster": "Duel.GetMatchingGroupCount(Card.IsMonster,{me},LOCATION_GRAVE,0,nil)",
    "banished": "Duel.GetFieldGroupCount({me},LOCATION_REMOVED,0)",
    "monster": "Duel.GetFieldGroupCount({me},LOCATION_MZONE,0)",
    "spell_trap": "Duel.GetFieldGroupCount({me},LOCATION_SZONE,0)",
    "opp_hand": "Duel.GetFieldGroupCount({op},LOCATION_HAND,0)",
    "opp_monster": "Duel.GetFieldGroupCount({op},LOCATION_MZONE,0)",
    "opp_gy": "Duel.GetFieldGroupCount({op},LOCATION_GRAVE,0)",
}
CATALOGUE["when"].update(
    {
        "destroys_by_battle": dict(
            text="When {side} {monster} monster destroys a monster by battle",
            params={"side": "side", "monster": "monster"},
        ),
        # Pennybags on Discord, Dec 15 ("change the battle position of a monster they control after an attack"): after damage
        # calculation, whether the attack dealt damage, destroyed a monster or neither (the wording real cards use for this moment).
        "damage_step_end": dict(
            text="At the end of the Damage Step, if {side} monster attacked",
            params={"side": "side"},
        ),
    }
)
CATALOGUE["if"].update(
    {
        "coin_heads": dict(text="a coin toss is heads", params={}),
        "dice_at_least": dict(
            text="a die roll is {n} or higher", params={"n": N(2, 6)}
        ),
        "it_level_at_least": dict(
            text="its Level is {n} or higher", params={"n": N(1, 12)}
        ),
        # Earth Dragon Alaba, Discord Dec 15: the other way round. Monsters without a Level (Xyz, Link) never count.
        "it_level_at_most": dict(
            text="its Level is {n} or lower", params={"n": N(1, 12)}
        ),
        "it_atk_at_least": dict(
            text="its ATK is {n} or more", params={"n": N(0, 100000)}
        ),
        "it_is": dict(text="it is a {monster} monster", params={"monster": "monster"}),
    }
)
CATALOGUE["do"].update(
    {
        "it_move": dict(text="{dest}", params={"dest": "choice"}),
        "it_to_defense": dict(text="change it to Defense Position", params={}),
        "it_change_position": dict(text="change its battle position", params={}),
        "it_negate": dict(text="negate its effects", params={}),
        "it_lose_atk": dict(text="it loses {n} ATK", params={"n": N(1, 100000)}),
        "it_cannot_attack": dict(text="it cannot attack this turn", params={}),
        "it_damage": dict(
            text="inflict damage to your opponent {mult} its ATK",
            params={"mult": "choice"},
        ),
        "it_gain_lp": dict(text="gain LP {mult} its ATK", params={"mult": "choice"}),
        "it_copy_from_deck": dict(
            text="Special Summon 1 monster with its name from your Deck", params={}
        ),
        "foe_move": dict(text="{foe}", params={"foe": "choice"}),
        "gain_lp_event": dict(
            text="gain LP {mult} that damage", params={"mult": "choice"}
        ),
        "damage_event": dict(
            text="inflict damage to your opponent {mult} that amount",
            params={"mult": "choice"},
        ),
        "boost_atk_per": dict(
            text="{monster} monsters you control gain {n} ATK for each {count}",
            params={"monster": "monster", "n": N(1, 5000), "count": "choice"},
        ),
        "weaken_atk_per": dict(
            text="monsters your opponent controls lose {n} ATK for each {count}",
            params={"n": N(1, 5000), "count": "choice"},
        ),
        "gain_lp_difference": dict(
            text="gain LP equal to half the difference between your LP and your opponent's",
            params={},
        ),
        "hand_refresh": dict(
            text="shuffle your hand into your Deck, then draw the same number of cards",
            params={},
        ),
        "double_battle_damage_taken": dict(
            text="battle damage you take is doubled", params={}
        ),
        "indestructible_spell_trap": dict(
            text="Spells and Traps you control cannot be destroyed by your opponent's card effects",
            params={},
        ),
        "double_effect_damage": dict(
            text="effect damage your opponent takes is doubled", params={}
        ),
        # Earth Dragon Alaba on Discord, Dec 20 ("count of monsters" on the second attack block): how many attacks, as
        # cards like this read (EFFECT_EXTRA_ATTACK's value is the attacks beyond the first).
        "extra_attacks_n": dict(
            text="{monster} monsters you control can make up to {n} attacks during each Battle Phase",
            params={"monster": "monster", "n": N(2, 5)},
        ),
        # Earth Dragon Alaba, Dec 20: the player picks 1 monster from the hand, the Deck and/or the GY (card blocks have
        # these zones since ee8c25ff; relic blocks had only the GY).
        "summon_choose": dict(
            text="Special Summon 1 {monster} monster from {from}",
            params={"monster": "monster", "from": "from"},
        ),
        # Lunabell on Discord, Dec 15 ("i'm trying to make it so the protection only works once per monster"; user, Dec 19
        # #52: "yes"): once per turn for each monster, as Traptrix Garden ("Once per turn, each Insect and Plant monster you
        # control cannot be destroyed by battle").
        "indestructible_once": dict(
            text="once per turn, each {monster} monster you control cannot be destroyed by {indes}",
            params={"monster": "monster", "indes": "choice"},
        ),
    }
)
PARAM_CHOICES["indes"] = [
    ("both", "battle or card effects"),
    ("battle", "battle"),
    ("effect", "card effects"),
]
PER_ACTIONS = {"boost_atk_per", "weaken_atk_per"}
CONTINUOUS_ONLY |= {
    "double_battle_damage_taken",
    "indestructible_spell_trap",
    "double_effect_damage",
    "indestructible_once",
    "extra_attacks_n",
}
ALWAYS_ACTIONS |= PER_ACTIONS | {
    "double_battle_damage_taken",
    "indestructible_spell_trap",
    "double_effect_damage",
    "indestructible_once",
    "extra_attacks_n",
}
# Always-on blocks that also work after a "when" moment, for the rest of that turn (user, Dec 15: Lunabell's "When your
# Gadget monster is Normal Summoned: you can Normal Summon 1 Ancient Gear monster in addition", like Double Summon).
MOMENT_TOO = {"extra_normal_summon"}
ROLLS = {"coin_heads", "dice_at_least"}
IT_CONDITIONS = {"it_level_at_least", "it_level_at_most", "it_atk_at_least", "it_is"}
# "it" blocks that need it on the field, and those that also work once it left (in the GY, banished...).
FIELD_IT_ACTIONS = {
    "it_unaffected",
    "it_gain_atk",
    "it_gain_def",
    "it_pierce",
    "it_indestructible_battle",
    "it_to_defense",
    "it_change_position",
    "it_negate",
    "it_lose_atk",
    "it_cannot_attack",
}
IT_ACTIONS = FIELD_IT_ACTIONS | {
    "it_move",
    "it_damage",
    "it_gain_lp",
    "it_copy_from_deck",
}
GONE_WHENS = {
    "destroyed",
    "battle_destroyed",
    "sent_to_gy",
    "banished",
    "tributed",
    "leaves_field",
}
FIELD_WHENS = (
    SUMMON_WHENS
    | ATTACK_WHENS
    | {"destroys_by_battle", "battle_damage", "damage_step_end"}
)
IT_WHENS = FIELD_WHENS | GONE_WHENS
# Where it_move may send it: from the field, or from where it went.
IT_DEST = {
    "field": {"destroy", "banish", "hand", "deck", "gy"},
    "gone": {"banish", "add_hand", "deck", "summon"},
}
FOE_WHENS = {
    "attack_declared",
    "attack_targeted",
    "battle_destroyed",
    "destroys_by_battle",
    "battle_damage",
    "damage_step_end",
}
# The amount of the moment (ev): damage or LP gained. Neither feeds itself (gain LP on gaining LP...).
EVENT_AMOUNT = {
    "gain_lp_event": {"battle_damage", "damage_taken", "opponent_damaged"},
    "damage_event": {"battle_damage", "damage_taken", "lp_gained"},
}


def _choice(block, key: str):
    return block.get(key) or PARAM_CHOICES[key][0][0]


def _it_group(when, me, op) -> str:
    """Lua: the group "it" is at that moment (procedures make their own)."""
    k = when["k"]
    p = me if when.get("side", "you") == "you" else op
    if k in ("attack_declared", "direct_attack", "damage_step_end"):
        return "Group.FromCards(Duel.GetAttacker())"
    if k == "attack_targeted":
        return "Group.FromCards(Duel.GetAttackTarget())"
    if k in ("destroys_by_battle", "battle_damage"):
        return (
            f"(function() local a,d=Duel.GetAttacker(),Duel.GetAttackTarget() if a and a:IsControler({p}) then return Group.FromCards(a) end "
            f"if d and d:IsControler({p}) then return Group.FromCards(d) end return Group.CreateGroup() end)()"
        )
    if k == "sent_to_gy":
        return f"eg:Filter(function(c) return c:IsControler({p}) end,nil)"
    if k == "leaves_field":
        return f"eg:Filter(function(c) return c:IsPreviousControler({p}) and c:IsPreviousLocation(LOCATION_MZONE) end,nil)"
    if k in GONE_WHENS:
        return f"eg:Filter(function(c) return c:IsPreviousControler({p}) end,nil)"
    flt = _monster_filter(when.get("monster"))
    return f"eg:Filter(function(c) return c:IsControler({p}) and c:IsFaceup() and c:IsLocation(LOCATION_MZONE) and {flt} end,nil)"


# Its ATK: on the field now, or as it was there, or its card's.
IT_ATK = (
    "local function itatk(c) if c:IsLocation(LOCATION_MZONE) and c:IsFaceup() then return c:GetAttack() end "
    "if c:IsPreviousLocation(LOCATION_MZONE) then return c:GetPreviousAttackOnField() end return math.max(0,c:GetBaseAttack()) end "
)


def _it_condition(block) -> str:
    k = block["k"]
    pred = {
        "it_level_at_least": f"c:IsLevelAbove({block.get('n')})",
        "it_level_at_most": f"c:IsLevelBelow({block.get('n')})",
        "it_atk_at_least": f"itatk(c)>={block.get('n')}",
        "it_is": f"c:IsMonster() and {_monster_filter(block.get('monster'))}",
    }[k]
    return f"(function() {IT_ATK}return it:IsExists(function(c) return {pred} end,1,nil) end)()"


def _new_action(block, me, op):
    """The Lua of the blocks above, or None. lua() defines it, it_side and it_reset first."""
    k, n = block["k"], block.get("n")
    if k == "it_move":
        dest = {"add_hand": "hand"}.get(_choice(block, "dest"), _choice(block, "dest"))
        can, move = {
            "destroy": ("c:IsOnField()", "Duel.Destroy(g,REASON_EFFECT)"),
            "banish": (
                "not c:IsLocation(LOCATION_REMOVED) and c:IsAbleToRemove()",
                "Duel.Remove(g,POS_FACEUP,REASON_EFFECT)",
            ),
            "hand": (
                "not c:IsLocation(LOCATION_HAND) and c:IsAbleToHand()",
                "Duel.SendtoHand(g,nil,REASON_EFFECT)",
            ),
            "deck": (
                "not c:IsLocation(LOCATION_DECK) and c:IsAbleToDeck()",
                "Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)",
            ),
            "gy": (
                "c:IsOnField() and c:IsAbleToGrave()",
                "Duel.SendtoGrave(g,REASON_EFFECT)",
            ),
            "summon": (
                f"(c:IsLocation(LOCATION_GRAVE) or c:IsLocation(LOCATION_REMOVED) and c:IsFaceup()) and c:IsMonster() "
                f"and c:IsCanBeSpecialSummoned(e,0,{me},false,false)",
                f"local ft=Duel.GetLocationCount({me},LOCATION_MZONE) if #g>ft then g=g:Select({me},ft,ft,nil) end "
                f"Duel.SpecialSummon(g,0,{me},{me},false,false,POS_FACEUP)",
            ),
        }[dest]
        room = (
            f" and Duel.GetLocationCount({me},LOCATION_MZONE)>0"
            if dest == "summon"
            else ""
        )
        # A card in the GY under Necrovalley cannot be taken (aux.NecroValleyFilter), as with any card effect.
        return (
            f"do local g=it:Filter(aux.NecroValleyFilter(function(c) return {can} end),nil) "
            f"if #g>0{room} then {move} end end"
        )
    if k == "it_to_defense":
        return (
            "do local g=it:Filter(function(c) return c:IsLocation(LOCATION_MZONE) and c:IsAttackPos() and c:IsCanChangePosition() end,nil) "
            "if #g>0 then Duel.ChangePosition(g,POS_FACEUP_DEFENSE) end end"
        )
    if k == "it_change_position":
        return (
            "do local g=it:Filter(function(c) return c:IsLocation(LOCATION_MZONE) and c:IsCanChangePosition() end,nil) "
            "if #g>0 then Duel.ChangePosition(g,POS_FACEUP_DEFENSE,POS_FACEDOWN_DEFENSE,POS_FACEUP_ATTACK,POS_FACEUP_ATTACK) end end"
        )
    if k in ("it_damage", "it_gain_lp"):
        how = (
            f"Duel.Damage({op},v,REASON_EFFECT)"
            if k == "it_damage"
            else f"Duel.Recover({me},v,REASON_EFFECT)"
        )
        return (
            f"do {IT_ATK}local v=0 for c in it:Iter() do v=math.max(v,itatk(c)) end v={MULT_LUA[_choice(block, 'mult')]} "
            f"if v>0 then {how} end end"
        )
    if k == "it_copy_from_deck":
        return (
            f"do local tc=it:GetFirst() if tc and Duel.GetLocationCount({me},LOCATION_MZONE)>0 then local code=tc:GetCode() "
            + _choose(
                me,
                "LOCATION_DECK",
                0,
                f"c:IsCode(code) and c:IsMonster() and c:IsCanBeSpecialSummoned(e,0,{me},false,false)",
                "HINTMSG_SPSUMMON",
                f"Duel.SpecialSummon(g,0,{me},{me},false,false,POS_FACEUP)",
            )
            + " end end"
        )
    if k == "foe_move":
        foe = _choice(block, "foe")
        can, move = {
            "destroy": ("true", "Duel.Destroy(foe,REASON_EFFECT)"),
            "banish": (
                "foe:IsAbleToRemove()",
                "Duel.Remove(foe,POS_FACEUP,REASON_EFFECT)",
            ),
            "hand": ("foe:IsAbleToHand()", "Duel.SendtoHand(foe,nil,REASON_EFFECT)"),
            "deck": (
                "foe:IsAbleToDeck()",
                "Duel.SendtoDeck(foe,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)",
            ),
        }[foe]
        # The other monster of the battle "it" is in: the attacker or attack target on the other side.
        return (
            f"do local a,d=Duel.GetAttacker(),Duel.GetAttackTarget() local foe=nil "
            f"for _,x in ipairs({{a,d}}) do if x and not it:IsContains(x) and x:IsLocation(LOCATION_MZONE) and x:IsControler(1-it_side) then foe=x end end "
            f"if foe and {can} then {move} end end"
        )
    if k in ("gain_lp_event", "damage_event"):
        how = (
            f"Duel.Recover({me},v,REASON_EFFECT)"
            if k == "gain_lp_event"
            else f"Duel.Damage({op},v,REASON_EFFECT)"
        )
        return f"do local v=ev or 0 v={MULT_LUA[_choice(block, 'mult')]} if v>0 then {how} end end"
    if k in PER_ACTIONS:
        count = COUNT_LUA[_choice(block, "count")].format(me=me, op=op)
        if k == "boost_atk_per":
            return f"do local ct={count} if ct>0 then {_stat('EFFECT_UPDATE_ATTACK', f'ct*{n}', me, _monster_filter(block.get('monster')))} end end"
        return f"do local ct={count} if ct>0 then {_stat('EFFECT_UPDATE_ATTACK', f'-ct*{n}', op, 'true')} end end"
    if k == "gain_lp_difference":
        return f"do local v=math.floor(math.abs(Duel.GetLP({me})-Duel.GetLP({op}))/2) if v>0 then Duel.Recover({me},v,REASON_EFFECT) end end"
    if k == "hand_refresh":
        return (
            f"do local g=Duel.GetFieldGroup({me},LOCATION_HAND,0) if #g>0 then local ct=Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_EFFECT) "
            f"Duel.ShuffleDeck({me}) if ct>0 then Duel.Draw({me},ct,REASON_EFFECT) end end end"
        )
    return None


# The named-card blocks: where each takes the card from, and where it may send it ("to"), first the usual one.
NAMED_FROM = {
    "named_from_deck": "LOCATION_DECK",
    "named_from_hand": "LOCATION_HAND",
    "named_from_gy": "LOCATION_GRAVE",
    "named_from_banished": "LOCATION_REMOVED",
    "named_from_field": "LOCATION_ONFIELD",
    "named_from_extra": "LOCATION_EXTRA",
}
NAMED_TO = {
    "named_from_deck": ["hand", "summon", "gy", "banish"],
    "named_from_hand": ["summon", "gy", "banish", "deck"],
    "named_from_gy": ["hand", "summon", "banish", "deck"],
    "named_from_banished": ["hand", "summon", "gy", "deck"],
    "named_from_field": ["hand", "gy", "banish", "deck"],
    "named_from_extra": ["summon", "gy", "banish"],
}
# "to" -> (verb, the end of the sentence). A Fusion Monster Special Summoned from the Extra Deck by an effect that is not
# a Fusion Summon ignores its Summoning conditions and is not properly Summoned (official rulings), so the text says so.
TO_TEXT = {
    "hand": ("add", " to your hand"),
    "summon": ("Special Summon", ""),
    "gy": ("send", " to the GY"),
    "banish": ("banish", ""),
    "deck": ("shuffle", " into the Deck"),
}
TO_LABELS = {
    "hand": "Add to your hand",
    "summon": "Special Summon",
    "gy": "Send to the GY",
    "banish": "Banish",
    "deck": "Shuffle into the Deck",
}


# ---- Card blocks in relics -------------------------------------------------------------------------------------------
# User, Dec 12: "add a lot more blocks to the relic maker, reuse a lot of the card blocks that can be reused for it".
# A relic's "do" may hold a card action and its "if" a card condition: {"k": "c:<card block key>", ...its settings}, the
# same pieces as a mod card's effects (data/randomizer/BLOCKS.md). randomizer.lua runs them for the relic's owner
# (Randomizer.RelicAct / RelicState). data/relic-card-blocks.json lists those that work without a card of their own
# (tools/relic_card_blocks.mjs plays each one from a relic in the duel engine).
CARD = "c:"
_card_blocks = None


def card_blocks():
    global _card_blocks
    if _card_blocks is None:
        import json

        try:
            data = json.loads(
                (game_path.DATA / "relic-card-blocks.json").read_text(encoding="utf8")
            )
            _card_blocks = {
                "do": set(data.get("acts", [])),
                "if": set(data.get("conds", [])),
            }
        except (OSError, ValueError):
            _card_blocks = {"do": set(), "if": set()}
    return _card_blocks


def _is_card(block):
    return isinstance(block, dict) and str(block.get("k", "")).startswith(CARD)


def _piece(block):
    """The card piece of a "c:" block: its key without "c:" and its settings, Types and Attributes as the Lua reads them
    (randomizer._deal_script does the same for cards)."""
    import json

    import randomizer

    p = json.loads(json.dumps(dict(block, k=block["k"][len(CARD) :])))
    for f in ("race", "exclude_race", "tk_race"):
        if isinstance(p.get(f), str):
            p[f] = randomizer.RACES.get(p[f], 0)
    if isinstance(p.get("races"), list):
        p["race"] = sum(randomizer.RACES.get(x, 0) for x in p.pop("races"))
    for f in ("attr", "tk_attr"):
        if isinstance(p.get(f), str):
            p[f] = randomizer.ATTRIBUTES.get(p[f], 0)
    if isinstance(p.get("attrs"), list):
        p["attr"] = sum(randomizer.ATTRIBUTES.get(x, 0) for x in p.pop("attrs"))
    return p


def _card_text(block, part):
    """A card block's text as the card would say it ("target 1 monster your opponent controls; destroy it")."""
    import randomizer

    p = dict(block, k=block["k"][len(CARD) :])
    if part == "if":
        return randomizer._piece_text("conds", p, "s_normal").strip()
    meta = randomizer.CATEGORIES["acts"].get(p["k"], {})
    try:
        act = randomizer._act_text(p, {"slot": "s_normal", "name": "this relic"})
    except Exception:
        act = meta.get("text", p["k"])
    target = meta.get("tclause")
    if target:
        try:
            target = randomizer._fmt(
                target, p, {"slot": "s_normal", "name": "this relic"}
            )
        except Exception:
            pass
        return f"{target}; {act}"
    return act


def _number(block, key: str, spec):
    # Return block[key] as an int, or raise ValueError if it is missing, not a number or outside the allowed range.
    _, low, high = spec
    value = block.get(key)
    if (
        not isinstance(value, (int, float))
        or isinstance(value, bool)
        or not low <= value <= high
    ):
        raise ValueError(f'"{block["k"]}" needs {key} between {low} and {high}')
    return int(value)


def normalize(effects: list):
    """The effects with an empty "when" filled in as "always" (an effect without one is always active)."""
    if not isinstance(effects, list):
        return effects
    return [
        (
            dict(effect, when=effect.get("when") or {"k": "always"})
            if isinstance(effect, dict)
            else effect
        )
        for effect in effects
    ]


def _check(block, part):
    if _is_card(block):
        if part == "when" or block["k"][len(CARD) :] not in card_blocks()[part]:
            raise ValueError(
                f'the card block {block["k"][len(CARD) :]} cannot be used in a relic\'s "{part}"'
            )
        return CATALOGUE[part].get("chance")
    # Validate one block of the given part ('when', 'if' or 'do') against CATALOGUE; return its catalogue entry.
    if not isinstance(block, dict) or block.get("k") not in CATALOGUE[part]:
        raise ValueError(
            f"unknown {part} block {block.get('k') if isinstance(block, dict) else block!r}"
        )
    spec = CATALOGUE[part][block["k"]]
    if block["k"] == "token":
        _check_token(block)
    for key, kind in spec["params"].items():
        if isinstance(kind, tuple):
            _number(block, key, kind)
        elif kind == "whose" and block.get(key, "you") not in WHOSE_TEXT:
            raise ValueError(f'"{block["k"]}": whose must be you, opponent or each')
        elif kind == "side" and block.get(key, "you") not in ("you", "opponent"):
            raise ValueError(f'"{block["k"]}": side must be you or opponent')
        elif kind == "card":
            card_code(block.get(key))
        elif kind == "from" and block.get(key, "hand") not in FROM:
            raise ValueError(f'"{block["k"]}": from must be one of {", ".join(FROM)}')
        elif kind == "from_field" and block.get(key, "hand_field") not in FROM_FIELD:
            raise ValueError(
                f'"{block["k"]}": from_field must be one of {", ".join(FROM_FIELD)}'
            )
        elif kind == "monster":
            monster = block.get(key, "any")
            if str(monster).startswith("set:"):
                if monster[4:] not in archetypes():
                    raise ValueError(
                        f'"{block["k"]}": {monster[4:]} is not an archetype the game knows'
                    )
            elif (
                monster != "any"
                and monster not in RACE_CONST
                and monster not in ATTRIBUTES
                and monster not in MONSTER_KINDS
            ):
                raise ValueError(
                    f'"{block["k"]}": {monster} is not a Type, Attribute, archetype or monster kind'
                )
        elif (
            kind == "choice"
            and block["k"] != "token"
            and block.get(key, PARAM_CHOICES[key][0][0]) not in dict(PARAM_CHOICES[key])
        ):
            raise ValueError(
                f'"{block["k"]}": {key} must be one of {", ".join(dict(PARAM_CHOICES[key]))}'
            )
        elif (
            kind == "to"
            and block.get(key, NAMED_TO[block["k"]][0]) not in NAMED_TO[block["k"]]
        ):
            raise ValueError(
                f'"{block["k"]}": to must be one of {", ".join(NAMED_TO[block["k"]])}'
            )
    return spec


def _monster_filter(m):
    # Lua test on a card `c` for a monster parameter: any / a Type / an archetype (set code) / an Attribute.
    if not m or m == "any":
        return "true"
    if m in RACE_CONST:
        return f"c:IsRace({RACE_CONST[m]})"
    if str(m).startswith("set:"):
        return f"c:IsSetCard({hex(archetypes().get(m[4:], 0))})"
    if m in MONSTER_KINDS:
        return MONSTER_KINDS[m][1]
    return f"c:IsAttribute(ATTRIBUTE_{m})"


# ---- Text -----------------------------------------------------------------------------------------------------------
def _fill(text, block):
    # A catalogue text with the block's parameters written in ({whose}, {card}, {from}, {side}, {monster}, {n}...).
    out = text
    side = block.get("side", "you")
    if block.get("k") in NAMED_TO:
        to = block.get("to", NAMED_TO[block["k"]][0])
        verb, dest = TO_TEXT[to]
        if block["k"] == "named_from_extra" and to == "summon":
            dest = ", ignoring its Summoning conditions"
        out = out.replace("{move}", verb).replace("{dest}", dest)
    out = out.replace("{whose}", WHOSE_TEXT.get(block.get("whose", "you"), "your"))
    out = out.replace("{card}", f'"{block.get("card", "")}"')
    out = out.replace("{from}", FROM.get(block.get("from", "hand"), FROM["hand"])[0])
    out = out.replace(
        "{from_field}",
        FROM_FIELD.get(block.get("from_field", "hand_field"), FROM_FIELD["hand_field"])[
            0
        ],
    )
    out = out.replace(
        "{side} draws", "you draw" if side == "you" else "your opponent draws"
    )
    out = out.replace("{side}", "your" if side == "you" else "your opponent's")
    monster_name = _monster_name(block.get("monster", "any"))
    # Lower case: a sentence's first letter is made upper case where the sentence is put together (text).
    out = out.replace(
        "{monster} monsters",
        "monsters" if monster_name is None else f"{monster_name} monsters",
    )
    out = out.replace(
        " {monster} monster",
        " monster" if monster_name is None else f" {monster_name} monster",
    )
    # Card kinds are written as on cards: "Normal Monsters you control", "if it is an Effect Monster".
    if block.get("monster") in (
        "kind:normal",
        "kind:effect",
        "kind:fusion",
        "kind:ritual",
    ):
        out = out.replace(f"{monster_name} monster", f"{monster_name} Monster").replace(
            f"a {monster_name} Monster",
            (
                f"an {monster_name} Monster"
                if monster_name[0] in "AEIOU"
                else f"a {monster_name} Monster"
            ),
        )
    for key, options in PARAM_CHOICES.items():
        if "{" + key + "}" in out:
            out = out.replace(
                "{" + key + "}", dict(options)[block.get(key) or options[0][0]]
            )
    n = block.get("n")
    out = out.replace("{n}", f"{n:,}" if isinstance(n, int) else str(n)).replace(
        "{s}", "" if n == 1 else "s"
    )
    if n == 1:
        out = out.replace("1 coins", "1 coin").replace(
            "1 additional coins", "1 additional coin"
        )
    return out


def text(effects):
    """English text of a relic's block effects."""
    effects = normalize(effects)
    sentences = []
    for effect in effects:
        if effect["when"]["k"] in PROCEDURES:
            sentences.append(_procedure_text(effect))
            continue
        when = _fill(CATALOGUE["when"][effect["when"]["k"]]["text"], effect["when"])
        limits = [
            block
            for block in effect.get("if", [])
            if block["k"] in LIMITS and block["k"] != "you_choose"
        ]
        conditions = [
            _part_text(block, "if")
            for block in effect.get("if", [])
            if block["k"] not in LIMITS and block["k"] not in ROLLS
        ]
        actions = [_part_text(block, "do") for block in effect.get("do", [])]
        if effect["when"]["k"] != "always":
            # MOMENT_TOO blocks after a moment last for that turn ("... in addition to your Normal Summon this turn").
            actions = [
                act.replace("Normal Summon each turn", "Normal Summon this turn")
                for act in actions
            ]
        body = ", then ".join(actions)
        # A coin toss or a die roll comes before the actions ("toss a coin, and if it is heads, draw 1 card").
        for block in effect.get("if", []):
            if block["k"] == "coin_heads":
                body = "toss a coin, and if it is heads, " + body
            elif block["k"] == "dice_at_least":
                body = (
                    f"roll a six-sided die, and if the result is {block.get('n')} or higher, "
                    + body
                )
        # "if you choose to" (you_choose): the relic asks first, so the text offers it ("you can draw 1 card").
        if any(block["k"] == "you_choose" for block in effect.get("if", [])):
            body = "you can " + body
        if conditions:
            body = "if " + " and ".join(conditions) + ", " + body
        if effect["when"]["k"] == "always":
            # Lasting effects are separate statements ("Shop prices are 10% lower. Shops offer 1 additional relic").
            sentence = (
                ". ".join(act[0].upper() + act[1:] for act in actions)
                if not conditions
                else "While " + " and ".join(conditions) + ", " + ", and ".join(actions)
            )
        else:
            sentence = f"{when}: {body}"
        extra = [_fill(CATALOGUE["if"][block["k"]]["text"], block) for block in limits]
        sentences.append(sentence + (f" ({', '.join(extra)})" if extra else "") + ".")
    return " ".join(sentences)


def _part_text(block, part):
    if _is_card(block):
        return _card_text(block, part)
    if part == "do" and block.get("k") == "token":
        return _token_text(block)
    return _fill(CATALOGUE[part][block["k"]]["text"], block)


def _procedure_text(e):
    """'Once per turn: You can send 3 "Blue-Eyes White Dragon" from your hand and/or field to the GY; Special Summon 1
    "Blue-Eyes Shining Dragon" from your hand or Deck, ignoring its Summoning conditions. It is unaffected ...'
    """
    ifs = e.get("if", [])
    limit = next(
        (
            {"once_per_turn": "Once per turn", "once_per_duel": "Once per duel"}[
                block["k"]
            ]
            for block in ifs
            if block["k"] in ("once_per_turn", "once_per_duel")
        ),
        None,
    )
    conds = [
        _part_text(block, "if")
        for block in ifs
        if block["k"] not in LIMITS and block["k"] not in COSTS
    ]
    costs = [
        _fill(CATALOGUE["if"][block["k"]]["text"], block)
        for block in ifs
        if block["k"] in COSTS
    ]
    summon = _fill(CATALOGUE["when"][e["when"]["k"]]["text"], e["when"])[
        len("You can ") :
    ]
    head = ", ".join(
        part
        for part in (
            limit,
            ("if " if limit else "If ") + " and ".join(conds) if conds else None,
        )
        if part
    )
    body = "You can " + (" and ".join(costs) + "; " + summon if costs else summon)
    out = (head + ": " if head else "") + body + "."
    for block in e.get("do", []):
        act = _part_text(block, "do")
        out += (
            " "
            + (act[0].upper() + act[1:] if block["k"] in IT_ACTIONS else "Then, " + act)
            + "."
        )
    return out


# ---- Lua ------------------------------------------------------------------------------------------------------------
# me: the player the effect works for (the relic's owner), op: the other one.
def _condition(block, me, op):
    # Lua expression for one "if" block, or None for blocks with no board test (chance is rolled in lua()).
    # me / op are the player numbers (0 or 1) passed to the Duel.* functions.
    k, n = block["k"], block.get("n")
    if _is_card(block):
        import randomizer

        return f"Randomizer.RelicState(e,{me},{randomizer._lua(_piece(block))})"
    count = lambda who, where: f"Duel.GetFieldGroupCount({who},{where},0)"
    return {
        "lp_at_most": f"Duel.GetLP({me})<={n}",
        "lp_at_least": f"Duel.GetLP({me})>={n}",
        "opponent_lp_at_most": f"Duel.GetLP({op})<={n}",
        "opponent_lp_at_least": f"Duel.GetLP({op})>={n}",
        "lp_lower": f"Duel.GetLP({me})<Duel.GetLP({op})",
        "monsters_at_least": f"{count(me, 'LOCATION_MZONE')}>={n}",
        "monsters_at_most": f"{count(me, 'LOCATION_MZONE')}<={n}",
        "opponent_monsters_at_least": f"{count(op, 'LOCATION_MZONE')}>={n}",
        "opponent_monsters_at_most": f"{count(op, 'LOCATION_MZONE')}<={n}",
        "opponent_more_monsters": f"{count(op, 'LOCATION_MZONE')}>{count(me, 'LOCATION_MZONE')}",
        "control_monster": f"Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and {_monster_filter(block.get('monster'))} end,{me},LOCATION_MZONE,0,1,nil)",
        "no_spell_trap": f"{count(me, 'LOCATION_SZONE')}==0",
        "hand_at_most": f"{count(me, 'LOCATION_HAND')}<={n}",
        "hand_at_least": f"{count(me, 'LOCATION_HAND')}>={n}",
        "gy_at_least": f"{count(me, 'LOCATION_GRAVE')}>={n}",
        "deck_at_most": f"{count(me, 'LOCATION_DECK')}<={n}",
        "turn_at_least": f"Duel.GetTurnCount()>={n}",
        "turn_at_most": f"Duel.GetTurnCount()<={n}",
        "your_turn": f"Duel.GetTurnPlayer()=={me}",
        "lp_higher": f"Duel.GetLP({me})>Duel.GetLP({op})",
        "opponent_hand_at_most": f"{count(op, 'LOCATION_HAND')}<={n}",
        "opponent_hand_at_least": f"{count(op, 'LOCATION_HAND')}>={n}",
        "spell_trap_at_least": f"{count(me, 'LOCATION_SZONE')}>={n}",
        "opponent_spell_trap_at_least": f"{count(op, 'LOCATION_SZONE')}>={n}",
        "opponent_gy_at_least": f"{count(op, 'LOCATION_GRAVE')}>={n}",
        "banished_at_least": f"{count(me, 'LOCATION_REMOVED')}>={n}",
        "control_atk_at_least": f"Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and c:IsAttackAbove({n}) end,{me},LOCATION_MZONE,0,1,nil)",
        "opponent_control_atk_at_least": f"Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and c:IsAttackAbove({n}) end,{op},LOCATION_MZONE,0,1,nil)",
        "opponent_turn": f"Duel.GetTurnPlayer()=={op}",
        "control_card": f"Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and c:IsCode({card_code(block.get('card')) if k == 'control_card' else 0}) end,{me},LOCATION_ONFIELD,0,1,nil)",
        "card_in_gy": f"Duel.IsExistingMatchingCard(Card.IsCode,{me},LOCATION_GRAVE,0,1,nil,{card_code(block.get('card')) if k == 'card_in_gy' else 0})",
        "card_in_hand": f"Duel.IsExistingMatchingCard(Card.IsCode,{me},LOCATION_HAND,0,1,nil,{card_code(block.get('card')) if k == 'card_in_hand' else 0})",
        "control_monsters_of": f"Duel.GetMatchingGroupCount(function(c) return c:IsFaceup() and {_monster_filter(block.get('monster'))} end,{me},LOCATION_MZONE,0,nil)>={n}",
        "gy_monsters_at_least": f"Duel.GetMatchingGroupCount(function(c) return c:IsType(TYPE_MONSTER) and {_monster_filter(block.get('monster'))} end,{me},LOCATION_GRAVE,0,nil)>={n}",
        "control_level_at_least": f"Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and c:IsLevelAbove({n}) end,{me},LOCATION_MZONE,0,1,nil)",
        "field_spell": "Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and c:IsType(TYPE_FIELD) end,0,LOCATION_FZONE,LOCATION_FZONE,1,nil)",
        "battle_phase_now": "Duel.GetCurrentPhase()>=PHASE_BATTLE_START and Duel.GetCurrentPhase()<=PHASE_BATTLE",
        "once_per_turn": "last_turn~=Duel.GetTurnCount()",
        "once_per_duel": "not used",
    }.get(k)


def _stat(code, value, who, flt, reset="RESET_EVENT+RESETS_STANDARD") -> str:
    # Lua that changes ATK/DEF of every face-up monster `who` controls now (and matching flt), until it leaves the field.
    return (
        f"local g=Duel.GetMatchingGroup(function(c) return c:IsFaceup() and {flt} end,{who},LOCATION_MZONE,0,nil) "
        f"for tc in g:Iter() do local x=Effect.CreateEffect(tc) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode({code}) "
        f"x:SetValue({value}) x:SetReset({reset}) tc:RegisterEffect(x) end"
    )


def _choose(me, l1, l2, flt, hint, then) -> str:
    """The owner picks 1 card matching flt (not a target) and `then` acts on it (g)."""
    return (
        f"do Duel.Hint(HINT_SELECTMSG,{me},{hint}) local g=Duel.SelectMatchingCard({me},function(c) return {flt} end,{me},{l1},{l2},1,1,nil) "
        f"if #g>0 then Duel.HintSelection(g) {then} end end"
    )


# (code, sign, whose monsters, uses the monster filter) of each ATK/DEF action; "me" or "op".
STATS = {
    "boost_atk": ("EFFECT_UPDATE_ATTACK", 1, "me", True),
    "boost_def": ("EFFECT_UPDATE_DEFENSE", 1, "me", True),
    "lower_atk": ("EFFECT_UPDATE_ATTACK", -1, "me", True),
    "weaken_atk": ("EFFECT_UPDATE_ATTACK", -1, "op", False),
    "weaken_def": ("EFFECT_UPDATE_DEFENSE", -1, "op", False),
    "opponent_boost_atk": ("EFFECT_UPDATE_ATTACK", 1, "op", False),
    "opponent_boost_def": ("EFFECT_UPDATE_DEFENSE", 1, "op", False),
}


def _random(where_from, who, flt, then) -> str:
    """Pick 1 random card matching flt in who's where_from and run `then` on it (sel)."""
    return (
        f"local g=Duel.GetMatchingGroup(function(c) return {flt} end,{who},{where_from},0,nil) "
        f"if #g>0 then local sel=g:RandomSelect({who},1) {then} end"
    )


def _ask_possible(block, me, op):
    """Discord Dec 19 #13 (Pure Chaos): a Lua test for whether an "if you choose to" action could do anything now, so the
    relic does not ask (and show its picture) for nothing: "add 1 random Spell from your GY" with no Spell in the GY.
    None = always ask."""
    k = block["k"]
    flt = _monster_filter(block.get("monster"))
    if k == "recover_spell":
        return f"Duel.IsExistingMatchingCard(function(c) return c:IsType(TYPE_SPELL) and c:IsAbleToHand() end,{me},LOCATION_GRAVE,0,1,nil)"
    if k == "summon_from_deck":
        return (
            f"Duel.GetLocationCount({me},LOCATION_MZONE)>0 and Duel.IsExistingMatchingCard(function(c) return c:IsType(TYPE_MONSTER) "
            f"and c:IsLevelBelow(4) and {flt} and c:IsCanBeSpecialSummoned(e,0,{me},false,false) end,{me},LOCATION_DECK,0,1,nil)"
        )
    if k == "revive_choose":
        return (
            f"Duel.GetLocationCount({me},LOCATION_MZONE)>0 and Duel.IsExistingMatchingCard(function(c) return c:IsType(TYPE_MONSTER) "
            f"and {flt} and c:IsCanBeSpecialSummoned(e,0,{me},false,false) and not c:IsHasEffect(EFFECT_NECRO_VALLEY) end,{me},LOCATION_GRAVE,0,1,nil)"
        )
    if k == "summon_choose":
        return (
            f"Duel.GetLocationCount({me},LOCATION_MZONE)>0 and Duel.IsExistingMatchingCard(function(c) return c:IsType(TYPE_MONSTER) "
            f"and {flt} and c:IsCanBeSpecialSummoned(e,0,{me},false,false) and not (c:IsLocation(LOCATION_GRAVE) and c:IsHasEffect(EFFECT_NECRO_VALLEY)) end,"
            f"{me},{FROM[block.get('from', 'hand')][1]},0,1,nil)"
        )
    return None


def _action(block, me, op):
    # Lua for one "do" block. Random picks use g:RandomSelect, so the player is never asked to choose (except
    # search_deck_choose); revive and summon blocks check there is a free Monster Zone first.
    k, n = block["k"], block.get("n")
    flt = _monster_filter(block.get("monster"))
    if _is_card(block):
        import randomizer

        return f"Randomizer.RelicAct(e,{me},eg,ep,ev,re,r,rp,{randomizer._lua(_piece(block))})"
    if k in NAMED_FROM:
        return _named(block, me, op)
    new = _new_action(block, me, op)
    if new is not None:
        return new
    if k == "extra_normal_summon":
        # After a moment: 1 more Normal Summon of that kind for the rest of this turn (MOMENT_TOO; Double Summon's effect).
        return (
            f"do local ex=Effect.GlobalEffect() ex:SetType(EFFECT_TYPE_FIELD) ex:SetCode(EFFECT_EXTRA_SUMMON_COUNT) "
            f"ex:SetTargetRange(LOCATION_HAND+LOCATION_MZONE,0) ex:SetTarget(function(e,c) return {flt} end) "
            f"ex:SetReset(RESET_PHASE+PHASE_END) Duel.RegisterEffect(ex,{me}) end"
        )
    if k == "gain_lp":
        return f"Duel.Recover({me},{n},REASON_EFFECT)"
    if k == "opponent_gain_lp":
        return f"Duel.Recover({op},{n},REASON_EFFECT)"
    if k == "damage":
        return f"Duel.Damage({op},{n},REASON_EFFECT)"
    if k == "lose_lp":
        return f"Duel.SetLP({me},math.max(0,Duel.GetLP({me})-{n}))"
    if k == "set_lp":
        return f"Duel.SetLP({me},{n})"
    if k == "draw":
        return f"Duel.Draw({me},{n},REASON_EFFECT)"
    if k == "opponent_draw":
        return f"Duel.Draw({op},{n},REASON_EFFECT)"
    if k in ("discard_random", "opponent_discard_random"):
        player = me if k == "discard_random" else op
        return _random(
            "LOCATION_HAND",
            player,
            "true",
            "Duel.SendtoGrave(sel,REASON_EFFECT+REASON_DISCARD)",
        )
    if k in ("search_deck", "search_spell", "search_trap", "recover_gy"):
        where = "LOCATION_GRAVE" if k == "recover_gy" else "LOCATION_DECK"
        kind = {
            "search_spell": "c:IsType(TYPE_SPELL)",
            "search_trap": "c:IsType(TYPE_TRAP)",
        }.get(k, f"c:IsType(TYPE_MONSTER) and {flt}")
        return _random(
            where,
            me,
            f"{kind} and c:IsAbleToHand()",
            f"Duel.SendtoHand(sel,nil,REASON_EFFECT) Duel.ConfirmCards({op},sel)",
        )
    if k == "search_deck_choose":
        return (
            f"Duel.Hint(HINT_SELECTMSG,{me},HINTMSG_ATOHAND) "
            f"local g=Duel.SelectMatchingCard({me},function(c) return c:IsType(TYPE_MONSTER) and c:IsLevelBelow({n}) and {flt} and c:IsAbleToHand() end,{me},LOCATION_DECK,0,1,1,nil) "
            f"if #g>0 then Duel.SendtoHand(g,nil,REASON_EFFECT) Duel.ConfirmCards({op},g) end"
        )
    if k == "revive":
        return (
            f"if Duel.GetLocationCount({me},LOCATION_MZONE)>0 then "
            + _random(
                "LOCATION_GRAVE",
                me,
                f"c:IsType(TYPE_MONSTER) and {flt} and c:IsCanBeSpecialSummoned(e,0,{me},false,false)",
                f"Duel.SpecialSummon(sel,0,{me},{me},false,false,POS_FACEUP_ATTACK)",
            )
            + " end"
        )
    if k in STATS:
        code, sign, whose, filtered = STATS[k]
        return _stat(
            code, sign * n, me if whose == "me" else op, flt if filtered else "true"
        )
    if k == "destroy_random":
        return _random("LOCATION_MZONE", op, "true", "Duel.Destroy(sel,REASON_EFFECT)")
    if k == "destroy_own_random":
        return _random("LOCATION_MZONE", me, "true", "Duel.Destroy(sel,REASON_EFFECT)")
    if k == "destroy_random_spell_trap":
        return _random(
            "LOCATION_SZONE",
            op,
            "c:IsType(TYPE_SPELL+TYPE_TRAP)",
            "Duel.Destroy(sel,REASON_EFFECT)",
        )
    if k == "banish_random":
        return _random(
            "LOCATION_MZONE",
            op,
            "c:IsAbleToRemove()",
            "Duel.Remove(sel,POS_FACEUP,REASON_EFFECT)",
        )
    if k == "bounce_random":
        return _random(
            "LOCATION_MZONE",
            op,
            "c:IsAbleToHand()",
            "Duel.SendtoHand(sel,nil,REASON_EFFECT)",
        )
    if k == "opponent_defense":
        return (
            f"local g=Duel.GetMatchingGroup(function(c) return c:IsAttackPos() and c:IsCanChangePosition() end,{op},LOCATION_MZONE,0,nil) "
            f"if #g>0 then Duel.ChangePosition(g,POS_FACEUP_DEFENSE) end"
        )
    if k == "mill_opponent":
        return f"Duel.DiscardDeck({op},{n},REASON_EFFECT)"
    if k == "mill_self":
        return f"Duel.DiscardDeck({me},{n},REASON_EFFECT)"
    if k == "banish_opponent_gy":
        return _random(
            "LOCATION_GRAVE",
            op,
            "c:IsAbleToRemove()",
            "Duel.Remove(sel,POS_FACEUP,REASON_EFFECT)",
        )
    if k == "recover_spell":
        return _random(
            "LOCATION_GRAVE",
            me,
            "c:IsType(TYPE_SPELL) and c:IsAbleToHand()",
            f"Duel.SendtoHand(sel,nil,REASON_EFFECT) Duel.ConfirmCards({op},sel)",
        )
    if k == "gy_to_deck":
        return (
            f"local g=Duel.GetMatchingGroup(Card.IsAbleToDeck,{me},LOCATION_GRAVE,0,nil) "
            f"if #g>0 then Duel.SendtoDeck(g:RandomSelect({me},math.min({n},#g)),nil,SEQ_DECKSHUFFLE,REASON_EFFECT) end"
        )
    if k == "set_spell_trap":
        return (
            f"if Duel.GetLocationCount({me},LOCATION_SZONE)>0 then "
            + _random(
                "LOCATION_DECK",
                me,
                "c:IsType(TYPE_SPELL+TYPE_TRAP) and not c:IsType(TYPE_FIELD) and c:IsSSetable()",
                f"Duel.SSet({me},sel)",
            )
            + " end"
        )
    if k == "summon_from_deck":
        return (
            f"if Duel.GetLocationCount({me},LOCATION_MZONE)>0 then "
            + _random(
                "LOCATION_DECK",
                me,
                f"c:IsType(TYPE_MONSTER) and c:IsLevelBelow(4) and {flt} and c:IsCanBeSpecialSummoned(e,0,{me},false,false)",
                f"Duel.SpecialSummon(sel,0,{me},{me},false,false,POS_FACEUP_ATTACK)",
            )
            + " end"
        )
    if k == "opponent_attack_position":
        return (
            f"local g=Duel.GetMatchingGroup(function(c) return c:IsDefensePos() and c:IsCanChangePosition() end,{op},LOCATION_MZONE,0,nil) "
            f"if #g>0 then Duel.ChangePosition(g,POS_FACEUP_ATTACK) end"
        )
    if k == "destroy_opponent_spell_traps":
        return f"local g=Duel.GetFieldGroup({op},LOCATION_SZONE,0) if #g>0 then Duel.Destroy(g,REASON_EFFECT) end"
    if k == "redirect_attack":
        # The player picks one of their other monsters the attacker can attack, or none (min 0) to keep the target.
        return (
            f"local a,d=Duel.GetAttacker(),Duel.GetAttackTarget() "
            f"if a and a:IsControler({op}) and a:IsRelateToBattle() and not a:IsStatus(STATUS_ATTACK_CANCELED) then "
            f"Duel.Hint(HINT_SELECTMSG,{me},HINTMSG_ATTACKTARGET) "
            f"local g=Duel.SelectMatchingCard({me},function(c) return c~=d and {flt} and c:IsCanBeBattleTarget(a) end,{me},LOCATION_MZONE,0,0,1,nil) "
            f"if #g>0 then Duel.ChangeAttackTarget(g:GetFirst()) end end"
        )
    if k == "damage_both":
        return f"Duel.Damage({me},{n},REASON_EFFECT,true) Duel.Damage({op},{n},REASON_EFFECT,true) Duel.RDComplete()"
    if k == "destroy_choose":
        return _choose(
            me,
            0,
            "LOCATION_MZONE",
            "true",
            "HINTMSG_DESTROY",
            "Duel.Destroy(g,REASON_EFFECT)",
        )
    if k == "destroy_spell_trap_choose":
        return _choose(
            me,
            0,
            "LOCATION_ONFIELD",
            "c:IsType(TYPE_SPELL+TYPE_TRAP)",
            "HINTMSG_DESTROY",
            "Duel.Destroy(g,REASON_EFFECT)",
        )
    if k == "bounce_choose":
        return _choose(
            me,
            0,
            "LOCATION_MZONE",
            "c:IsAbleToHand()",
            "HINTMSG_RTOHAND",
            "Duel.SendtoHand(g,nil,REASON_EFFECT)",
        )
    if k == "banish_choose":
        return _choose(
            me,
            0,
            "LOCATION_MZONE",
            "c:IsAbleToRemove()",
            "HINTMSG_REMOVE",
            "Duel.Remove(g,POS_FACEUP,REASON_EFFECT)",
        )
    if k == "destroy_highest_atk":
        return (
            f"local g=Duel.GetMatchingGroup(Card.IsFaceup,{op},LOCATION_MZONE,0,nil) if #g>0 then local mg=g:GetMaxGroup(Card.GetAttack) "
            f"if #mg>1 then Duel.Hint(HINT_SELECTMSG,{me},HINTMSG_DESTROY) mg=mg:Select({me},1,1,nil) end Duel.HintSelection(mg) Duel.Destroy(mg,REASON_EFFECT) end"
        )
    if k == "destroy_all_monsters":
        return "local g=Duel.GetFieldGroup(0,LOCATION_MZONE,LOCATION_MZONE) if #g>0 then Duel.Destroy(g,REASON_EFFECT) end"
    if k in ("search_choose", "search_spell_choose", "search_trap_choose"):
        kind = {
            "search_spell_choose": "c:IsType(TYPE_SPELL)",
            "search_trap_choose": "c:IsType(TYPE_TRAP)",
        }.get(k, f"c:IsType(TYPE_MONSTER) and {flt}")
        return _choose(
            me,
            "LOCATION_DECK",
            0,
            f"{kind} and c:IsAbleToHand()",
            "HINTMSG_ATOHAND",
            f"Duel.SendtoHand(g,nil,REASON_EFFECT) Duel.ConfirmCards({op},g)",
        )
    if k == "recover_gy_choose":
        return _choose(
            me,
            "LOCATION_GRAVE",
            0,
            f"c:IsType(TYPE_MONSTER) and {flt} and c:IsAbleToHand() and not c:IsHasEffect(EFFECT_NECRO_VALLEY)",
            "HINTMSG_ATOHAND",
            f"Duel.SendtoHand(g,nil,REASON_EFFECT) Duel.ConfirmCards({op},g)",
        )
    if k == "revive_choose":
        return (
            f"if Duel.GetLocationCount({me},LOCATION_MZONE)>0 then "
            + _choose(
                me,
                "LOCATION_GRAVE",
                0,
                f"c:IsType(TYPE_MONSTER) and {flt} and c:IsCanBeSpecialSummoned(e,0,{me},false,false) and not c:IsHasEffect(EFFECT_NECRO_VALLEY)",
                "HINTMSG_SPSUMMON",
                f"Duel.SpecialSummon(g,0,{me},{me},false,false,POS_FACEUP)",
            )
            + " end"
        )
    if k == "summon_choose":
        where = FROM[block.get("from", "hand")][1]
        return (
            f"if Duel.GetLocationCount({me},LOCATION_MZONE)>0 then "
            + _choose(
                me,
                where,
                0,
                f"c:IsType(TYPE_MONSTER) and {flt} and c:IsCanBeSpecialSummoned(e,0,{me},false,false) and not (c:IsLocation(LOCATION_GRAVE) and c:IsHasEffect(EFFECT_NECRO_VALLEY))",
                "HINTMSG_SPSUMMON",
                f"Duel.SpecialSummon(g,0,{me},{me},false,false,POS_FACEUP)",
            )
            + " end"
        )
    if k == "draw_until":
        return f"local ct={n}-Duel.GetFieldGroupCount({me},LOCATION_HAND,0) if ct>0 then Duel.Draw({me},ct,REASON_EFFECT) end"
    if k == "gain_lp_per_monster":
        return f"local ct=Duel.GetFieldGroupCount({me},LOCATION_MZONE,0) if ct>0 then Duel.Recover({me},ct*{n},REASON_EFFECT) end"
    if k == "damage_per_monster":
        return f"local ct=Duel.GetFieldGroupCount({me},LOCATION_MZONE,0) if ct>0 then Duel.Damage({op},ct*{n},REASON_EFFECT) end"
    if k == "damage_per_opponent_hand":
        return f"local ct=Duel.GetFieldGroupCount({op},LOCATION_HAND,0) if ct>0 then Duel.Damage({op},ct*{n},REASON_EFFECT) end"
    if k == "token":
        return _token_lua(block, me, op)
    if k == "boost_atk_turn":
        return _stat(
            "EFFECT_UPDATE_ATTACK",
            n,
            me,
            flt,
            "RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END",
        )
    if k == "weaken_atk_turn":
        return _stat(
            "EFFECT_UPDATE_ATTACK",
            -n,
            op,
            "true",
            "RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END",
        )
    if k == "negate_attack":
        return "Duel.NegateAttack()"
    if k in IT_ACTIONS:
        # it: the summoned monsters (a group); it_reset: how long (a summon procedure registers before the card is on
        # the field, so leaving the hand or Deck must not end it).
        if k == "it_negate":
            return (
                "for tc in it:Iter() do if tc:IsLocation(LOCATION_MZONE) and tc:IsFaceup() then for _,code in ipairs({EFFECT_DISABLE,EFFECT_DISABLE_EFFECT}) do "
                "local x=Effect.CreateEffect(tc) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode(code) x:SetReset(it_reset) tc:RegisterEffect(x) end end end"
            )
        code, value, until = {
            "it_unaffected": (
                "EFFECT_IMMUNE_EFFECT",
                "function(x,te) local o=te:GetOwner() return o~=x:GetOwner() and o:GetOriginalCode()>0 end",
                "opp",
            ),
            "it_gain_atk": ("EFFECT_UPDATE_ATTACK", n, None),
            "it_gain_def": ("EFFECT_UPDATE_DEFENSE", n, None),
            "it_lose_atk": ("EFFECT_UPDATE_ATTACK", -(n or 0), None),
            "it_cannot_attack": ("EFFECT_CANNOT_ATTACK", 1, "turn"),
            "it_pierce": ("EFFECT_PIERCE", 1, None),
            "it_indestructible_battle": ("EFFECT_INDESTRUCTABLE_BATTLE", 1, None),
        }[k]
        reset = {
            "opp": "it_reset|RESET_PHASE|PHASE_END|RESET_OPPO_TURN",
            "turn": "it_reset|RESET_PHASE|PHASE_END",
            None: "it_reset",
        }[until]
        # it_reset: a summon procedure registers before the card is on the field, so there is no location check then.
        return (
            f"for tc in it:Iter() do local x=Effect.CreateEffect(tc) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode({code}) "
            f"x:SetProperty(EFFECT_FLAG_CANNOT_DISABLE) x:SetValue({value}) x:SetReset({reset}) tc:RegisterEffect(x) end"
        )
    raise ValueError(
        f'"{k}" only works in a "While you own this relic" or "After a duel" effect'
    )


def _named(block, me, op) -> str:
    """One named card from one place to where "to" says (NAMED_TO). The owner picks the copy when there are several."""
    k, code = block["k"], card_code(block.get("card"))
    to, loc = block.get("to", NAMED_TO[k][0]), NAMED_FROM[k]
    ignoring = "true" if k == "named_from_extra" else "false"
    can, room, hint, move = {
        "hand": (
            "c:IsAbleToHand()",
            "true",
            "HINTMSG_ATOHAND",
            f"Duel.SendtoHand(g,nil,REASON_EFFECT) "
            + ("" if loc == "LOCATION_ONFIELD" else f"Duel.ConfirmCards({op},g)"),
        ),
        "summon": (
            f"c:IsCanBeSpecialSummoned(e,0,{me},{ignoring},{ignoring})",
            (
                f"Duel.GetLocationCountFromEx({me},{me},nil,c)>0"
                if k == "named_from_extra"
                else f"Duel.GetLocationCount({me},LOCATION_MZONE)>0"
            ),
            "HINTMSG_SPSUMMON",
            f"Duel.SpecialSummon(g,0,{me},{me},{ignoring},{ignoring},POS_FACEUP)",
        ),
        "gy": (
            "c:IsAbleToGrave()",
            "true",
            "HINTMSG_TOGRAVE",
            "Duel.SendtoGrave(g,REASON_EFFECT)",
        ),
        "banish": (
            "c:IsAbleToRemove()",
            "true",
            "HINTMSG_REMOVE",
            "Duel.Remove(g,POS_FACEUP,REASON_EFFECT)",
        ),
        "deck": (
            "c:IsAbleToDeck()",
            "true",
            "HINTMSG_TODECK",
            "Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)",
        ),
    }[to]
    # A card in the GY under Necrovalley cannot be taken (aux.NecroValleyFilter), as with any card effect.
    flt = f"function(c) return c:IsCode({code}) and {can} and {room} end"
    if loc == "LOCATION_GRAVE":
        flt = f"aux.NecroValleyFilter({flt})"
    return (
        f"do Duel.Hint(HINT_SELECTMSG,{me},{hint}) local g=Duel.SelectMatchingCard({me},{flt},{me},{loc},0,1,1,nil) "
        f"if #g>0 then {move} end end"
    )


def _event_lines(when, me, op):
    # For a "when" block: (EDOPro event codes to listen to, Lua condition on that event). eg/ep/re/rp are the usual
    # EDOPro event arguments (cards, player, effect, effect's player); `player` is the one whose cards count.
    k, side = when["k"], when.get("side", "you")
    player = me if side == "you" else op
    whose = {
        "you": f"Duel.GetTurnPlayer()=={me}",
        "opponent": f"Duel.GetTurnPlayer()=={op}",
        "each": "true",
    }[when.get("whose", "you")]
    if k == "duel_start":
        return [
            "EVENT_PHASE_START+PHASE_DRAW"
        ], "Duel.GetTurnCount()==1 and not started"
    if k == "turn_start":
        return ["EVENT_PHASE_START+PHASE_DRAW"], whose
    # EVENT_PHASE is raised again and again while the phase lasts: these moments come once a turn (last_turn, set by op).
    if k == "standby":
        return [
            "EVENT_PHASE+PHASE_STANDBY"
        ], f"{whose} and last_turn~=Duel.GetTurnCount()"
    if k == "battle_phase":
        return ["EVENT_PHASE_START+PHASE_BATTLE_START"], whose
    if k == "main_phase":
        return ["EVENT_PHASE_START+PHASE_MAIN1"], whose
    if k == "end_phase":
        return ["EVENT_PHASE+PHASE_END"], f"{whose} and last_turn~=Duel.GetTurnCount()"
    if k == "summon":
        flt = _monster_filter(when.get("monster"))
        return (
            [
                "EVENT_SUMMON_SUCCESS",
                "EVENT_SPSUMMON_SUCCESS",
                "EVENT_FLIP_SUMMON_SUCCESS",
            ],
            f"eg:IsExists(function(c) return c:IsControler({player}) and c:IsFaceup() and {flt} end,1,nil)",
        )
    if k == "normal_summon":
        flt = _monster_filter(when.get("monster"))
        return (
            ["EVENT_SUMMON_SUCCESS"],
            f"eg:IsExists(function(c) return c:IsControler({player}) and c:IsFaceup() and {flt} end,1,nil)",
        )
    if k == "tribute_summon":
        return (
            ["EVENT_SUMMON_SUCCESS"],
            f"eg:IsExists(function(c) return c:IsControler({player}) and c:IsSummonType(SUMMON_TYPE_TRIBUTE) end,1,nil)",
        )
    if k == "flipped":
        return [
            "EVENT_FLIP"
        ], f"eg:IsExists(function(c) return c:IsControler({player}) end,1,nil)"
    if k == "attack_declared":
        return ["EVENT_ATTACK_ANNOUNCE"], f"Duel.GetAttacker():IsControler({player})"
    if k == "damage_step_end":
        return [
            "EVENT_DAMAGE_STEP_END"
        ], f"Duel.GetAttacker() and Duel.GetAttacker():IsControler({player})"
    if k == "battle_damage":
        return ["EVENT_BATTLE_DAMAGE"], f"ep=={op if side == 'you' else me}"
    if k == "battle_destroyed":
        return (
            ["EVENT_BATTLE_DESTROYED"],
            f"eg:IsExists(function(c) return c:IsPreviousControler({player}) end,1,nil)",
        )
    if k == "destroyed":
        return (
            ["EVENT_DESTROYED"],
            f"eg:IsExists(function(c) return c:IsPreviousControler({player}) end,1,nil)",
        )
    if k == "sent_to_gy":
        return [
            "EVENT_TO_GRAVE"
        ], f"eg:IsExists(function(c) return c:IsControler({player}) end,1,nil)"
    if k == "drawn":
        return ["EVENT_DRAW"], f"ep=={player}"
    if k == "damage_taken":
        return ["EVENT_DAMAGE"], f"ep=={me}"
    if k == "opponent_damaged":
        return ["EVENT_DAMAGE"], f"ep=={op}"
    if k == "lp_gained":
        return ["EVENT_RECOVER"], f"ep=={me}"
    if k == "spell_activated":
        return [
            "EVENT_CHAIN_SOLVED"
        ], f"re and re:IsActiveType(TYPE_SPELL) and rp=={player}"
    if k == "trap_activated":
        return [
            "EVENT_CHAIN_SOLVED"
        ], f"re and re:IsActiveType(TYPE_TRAP) and rp=={player}"
    if k == "monster_effect":
        return [
            "EVENT_CHAIN_SOLVED"
        ], f"re and re:IsActiveType(TYPE_MONSTER) and rp=={player}"
    if k in ("special_summon", "fusion_summon", "ritual_summon"):
        kind = {
            "special_summon": _monster_filter(when.get("monster")),
            "fusion_summon": "c:IsSummonType(SUMMON_TYPE_FUSION)",
            "ritual_summon": "c:IsSummonType(SUMMON_TYPE_RITUAL)",
        }[k]
        return (
            ["EVENT_SPSUMMON_SUCCESS"],
            f"eg:IsExists(function(c) return c:IsControler({player}) and {kind} end,1,nil)",
        )
    if k == "card_set":
        return [
            "EVENT_MSET",
            "EVENT_SSET",
        ], f"eg:IsExists(function(c) return c:IsControler({player}) end,1,nil)"
    if k == "banished":
        return (
            ["EVENT_REMOVE"],
            f"eg:IsExists(function(c) return c:IsPreviousControler({player}) end,1,nil)",
        )
    if k == "direct_attack":
        return (
            ["EVENT_ATTACK_ANNOUNCE"],
            f"Duel.GetAttacker():IsControler({player}) and Duel.GetAttackTarget()==nil",
        )
    if k == "attack_targeted":
        return (
            ["EVENT_BE_BATTLE_TARGET"],
            f"Duel.GetAttackTarget() and Duel.GetAttackTarget():IsControler({player})",
        )
    if k == "added_to_hand":
        return (
            ["EVENT_TO_HAND"],
            f"eg:IsExists(function(c) return c:IsControler({player}) and not c:IsReason(REASON_DRAW) end,1,nil)",
        )
    if k == "discarded":
        return (
            ["EVENT_TO_GRAVE"],
            f"eg:IsExists(function(c) return c:IsPreviousControler({player}) and c:IsPreviousLocation(LOCATION_HAND) "
            f"and c:IsReason(REASON_DISCARD) end,1,nil)",
        )
    if k == "tributed":
        return (
            ["EVENT_RELEASE"],
            f"eg:IsExists(function(c) return c:IsPreviousControler({player}) end,1,nil)",
        )
    if k == "leaves_field":
        return (
            ["EVENT_LEAVE_FIELD"],
            f"eg:IsExists(function(c) return c:IsPreviousControler({player}) and c:IsPreviousLocation(LOCATION_MZONE) end,1,nil)",
        )
    if k == "destroys_by_battle":
        # The monster of that side in the battle (attacker or attack target) destroyed the other one.
        flt = _monster_filter(when.get("monster"))
        return (
            ["EVENT_BATTLE_DESTROYED"],
            f"(function() local a,d=Duel.GetAttacker(),Duel.GetAttackTarget() local c=nil "
            f"if a and a:IsControler({player}) then c=a elseif d and d:IsControler({player}) then c=d end if not c then return false end "
            f"return {flt} and eg:IsExists(function(x) return x~=c and x:IsPreviousControler({1 - player}) end,1,nil) end)()",
        )
    raise ValueError(f"unknown trigger {k}")


def check(effects: list):
    """Raises ValueError on a block that does not exist or has a wrong parameter."""
    # (Also rules out blocks that cannot work at a moment, e.g. a shop block in a duel trigger.)
    effects = normalize(effects)
    if not isinstance(effects, list) or not effects:
        raise ValueError('"blocks" needs at least one effect')
    for effect in effects:
        if not isinstance(effect, dict):
            raise ValueError('each effect is {"when", "if", "do"}')
        _check(effect.get("when") or {}, "when")
        for block in effect.get("if", []):
            _check(block, "if")
        if not effect.get("do") and effect["when"].get("k") not in PROCEDURES:
            raise ValueError('each effect needs at least one action in "do"')
        for block in effect.get("do", []):
            _check(block, "do")
        k, action_keys = effect["when"]["k"], {block["k"] for block in effect["do"]}
        if_keys = {block["k"] for block in effect.get("if", [])}
        if if_keys & COSTS and k not in PROCEDURES:
            raise ValueError(
                'costs ("send ... to the GY", "pay ... LP"...) only go with "You can Special Summon"'
            )
        if "redirect_attack" in action_keys and not (
            k == "attack_declared" and effect["when"].get("side") == "opponent"
        ):
            raise ValueError(
                '"change the attack target" needs the moment "When your opponent\'s monster declares an attack"'
            )
        if (
            any(
                block["k"] == "token"
                and "event" in (block.get("atk_from"), block.get("def_from"))
                for block in effect["do"]
            )
            and k not in EVENT_SOURCE_WHENS
        ):
            raise ValueError(
                'a Token with "that monster\'s ATK/DEF" needs a moment with a summoned or attacking monster'
            )
        if "negate_attack" in action_keys and k not in ATTACK_WHENS:
            raise ValueError(
                '"negate the attack" needs a moment with an attack ("When ... declares an attack", "... is targeted for an attack")'
            )
        if (action_keys & IT_ACTIONS or if_keys & IT_CONDITIONS) and k not in IT_WHENS:
            raise ValueError(
                '"it" blocks need a moment with a monster: summoned, attacking or attacked, in a battle, or destroyed, '
                "sent to the GY, banished, Tributed or leaving the field"
            )
        if action_keys & FIELD_IT_ACTIONS and k in GONE_WHENS:
            raise ValueError(
                f'"{sorted(action_keys & FIELD_IT_ACTIONS)[0]}" needs "it" on the field: not after it was destroyed, sent to the GY, banished, Tributed or left the field'
            )
        for block in effect["do"]:
            if (
                block["k"] == "it_move"
                and _choice(block, "dest")
                not in IT_DEST["gone" if k in GONE_WHENS else "field"]
            ):
                raise ValueError(
                    f'"{dict(PARAM_CHOICES["dest"])[_choice(block, "dest")]}" does not work at that moment: '
                    + (
                        "it is no longer on the field"
                        if k in GONE_WHENS
                        else "it is on the field"
                    )
                )
        if "foe_move" in action_keys and k not in FOE_WHENS:
            raise ValueError(
                '"the opposing monster" needs a battle moment (an attack, destroyed by battle, destroys by battle, battle damage)'
            )
        for key, whens in EVENT_AMOUNT.items():
            if key in action_keys and k not in whens:
                raise ValueError(
                    f'"{_fill(CATALOGUE["do"][key]["text"], {"k": key})}" needs one of these moments: {", ".join(sorted(whens))}'
                )
        if if_keys & ROLLS and (
            k == "always" or k in PROCEDURES or k in CAMPAIGN_WHENS
        ):
            raise ValueError(
                'a coin toss or a die roll needs a moment in a duel (not "While you own this relic", "You can Special Summon" or after a duel)'
            )
        if k in PROCEDURES:
            if "chance" in if_keys:
                raise ValueError(
                    '"You can Special Summon" cannot be random: give it "once per turn" or "once per duel"'
                )
            wrong_moment = action_keys & (
                CONTINUOUS_ONLY | CAMPAIGN_ACTIONS | set(PASSIVE_ACTIONS) | STAT_ACTIONS
            )
            if wrong_moment:
                raise ValueError(
                    f'"{sorted(wrong_moment)[0]}" does not work after "You can Special Summon"'
                )
            continue
        if k == "always":
            if action_keys - ALWAYS_ACTIONS:
                raise ValueError(
                    '"While you own this relic" only takes ATK and DEF changes, piercing, battle damage and shop blocks'
                )
            if action_keys & set(PASSIVE_ACTIONS) and effect.get("if"):
                raise ValueError(
                    'shop and after-victory blocks ("shop prices are lower"...) always apply: they take no condition'
                )
            if any(block["k"] in LIMITS for block in effect.get("if", [])):
                raise ValueError(
                    '"While you own this relic" cannot be once per turn, once per duel or random'
                )
        elif k in CAMPAIGN_WHENS:
            if action_keys - CAMPAIGN_ACTIONS:
                raise ValueError(
                    "effects outside duels (after a duel, in the shop) only take coins, LP and shop reroll blocks"
                )
            if any(block["k"] != "chance" for block in effect.get("if", [])):
                raise ValueError(
                    "effects outside duels (after a duel, in the shop) only take a chance condition"
                )
        else:
            # Discord Dec 15 (Lunabell's "Ancient Gears" mod): the raw key ("extra_normal_summon") said nothing to a modder.
            # An always-on block names itself and says how to use it: with no "when" block, while you own the relic.
            wrong_moment = action_keys & (CONTINUOUS_ONLY - MOMENT_TOO)
            if wrong_moment:
                block = next(
                    block
                    for block in effect["do"]
                    if block["k"] == sorted(wrong_moment)[0]
                )
                raise ValueError(
                    f'"{_fill(CATALOGUE["do"][block["k"]]["text"], block)}" is always active, so it cannot follow '
                    f'"{_fill(CATALOGUE["when"][k]["text"], effect["when"])}": take the "when" block away (the effect then '
                    "applies while you own the relic), or write this effect in Lua"
                )
            wrong_moment = action_keys & (CAMPAIGN_ACTIONS | set(PASSIVE_ACTIONS))
            if wrong_moment:
                raise ValueError(
                    f'"{sorted(wrong_moment)[0]}" does not work at that moment'
                )


def _always(b, conds, me, op) -> str:
    # Lua for one lasting action: a global field effect that stays registered for the whole duel while the conditions hold.
    k = b["k"]
    cond = f"e:SetCondition(function() return {' and '.join(conds) or 'true'} end) "
    flt = _monster_filter(b.get("monster"))
    if k in STATS:
        code, sign, whose, filtered = STATS[k]
        target_range = "LOCATION_MZONE,0" if whose == "me" else "0,LOCATION_MZONE"
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode({code}) e:SetTargetRange({target_range}) "
            f"e:SetTarget(function(e,c) return {flt if filtered else 'true'} end) {cond}"
            f"e:SetValue({sign * b['n']}) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "pierce":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_PIERCE) "
            f"e:SetTargetRange(LOCATION_MZONE,0) e:SetTarget(function(e,c) return {flt} end) {cond}Duel.RegisterEffect(e,{me}) end"
        )
    if k == "halve_battle_damage":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CHANGE_BATTLE_DAMAGE) "
            f"e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0) {cond}e:SetValue(HALF_DAMAGE) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "no_battle_damage":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_AVOID_BATTLE_DAMAGE) "
            f"e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0) {cond}e:SetValue(1) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "double_battle_damage":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CHANGE_BATTLE_DAMAGE) "
            f"e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(0,1) {cond}e:SetValue(DOUBLE_DAMAGE) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "no_effect_damage":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CHANGE_DAMAGE) "
            f"e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0) {cond}"
            f"e:SetValue(function(e,re,val,r) if r&REASON_EFFECT~=0 then return 0 end return val end) Duel.RegisterEffect(e,{me}) "
            f"local e2=e:Clone() e2:SetCode(EFFECT_NO_EFFECT_DAMAGE) e2:SetValue(1) Duel.RegisterEffect(e2,{me}) end"
        )
    if k == "cannot_be_targeted":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CANNOT_BE_EFFECT_TARGET) e:SetTargetRange(LOCATION_MZONE,0) "
            f"e:SetTarget(function(e,c) return {flt} end) {cond}e:SetValue(function(e,re,rp) return rp=={op} end) Duel.RegisterEffect(e,{me}) end"
        )
    if k in PER_ACTIONS:
        count = COUNT_LUA[_choice(b, "count")].format(me=me, op=op)
        target_range, flt2, sign = (
            ("LOCATION_MZONE,0", flt, 1)
            if k == "boost_atk_per"
            else ("0,LOCATION_MZONE", "true", -1)
        )
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_UPDATE_ATTACK) e:SetTargetRange({target_range}) "
            f"e:SetTarget(function(e,c) return {flt2} end) {cond}e:SetValue(function() return {sign}*{b['n']}*{count} end) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "double_battle_damage_taken":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CHANGE_BATTLE_DAMAGE) "
            f"e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0) {cond}e:SetValue(DOUBLE_DAMAGE) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "double_effect_damage":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CHANGE_DAMAGE) "
            f"e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(0,1) {cond}"
            f"e:SetValue(function(e,re,val,r) if r&REASON_EFFECT~=0 then return val*2 end return val end) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "indestructible_spell_trap":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_INDESTRUCTABLE_EFFECT) "
            f"e:SetTargetRange(LOCATION_SZONE|LOCATION_FZONE,0) e:SetTarget(function(e,c) return c:IsType(TYPE_SPELL+TYPE_TRAP) end) {cond}"
            f"e:SetValue(function(e,re,rp) return rp=={op} end) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "indestructible_once":
        # No count limit: the core counts each monster on its own, once per turn (Discord Dec 19 #52).
        reason = {"battle": "REASON_BATTLE", "effect": "REASON_EFFECT"}.get(
            b.get("indes"), "REASON_BATTLE|REASON_EFFECT"
        )
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_INDESTRUCTABLE_COUNT) e:SetTargetRange(LOCATION_MZONE,0) "
            f"e:SetTarget(function(e,c) return {flt} end) {cond}e:SetValue(function(e,re,r,rp) return r&({reason})~=0 end) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "extra_attacks_n":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_EXTRA_ATTACK) e:SetTargetRange(LOCATION_MZONE,0) "
            f"e:SetTarget(function(e,c) return {flt} end) {cond}e:SetValue({b['n'] - 1}) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "extra_draw":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_DRAW_COUNT) "
            f"e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0) {cond}e:SetValue({1 + b['n']}) Duel.RegisterEffect(e,{me}) end"
        )
    single = {
        "extra_attack": "EFFECT_EXTRA_ATTACK",
        "indestructible_battle": "EFFECT_INDESTRUCTABLE_BATTLE",
        "indestructible_effect": "EFFECT_INDESTRUCTABLE_EFFECT",
        "direct_attack_all": "EFFECT_DIRECT_ATTACK",
    }
    if k in single:
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode({single[k]}) e:SetTargetRange(LOCATION_MZONE,0) "
            f"e:SetTarget(function(e,c) return {flt} end) {cond}e:SetValue(1) Duel.RegisterEffect(e,{me}) end"
        )
    if k == "extra_normal_summon":
        return (
            f"do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_EXTRA_SUMMON_COUNT) "
            f"e:SetTargetRange(LOCATION_HAND+LOCATION_MZONE,0) e:SetTarget(function(e,c) return {flt} end) {cond}Duel.RegisterEffect(e,{me}) end"
        )
    raise ValueError(f"unknown continuous action {k}")


def lua(effects, owner=0):
    """The Lua (the game's own code, written from the blocks), run in every duel for `owner` (0: the player, 1: the
    opponent, for Challenge Levels). Effects at campaign moments have none (campaign_effects).
    """
    check(effects)
    effects = normalize(effects)
    me, op = owner, 1 - owner
    out = []
    for effect in effects:
        if effect["when"]["k"] in CAMPAIGN_WHENS:
            continue
        conditions = [
            condition
            for condition in (
                _condition(block, me, op)
                for block in effect.get("if", [])
                if block["k"] not in IT_CONDITIONS
            )
            if condition
        ]
        # Conditions on "it" look at the moment's monster (_it_group).
        it_conds = [
            _it_condition(block)
            for block in effect.get("if", [])
            if block["k"] in IT_CONDITIONS
        ]
        if it_conds:
            conditions.append(
                f"(function() local it={_it_group(effect['when'], me, op)} return {' and '.join(it_conds)} end)()"
            )
        chance = next(
            (block["n"] for block in effect.get("if", []) if block["k"] == "chance"),
            None,
        )
        # A coin toss or a die roll, after the picture (and the question): the actions only on heads / a high roll.
        toss = "".join(
            (
                f"if Duel.TossCoin({me},1)~=COIN_HEADS then return end "
                if block["k"] == "coin_heads"
                else f"if Duel.TossDice({me},1)<{block['n']} then return end "
            )
            for block in effect.get("if", [])
            if block["k"] in ROLLS
        )
        if effect["when"]["k"] == "always":
            out.extend(
                _always(block, conditions, me, op)
                for block in effect["do"]
                if block["k"] not in PASSIVE_ACTIONS
            )
            continue
        if effect["when"]["k"] in PROCEDURES:
            out.append(_procedure(effect, me, op))
            continue
        events, trigger = _event_lines(effect["when"], me, op)
        cond = " and ".join([trigger] + conditions)
        actions = " ".join(_action(block, me, op) for block in effect["do"])
        if any(
            block["k"] in IT_ACTIONS or block["k"] == "foe_move"
            for block in effect["do"]
        ):
            player = me if effect["when"].get("side", "you") == "you" else op
            actions = f"local it={_it_group(effect['when'], me, op)} local it_side={player} local it_reset=RESET_EVENT|RESETS_STANDARD {actions}"
        roll = (
            f"if Duel.GetRandomNumber(1,100)>{chance} then return end "
            if chance
            else ""
        )
        # User, Dec 12: a mod relic that triggers always shows its picture, as many of the game's relics do (Relic.Show:
        # relic_block gives it; a Challenge Level or a curse made of these blocks has none). "If you choose to" asks
        # its owner after the picture; a "no" does not count as a use.
        show = "if Relic then Relic.Show() Relic.Flash() end "
        # Discord Dec 19 #13 (Pure Chaos): a "no" returned before last_turn was set, and the Standby and End Phase moments
        # come again and again while the phase lasts (EVENT_PHASE), so the question came back until the player said yes.
        # A "no" (or nothing the action could do, _ask_possible) now ends that moment for the turn (declined); it is still
        # not a use, so "once per Duel" asks again next turn, as the official "You can" rules allow.
        asks = any(block["k"] == "you_choose" for block in effect.get("if", []))
        possible = (
            [
                player
                for player in (_ask_possible(block, me, op) for block in effect["do"])
                if player
            ]
            if asks
            else []
        )
        skip = (
            f'if not ({" and ".join(possible)}) then declined=Duel.GetTurnCount() return end '
            if possible
            else ""
        )
        ask = (
            f"if not Duel.SelectYesNo({me},94) then declined=Duel.GetTurnCount() return end "
            if asks
            else ""
        )
        if asks and effect["when"]["k"] in ("standby", "end_phase"):
            cond = f"declined~=Duel.GetTurnCount() and {cond}"
        # At most USES_PER_TURN times a turn: "When you draw: draw 1" or "When a card is sent to the GY: mill 1" would
        # otherwise feed itself until the duel runs out of memory.
        # "busy": an effect never triggers itself from inside its own action ("When your opponent draws: they draw 1"
        # made the duel engine stop with a recursive event).
        body = (
            f"local used,started,last_turn,uses,use_turn,busy,declined=false,false,-1,0,-1,false,-1 "
            f"local function cond(e,tp,eg,ep,ev,re,r,rp) if busy or (use_turn==Duel.GetTurnCount() and uses>={USES_PER_TURN}) then return false end return {cond} end "
            f"local function op(e,tp,eg,ep,ev,re,r,rp) started=true "
            + (f"{skip}{roll}{show}{ask}" if ask else "")
            + f"used=true last_turn=Duel.GetTurnCount() "
            f"if use_turn~=last_turn then use_turn,uses=last_turn,0 end uses=uses+1 {'' if ask else roll + show}{toss}busy=true {actions} busy=false end "
        )
        regs = " ".join(
            f"local e{i}=Effect.GlobalEffect() e{i}:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS) "
            f"e{i}:SetCode({code}) e{i}:SetCondition(cond) e{i}:SetOperation(op) Duel.RegisterEffect(e{i},{me})"
            for i, code in enumerate(events)
        )
        out.append(f"do {body}{regs} {_forecast(effect, me, op)}end")
    # Card blocks run in the game's card library (Randomizer.RelicAct / RelicState).
    if any(
        _is_card(block)
        for effect in effects
        for block in effect.get("if", []) + effect.get("do", [])
    ):
        out.insert(0, 'if not Randomizer then Duel.LoadScript("randomizer.lua") end')
    return "\n".join(out)


# How a card not on the field yet would be Summoned (engine.js relicForecast's "how"), per Summon moment.
FORECAST_HOW = {
    "summon": None,
    "normal_summon": ("normal", "tribute"),
    "tribute_summon": ("tribute",),
    "special_summon": ("special", "fusion", "ritual"),
    "fusion_summon": ("fusion",),
    "ritual_summon": ("ritual",),
    "flipped": ("flip",),
}
FORECAST_STATS = {"it_gain_atk": (1, 0), "it_lose_atk": (-1, 0), "it_gain_def": (0, 1)}


def _forecast(e, me, op) -> str:
    """Lua: Relic.Forecast for "When your ... monster is Summoned: it gains N ATK/DEF" (the hand's "On the field" stats,
    user Dec 14: these work with blocks, no code), inside the effect's own do-block so its once-per-turn/duel state counts.
    Only certain boosts: none behind a chance, coin or die, or a card condition."""
    k, ifs = e["when"]["k"], e.get("if", [])
    stats = [
        (FORECAST_STATS[b["k"]], b.get("n") or 0)
        for b in e["do"]
        if b["k"] in FORECAST_STATS
    ]
    if (
        k not in FORECAST_HOW
        or e["when"].get("side", "you") != "you"
        or not stats
        or any(b["k"] == "chance" or b["k"] in ROLLS or _is_card(b) for b in ifs)
    ):
        return ""
    atk, df = sum(s[0] * n for s, n in stats), sum(s[1] * n for s, n in stats)
    how = FORECAST_HOW[k]
    checks = (
        [] if how is None else ["(" + " or ".join(f'how=="{h}"' for h in how) + ")"]
    )
    if k in ("summon", "normal_summon", "special_summon"):
        checks.append(_monster_filter(e["when"].get("monster")))
    checks += [
        c
        for c in (_condition(b, me, op) for b in ifs if b["k"] not in IT_CONDITIONS)
        if c
    ]
    checks += [_it_condition(b) for b in ifs if b["k"] in IT_CONDITIONS]
    checks.append(f"not (use_turn==Duel.GetTurnCount() and uses>={USES_PER_TURN})")
    return (
        "local F=Relic and Relic.Forecast or Curse and Curse.Forecast if F then F(function(c,how) local it=Group.FromCards(c) "
        f"if {' and '.join(checks)} then return {atk},{df} end end) end "
    )


# Each cost: (candidates filter on x, where, how it is paid). The summoned card c is never a cost.
def _cost(b):
    k, n = b["k"], b.get("n", 1)
    flt = _monster_filter(b.get("monster")).replace("c:", "x:")
    if k in ("cost_send", "cost_send_monster"):
        what = (
            f"x:IsCode({card_code(b['card'])})"
            if k == "cost_send"
            else f"x:IsMonster() and {flt}"
        )
        return (
            f"{what} and (x:IsLocation(LOCATION_HAND) or x:IsFaceup()) and x:IsAbleToGraveAsCost()",
            FROM_FIELD[b.get("from_field", "hand_field")][1],
            "Duel.SendtoGrave(g,REASON_COST)",
            "HINTMSG_TOGRAVE",
            n,
        )
    if k == "cost_tribute":
        return (
            f"{flt} and x:IsReleasable()",
            "LOCATION_MZONE",
            "Duel.Release(g,REASON_COST)",
            "HINTMSG_RELEASE",
            n,
        )
    if k == "cost_discard":
        return (
            "x:IsDiscardable(REASON_COST)",
            "LOCATION_HAND",
            "Duel.SendtoGrave(g,REASON_COST|REASON_DISCARD)",
            "HINTMSG_DISCARD",
            n,
        )
    if k == "cost_banish_gy":
        return (
            f"x:IsMonster() and {flt} and x:IsAbleToRemoveAsCost()",
            "LOCATION_GRAVE",
            "Duel.Remove(g,POS_FACEUP,REASON_COST)",
            "HINTMSG_REMOVE",
            n,
        )
    raise ValueError(k)


def _procedure(e, me, op) -> str:
    """A summon procedure (EFFECT_SPSUMMON_PROC) on each copy of the card, as approved_relic_effects.summon_proc does
    for Blue-Eyes Radiance: offered from the hand or Deck like any Special Summon, its costs chosen in the target and paid
    in the operation. With no free Monster Zone, a cost that can take a monster from the field takes one there first.
    """
    when, ifs = e["when"], e.get("if", [])
    code, where = card_code(when["card"]), FROM[when.get("from", "hand")][1]
    ignoring = when["k"] == "summon_procedure_ignoring"
    conds = [
        c for c in (_condition(b, me, op) for b in ifs if b["k"] not in COSTS) if c
    ]
    costs = [_cost(b) for b in ifs if b["k"] in COSTS and b["k"] != "cost_lp"]
    lp_cost = sum(b["n"] for b in ifs if b["k"] == "cost_lp")
    lines = [
        f"local function f{i}(x,c) return x~=c and {cost_filter} end"
        for i, (cost_filter, *_) in enumerate(costs)
    ]
    enough = " and ".join(
        [
            f"D.IsExistingMatchingCard(f{i},tp,{location},0,{count},nil,c)"
            for i, (_, location, _, _, count) in enumerate(costs)
        ]
        + ([f"D.CheckLPCost(tp,{lp_cost})"] if lp_cost else [])
        + ["true"]
    )
    # A free Monster Zone, or a cost that can free one (a monster of ours on the field it takes).
    frees = (
        " or ".join(
            f"D.IsExistingMatchingCard(function(x) return f{i}(x,c) and x:IsLocation(LOCATION_MZONE) end,tp,LOCATION_MZONE,0,1,nil)"
            for i, (_, location, *_x) in enumerate(costs)
            if "MZONE" in location
        )
        or "false"
    )
    pick = []
    for i, (_, location, _, hint, count) in enumerate(costs):
        field = "MZONE" in location
        pick.append(
            f"do local g=D.GetMatchingGroup(function(x) return f{i}(x,c) and not taken:IsContains(x) end,tp,{location},0,nil) local s=Group.CreateGroup() "
            + (
                f"if zone<=0 then local f=g:Filter(Card.IsLocation,nil,LOCATION_MZONE) if #f>0 then D.Hint(HINT_SELECTMSG,tp,{hint}) local one=f:Select(tp,1,1,true,nil) "
                f"if not one or #one==0 then return false end s:Merge(one) zone=1 end end "
                if field
                else ""
            )
            + f"if #s<{count} then D.Hint(HINT_SELECTMSG,tp,{hint}) local rest=g:Filter(function(x) return not s:IsContains(x) end,nil):Select(tp,{count}-#s,{count}-#s,true,nil) "
            f"if not rest or #rest==0 then return false end s:Merge(rest) end if #s~={count} then return false end "
            f"s:KeepAlive() parts[{i + 1}]=s taken:Merge(s) end"
        )
    pay = " ".join(
        f"do local g=parts[{i + 1}] if g then {how} g:DeleteGroup() end end"
        for i, (_, _, how, _, _) in enumerate(costs)
    )
    after = " ".join(_action(b, me, op) for b in e.get("do", []))
    can = "true" if ignoring else "c:IsCanBeSpecialSummoned(e,0,tp,false,false)"
    cond = " and ".join(conds) or "true"
    return (
        f"do local D=(_G and _G.Duel) or Duel local used,last_turn,parts=false,-1,{{}} {' '.join(lines)} "
        f"local given={{}} local function give() for c in D.GetMatchingGroup(function(c) return c:GetOriginalCode()=={code} or c:IsCode({code}) end,{me},"
        f"LOCATION_HAND|LOCATION_DECK|LOCATION_GRAVE|LOCATION_REMOVED,0,nil):Iter() do if not given[c] then given[c]=true "
        f"local e=Effect.CreateEffect(c) e:SetDescription(1104) e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_SPSUMMON_PROC) "
        f"e:SetProperty(EFFECT_FLAG_UNCOPYABLE) e:SetRange({where}) "
        f"e:SetCondition(function(e,c) if c==nil then return true end local tp=c:GetControler() if tp~={me} then return false end "
        f"return {cond} and {can} and {enough} and (D.GetLocationCount(tp,LOCATION_MZONE)>0 or {frees}) end) "
        f"e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk,c) parts={{}} local taken=Group.CreateGroup() local zone=D.GetLocationCount(tp,LOCATION_MZONE) "
        f"{' '.join(pick)} taken:KeepAlive() e:SetLabelObject(taken) return true end) "
        f"e:SetOperation(function(e,tp,eg,ep,ev,re,r,rp,c) local taken=e:GetLabelObject() if taken then taken:DeleteGroup() e:SetLabelObject(nil) end "
        f"used=true last_turn=Duel.GetTurnCount() if Relic then Relic.Show() end --[[relic-hint]] {f'Duel.PayLPCost(tp,{lp_cost}) ' if lp_cost else ''}{pay} parts={{}} "
        f"local it=Group.FromCards(c) local it_reset=RESET_EVENT|(RESETS_STANDARD&~RESET_TOFIELD) {after} end) "
        f"c:RegisterEffect(e) end end end give() "
        f"local again=Effect.GlobalEffect() again:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) again:SetCode(EVENT_PHASE_START|PHASE_DRAW) "
        f"again:SetOperation(function() give() end) Duel.RegisterEffect(again,{me}) end"
    )


def passives(effects):
    """{effect kind: amount} of a relic's run-wide shop blocks (campaign_expansion.amount adds them)."""
    out = {}
    for effect in normalize(effects or []):
        if effect["when"]["k"] == "always":
            for block in effect.get("do", []):
                if block["k"] in PASSIVE_ACTIONS:
                    out[PASSIVE_ACTIONS[block["k"]]] = out.get(
                        PASSIVE_ACTIONS[block["k"]], 0
                    ) + int(block["n"])
    return out


def campaign_effects(effects, when):
    """The effects at a moment outside duels (CAMPAIGN_WHENS), for mod_hooks.py."""
    return [
        effect for effect in normalize(effects or []) if effect["when"]["k"] == when
    ]


def apply_campaign(effects, when, run: Run, rng: Rng) -> None:
    """Coins and healing of a relic's effects outside duels (mod_hooks.relic_moment)."""
    for effect in campaign_effects(effects, when):
        chance = next(
            (block["n"] for block in effect.get("if", []) if block["k"] == "chance"),
            None,
        )
        if chance is not None and rng.random() * 100 >= chance:
            continue
        for block in effect["do"]:
            if block["k"] == "gain_coins":
                run["gold"] = int(run.get("gold", 0)) + block["n"]
            elif block["k"] == "lose_coins":
                run["gold"] = max(0, int(run.get("gold", 0)) - block["n"])
            elif block["k"] == "heal_run":
                run["lp"] = int(run.get("lp", 0)) + block["n"]
            elif block["k"] == "gain_coins_percent":
                run["gold"] = (
                    int(run.get("gold", 0))
                    + int(run.get("gold", 0)) * block["n"] // 100
                )
            elif block["k"] == "lose_lp_run":
                run["lp"] = max(1, int(run.get("lp", 0)) - block["n"])
            elif block["k"] == "reset_reroll":
                run["shop_rerolls"] = 0


def catalogue():
    """For the Mod Maker: every block with its text and parameters, and where each kind of block may go."""

    def params(k, spec):
        out = {}
        for key, kind in spec["params"].items():
            out[key] = (
                dict(kind="number", min=kind[1], max=kind[2])
                if isinstance(kind, tuple)
                else dict(kind=kind)
            )
            if kind == "to":
                out[key]["options"] = [[TO_LABELS[t], t] for t in NAMED_TO[k]]
            elif kind == "choice":
                out[key]["options"] = [
                    [label, value] for value, label in PARAM_CHOICES[key]
                ]
        return out

    # The card blocks a relic can use (data/relic-card-blocks.json): the Maker offers them under "Card actions" and
    # "Card conditions" and saves them as "c:<key>".
    def token_params():
        out = {}
        for key, kind in TOKEN_PARAMS.items():
            if isinstance(kind, tuple):
                out[key] = dict(kind="number", min=kind[1], max=kind[2])
            elif kind == "choice":
                out[key] = dict(
                    kind="choice",
                    options=[[label, value] for value, label in TOKEN_CHOICES[key]],
                )
            else:
                out[key] = dict(kind=kind)
        return out

    blocks_out = {
        part: [
            dict(
                key=k,
                text=v["text"],
                params=token_params() if k == "token" else params(k, v),
            )
            for k, v in blocks.items()
        ]
        for part, blocks in CATALOGUE.items()
    }
    return blocks_out | dict(
        cardActs=sorted(card_blocks()["do"]),
        cardConds=sorted(card_blocks()["if"]),
        procedures=sorted(PROCEDURES),
        races=sorted(RACE_CONST),
        attributes=ATTRIBUTES,
        kinds=[[name, key] for key, (name, _) in MONSTER_KINDS.items()],
        rolls=sorted(ROLLS),
        # The moments with an "it" (the Maker's Check page), those after it left the field, and the blocks that need it there.
        itWhens=sorted(IT_WHENS),
        goneWhens=sorted(GONE_WHENS),
        fieldIt=sorted(FIELD_IT_ACTIONS),
        archetypes=sorted(_game_archetypes(), key=str.lower),
        always=sorted(ALWAYS_ACTIONS),
        campaignWhens=sorted(CAMPAIGN_WHENS),
        campaignActions=sorted(CAMPAIGN_ACTIONS),
        continuousOnly=sorted(CONTINUOUS_ONLY - MOMENT_TOO),
        passive=sorted(PASSIVE_ACTIONS),
    )
