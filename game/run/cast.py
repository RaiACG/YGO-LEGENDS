"""Which duelists a run meets: the main cast of the show (user, 2026-12-25: "slim the characters down, there is a lot of
dumb looking ones and unimportant ones"). The others, among them hundreds of players' own entries under their nicknames,
keep their numbers, which saved runs and statistics use, but nobody meets or picks them any more.
"""

# Numbers in content.CHARACTERS. A few duelists have one as a playable duelist and one as an opponent.
MAIN_CAST = frozenset(
    {
        0,  # Yami Yugi
        1,  # Seto Kaiba
        2,  # Joey Wheeler
        3,  # Mai Valentine
        4,  # Bandit Keith
        6,  # Yami Bakura
        7,  # Maximillion Pegasus
        8,  # Rex Raptor
        10,  # Weevil Underwood
        11,  # Yami Marik
        12,  # Tristan Taylor
        13,  # Yugi Muto
        14,  # Ishizu Ishtar
        15,  # Odion
        16,  # Espa Roba
        17,  # Arkana
        18,  # Mako Tsunami
        19,  # Duke Devlin
        20,  # Noah Kaiba
        21,  # Paradox Brothers
        22,  # Tea Gardner
        23,  # Solomon Muto
        24,  # Mokuba Kaiba
        25,  # Rebecca Hawkins
        26,  # Serenity Wheeler
        27,  # Marik Ishtar
        28,  # Rebecca Hawkins
        29,  # Serenity Wheeler
        30,  # Marik Ishtar
        31,  # Anubis
        32,  # Shadi
        34,  # Dartz
        35,  # Rafael
        36,  # Ryou Bakura
        49,  # Valon
        50,  # Alister
        59,  # Zorc Necrophades
        61,  # Mahad
        76,  # Siegfried von Schroeder
        78,  # Kisara
        83,  # Mokuba Kaiba
        89,  # Duke Devlin
        145,  # Rebecca Hawkins
        146,  # Anubis
        213,  # Ryou Bakura
    }
)
# This game's own duelists have the numbers below this one; a mod's come after them, and the mod decides about those.
OWN_DUELISTS = 333


def appears(index: int) -> bool:
    """Whether a run may offer duelist `index`, to play or to meet."""
    return index in MAIN_CAST or index >= OWN_DUELISTS
