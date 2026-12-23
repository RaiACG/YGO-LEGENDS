"""Which relics change monster stats, read from what each relic's Lua does (user, 2026-12-22: "make the game work out by
itself which relics change monster stats ... including relics from players' mods, with no hand-written list per relic").

Every relic, the game's and mods' alike, ends up as Lua in the duel (passives.script). This reads that Lua without running
it: each effect the relic registers with a stat code (EFFECT_UPDATE_ATTACK/DEFENSE, EFFECT_SET_ATTACK..., EFFECT_UPDATE_
LEVEL...) becomes one entry with what it changes, by how much and on which monsters:

  {"stat": "atk"|"def"|"level", "op": "add"|"set"|"final", "value": 500 or null,
   "when": <condition on the monster> or null (every monster), "side": "own"|"opp", "varies": true?}

"when" is a small tree the deck builder evaluates on a card (feedback-ui.js relicStatEffects): ["and", a, b], ["or", a, b],
["not", a], ["race", mask], ["attr", mask], ["type", mask], ["lvl>=", n], ["lvl<=", n], ["lvl=", n], ["set", code],
["code", [codes]], true / false, or ["?"] for anything only the duel can answer. "varies" marks an effect the duel
decides: a condition (LP, cards on the field, whose turn), a value worked out by a function, a boost given at Summon time
(an effect registered inside another effect's function) or a Relic.Forecast. The deck builder then says the stat varies
rather than show a wrong number; the duel itself asks the core (engine.js relicStats, every relic's effects tagged).

Nothing here runs in a duel: the game's relics are read once by tools/build_android.py (content.json artifactInfo.stats),
mods' relics once per mod load (mod_hooks.relic_ui). Results are cached by the Lua text, so a changed relic is read again.
"""

import hashlib
import re

from game_types import Card, Run

RACE = dict(
    WARRIOR=0x1,
    SPELLCASTER=0x2,
    FAIRY=0x4,
    FIEND=0x8,
    ZOMBIE=0x10,
    MACHINE=0x20,
    AQUA=0x40,
    PYRO=0x80,
    ROCK=0x100,
    WINGEDBEAST=0x200,
    PLANT=0x400,
    INSECT=0x800,
    THUNDER=0x1000,
    DRAGON=0x2000,
    BEAST=0x4000,
    BEASTWARRIOR=0x8000,
    DINOSAUR=0x10000,
    FISH=0x20000,
    SEASERPENT=0x40000,
    REPTILE=0x80000,
    PSYCHIC=0x100000,
    DIVINE=0x200000,
    CREATORGOD=0x400000,
    WYRM=0x800000,
    CYBERSE=0x1000000,
    ILLUSION=0x2000000,
    ALL=0x3FFFFFF,
)
ATTRIBUTE = dict(
    EARTH=0x1,
    WATER=0x2,
    FIRE=0x4,
    WIND=0x8,
    LIGHT=0x10,
    DARK=0x20,
    DIVINE=0x40,
    ALL=0x7F,
)
TYPE = dict(
    MONSTER=0x1,
    SPELL=0x2,
    TRAP=0x4,
    NORMAL=0x10,
    EFFECT=0x20,
    FUSION=0x40,
    RITUAL=0x80,
    TRAPMONSTER=0x100,
    SPIRIT=0x200,
    UNION=0x400,
    GEMINI=0x800,
    TUNER=0x1000,
    SYNCHRO=0x2000,
    TOKEN=0x4000,
    FLIP=0x200000,
    TOON=0x400000,
    XYZ=0x800000,
    PENDULUM=0x1000000,
    LINK=0x4000000,
    EXTRA=0x40 | 0x2000 | 0x800000 | 0x4000000,
)
LOCATION = dict(
    HAND=0x2,
    MZONE=0x4,
    SZONE=0x8,
    GRAVE=0x10,
    REMOVED=0x20,
    EXTRA=0x40,
    ONFIELD=0xC,
    DECK=0x1,
    FZONE=0x100,
    PZONE=0x200,
)
# Stat codes: what each changes and how.
STATS = {
    "EFFECT_UPDATE_ATTACK": ("atk", "add"),
    "EFFECT_UPDATE_DEFENSE": ("def", "add"),
    "EFFECT_SET_ATTACK": ("atk", "set"),
    "EFFECT_SET_DEFENSE": ("def", "set"),
    "EFFECT_SET_BASE_ATTACK": ("atk", "set"),
    "EFFECT_SET_BASE_DEFENSE": ("def", "set"),
    "EFFECT_SET_ATTACK_FINAL": ("atk", "final"),
    "EFFECT_SET_DEFENSE_FINAL": ("def", "final"),
    "EFFECT_UPDATE_LEVEL": ("level", "add"),
    "EFFECT_CHANGE_LEVEL": ("level", "set"),
    "EFFECT_CHANGE_LEVEL_FINAL": ("level", "final"),
}
UNKNOWN = ["?"]


def _strip_comments(src):
    """Lua without comments; strings are kept whole (a "--" inside a string is not a comment)."""
    out, i, n = [], 0, len(src)
    while i < n:
        ch = src[i]
        if ch in "\"'":
            j = i + 1
            while j < n and src[j] != ch:
                j += 2 if src[j] == "\\" else 1
            out.append(src[i : j + 1])
            i = j + 1
        elif src.startswith("--[[", i) or src.startswith("--[=[", i):
            close = "]]" if src.startswith("--[[", i) else "]=]"
            j = src.find(close, i)
            i = n if j < 0 else j + len(close)
            out.append(" ")
        elif src.startswith("--", i):
            j = src.find("\n", i)
            i = n if j < 0 else j
        elif src.startswith("[[", i):
            j = src.find("]]", i)
            j = n if j < 0 else j + 2
            out.append(src[i:j])
            i = j
        else:
            out.append(ch)
            i += 1
    return "".join(out)


_WORD = re.compile(r"[A-Za-z_]\w*")


def _function_depth(src):
    """depth[i]: how many `function` bodies position i is inside (0 = runs when the relic's Lua is loaded)."""
    depth = [0] * (len(src) + 1)
    stack, i, n = [], 0, len(src)
    while i < n:
        ch = src[i]
        if ch in "\"'":
            j = i + 1
            while j < n and src[j] != ch:
                j += 2 if src[j] == "\\" else 1
            for k in range(i, min(j + 1, n)):
                depth[k] = stack.count("function")
            i = j + 1
            continue
        m = (
            _WORD.match(src, i)
            if (ch.isalpha() or ch == "_")
            and (i == 0 or not (src[i - 1].isalnum() or src[i - 1] in "_.:"))
            else None
        )
        if m:
            w = m.group(0)
            if w in ("function", "do", "if", "repeat"):
                stack.append(w)
            elif w in ("end", "until") and stack:
                stack.pop()
            d = stack.count("function")
            for k in range(i, m.end()):
                depth[k] = d
            i = m.end()
            continue
        if ch.isalnum() or ch == "_":
            m = re.compile(r"\w+").match(src, i)
            for k in range(i, m.end()):
                depth[k] = stack.count("function")
            i = m.end()
            continue
        depth[i] = stack.count("function")
        i += 1
    # `while x do` / `for ... do` open with "do" only, and a "do" right after them was counted once: fine.
    return depth


def _args(src, start):
    """The text between the parenthesis at `start` and its match (strings skipped), and the index after it."""
    depth, i, n = 0, start, len(src)
    while i < n:
        ch = src[i]
        if ch in "\"'":
            j = i + 1
            while j < n and src[j] != ch:
                j += 2 if src[j] == "\\" else 1
            i = j + 1
            continue
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
            if depth == 0:
                return src[start + 1 : i], i + 1
        i += 1
    return src[start + 1 :], n


def _split_args(text):
    out, depth, cur, i = [], 0, [], 0
    while i < len(text):
        ch = text[i]
        if ch in "\"'":
            j = i + 1
            while j < len(text) and text[j] != ch:
                j += 2 if text[j] == "\\" else 1
            cur.append(text[i : j + 1])
            i = j + 1
            continue
        if ch in "({[":
            depth += 1
        elif ch in ")}]":
            depth -= 1
        if ch == "," and depth == 0:
            out.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
        i += 1
    if "".join(cur).strip():
        out.append("".join(cur).strip())
    return out


def _const(text, table, prefix):
    """A mask written with constants (RACE_WARRIOR|RACE_BEAST, 0x4, ATTRIBUTE_ALL-ATTRIBUTE_DARK...), or None."""
    text = text.strip().replace("+", "|")
    if not text:
        return None
    mask = 0
    for part in text.split("|"):
        part = part.strip().strip("()")
        if re.fullmatch(r"0x[0-9a-fA-F]+|\d+", part):
            mask |= int(part, 0)
        elif part.startswith(prefix) and part[len(prefix) :] in table:
            mask |= table[part[len(prefix) :]]
        else:
            return None
    return mask


def _number(text):
    """An integer value (500, -300, 2*400, -(100)), or None for anything the duel works out."""
    text = text.strip()
    if not re.fullmatch(r"[-+*/()\s\d]+", text) or not re.search(r"\d", text):
        return None
    try:
        v = eval(
            text, {"__builtins__": {}}, {}
        )  # digits and + - * / ( ) only (checked above)
    except Exception:
        return None
    return int(v) if isinstance(v, (int, float)) and v == int(v) else None


# ---- the condition on the monster (SetTarget) ------------------------------------------------------------------------
_TOKEN = re.compile(
    r"\s*(\(|\)|==|~=|>=|<=|>|<|\band\b|\bor\b|\bnot\b|\btrue\b|\bfalse\b|-?\d+|[A-Za-z_][\w.]*(?::\w+)?)"
)


def _condition(expr, card: Card):
    """expr (a Lua boolean expression about `card`) as a condition tree; UNKNOWN for anything the duel must answer."""
    s = expr.strip()
    pos = [0]

    def peek():
        m = _TOKEN.match(s, pos[0])
        return m.group(1) if m else None

    def take():
        m = _TOKEN.match(s, pos[0])
        if not m:
            raise ValueError(s[pos[0] :])
        pos[0] = m.end()
        return m.group(1)

    def call():
        """A method call on the card: card:Name(args)."""
        tok = take()
        if tok in ("true", "false"):
            return tok == "true"
        if tok == "(":
            v = disj()
            if take() != ")":
                raise ValueError("paren")
            return v
        if tok == "not":
            return neg(atom())
        if ":" not in tok or tok.split(":")[0] != card:
            # Something else (Duel..., e:..., a local): the duel answers it. Skip its call.
            if s[pos[0] : pos[0] + 1] == "(":
                _, end = _args(s, pos[0])
                pos[0] = end
            return UNKNOWN
        method = tok.split(":")[1]
        args = []
        if s[pos[0] : pos[0] + 1] == "(":
            text, end = _args(s, pos[0])
            pos[0] = end
            args = _split_args(text)
        return _method(method, args)

    def atom():
        left = call()
        op = peek()
        if op in ("==", "~=", ">=", "<=", ">", "<"):
            take()
            right = take()
            n = _number(right)
            if left == ["lvl?"] and n is not None:
                tree = {
                    "==": ["lvl=", n],
                    ">=": ["lvl>=", n],
                    "<=": ["lvl<=", n],
                    ">": ["lvl>=", n + 1],
                    "<": ["lvl<=", n - 1],
                    "~=": ["not", ["lvl=", n]],
                }[op]
                return tree
            return UNKNOWN
        return ["?"] if left == ["lvl?"] else left

    def conj():
        v = atom()
        while peek() == "and":
            take()
            v = both(v, atom())
        return v

    def disj():
        v = conj()
        while peek() == "or":
            take()
            v = either(v, conj())
        return v

    try:
        tree = disj()
        if pos[0] < len(s.rstrip()):
            return UNKNOWN
        return tree
    except (ValueError, IndexError):
        return UNKNOWN


def neg(a):
    if a is True or a is False:
        return not a
    if a == UNKNOWN:
        return UNKNOWN
    return ["not", a]


def both(a, b):
    if a is False or b is False:
        return False
    if a is True:
        return b
    if b is True:
        return a
    return ["and", a, b]


def either(a, b):
    if a is True or b is True:
        return True
    if a is False:
        return b
    if b is False:
        return a
    return ["or", a, b]


def _method(name, args):
    a = args[0] if args else ""
    if name in (
        "IsFaceup",
        "IsMonster",
        "IsLocation",
        "IsOnField",
        "IsCanBeEffectTarget",
    ):
        return True  # on the field, face-up
    if name == "IsFacedown":
        return False
    if name == "IsRace":
        m = _const(a, RACE, "RACE_")
        return ["race", m] if m is not None else UNKNOWN
    if name == "IsAttribute":
        m = _const(a, ATTRIBUTE, "ATTRIBUTE_")
        return ["attr", m] if m is not None else UNKNOWN
    if name in ("IsType", "IsOriginalType"):
        m = _const(a, TYPE, "TYPE_")
        return ["type", m] if m is not None else UNKNOWN
    if name in ("IsLevelAbove", "IsLevelBelow", "IsLevel"):
        n = _number(a)
        if n is None:
            return UNKNOWN
        return [
            (
                "lvl>="
                if name == "IsLevelAbove"
                else "lvl<=" if name == "IsLevelBelow" else "lvl="
            ),
            n,
        ]
    if name in ("GetLevel", "GetOriginalLevel"):
        return ["lvl?"]
    if name in ("IsSetCard", "IsOriginalSetCard"):
        n = (
            _number(a)
            if not a.startswith("0x")
            else int(a, 16) if re.fullmatch(r"0x[0-9a-fA-F]+", a) else None
        )
        return ["set", n] if n is not None else UNKNOWN
    if name in ("IsCode", "IsOriginalCode"):
        codes = [_number(x) for x in args]
        return ["code", codes] if codes and None not in codes else UNKNOWN
    return UNKNOWN


def _target(text):
    """The monsters a field effect reaches (its SetTarget argument), as a condition tree."""
    text = text.strip()
    m = re.fullmatch(
        r"function\s*\(\s*\w*\s*,\s*(\w+)[^)]*\)\s*return\s+(.*?)\s*end", text, re.S
    )
    if m:
        return _condition(m.group(2), m.group(1))
    m = re.fullmatch(
        r"aux\.TargetBoolFunction\(\s*Card\.(\w+)\s*(?:,(.*))?\)", text, re.S
    )
    if m:
        return _method(m.group(1), _split_args(m.group(2) or ""))
    return UNKNOWN


def _range(text, player):
    """(own, opponent) locations a field effect reaches, for the side that registered it."""
    parts = _split_args(text)
    if len(parts) != 2:
        return None
    own, opp = (_const(p, LOCATION, "LOCATION_") for p in parts)
    if own is None or opp is None:
        return None
    return (opp, own) if player == 1 else (own, opp)


# ---- reading a relic's Lua ------------------------------------------------------------------------------------------
_CREATE = re.compile(
    r"\b(?:local\s+)?(\w+)\s*=\s*(?:(\w+)\s*:\s*Clone\s*\(\s*\)|(?:Effect|E)\s*\.\s*(GlobalEffect|CreateEffect)\s*\()"
)
_CALL = re.compile(r"\b(\w+)\s*:\s*(Set\w+|Reset)\s*\(")
_REGISTER = re.compile(
    r"\b(?:Duel\s*\.\s*RegisterEffect|(\w+)\s*:\s*RegisterEffect)\s*\("
)


def read(lua):
    """Every stat-changing effect the Lua registers (see the module text), in order."""
    src = _strip_comments(lua or "")
    depth = _function_depth(src)
    events = []
    for m in _CREATE.finditer(src):
        events.append((m.start(), "create", m))
    for m in _CALL.finditer(src):
        events.append((m.start(), "call", m))
    for m in _REGISTER.finditer(src):
        events.append((m.start(), "register", m))
    events.sort(key=lambda x: x[0])
    effects, out = {}, []
    for at, kind, m in events:
        if kind == "create":
            var, parent, how = m.group(1), m.group(2), m.group(3)
            if parent:
                if parent in effects:
                    effects[var] = dict(effects[parent], made=at)
                else:
                    effects[var] = {"made": at, "unknown": True}
            else:
                effects[var] = {"made": at, "single": how == "CreateEffect"}
        elif kind == "call":
            var, method = m.group(1), m.group(2)
            if var not in effects:
                continue
            text, _ = _args(src, m.end() - 1)
            if method == "Reset":
                effects[var]["reset_now"] = True
            else:
                effects[var][method] = text
        else:
            text, _ = _args(src, m.end() - 1)
            parts = _split_args(text)
            if not parts:
                continue
            var = parts[0]
            e = effects.get(var)
            if not e:
                continue
            code = (e.get("SetCode") or "").strip()
            if code not in STATS:
                continue
            stat, op = STATS[code]
            player = _number(parts[1]) if m.group(1) is None and len(parts) > 1 else 0
            out.append(_entry(e, stat, op, player, at, depth))
    # A stat code the reader could not tie to an effect (a code in a variable, a table of codes...) still means the relic
    # changes stats: one entry that only says so.
    if not out and any(re.search(r"\b" + c + r"\b", src) for c in STATS):
        out.append(
            {
                "stat": "atk",
                "op": "add",
                "value": None,
                "when": UNKNOWN,
                "side": "own",
                "varies": True,
            }
        )
    if re.search(r"\bRelic\s*\.\s*Forecast\s*\(", src) or re.search(
        r"\bCurse\s*\.\s*Forecast\s*\(", src
    ):
        out.append(
            {
                "stat": "atk",
                "op": "add",
                "value": None,
                "when": UNKNOWN,
                "side": "own",
                "varies": True,
                "summon": True,
            }
        )
    return out


def _entry(e, stat, op, player, at, depth):
    entry = {"stat": stat, "op": op, "side": "own"}
    value = e.get("SetValue")
    entry["value"] = (
        _number(value) if value is not None else (1 if stat == "level" else None)
    )
    when, varies = True, False
    single = (
        e.get("single")
        or "EFFECT_TYPE_SINGLE" in (e.get("SetType") or "")
        or "EFFECT_TYPE_EQUIP" in (e.get("SetType") or "")
    )
    # Registered inside another effect's function: a boost given in the duel (at Summon time, in battle, ...).
    if depth[min(at, len(depth) - 1)] > 0 or single or e.get("unknown"):
        varies = True
        when = UNKNOWN
    if e.get("reset_now"):
        return dict(entry, value=0, when=False)
    if not varies:
        rng = _range(e.get("SetTargetRange", ""), player if player in (0, 1) else 0)
        if rng is None:
            varies = True
            when = UNKNOWN
        else:
            own, opp = rng
            if own & LOCATION["MZONE"] and not opp & LOCATION["MZONE"]:
                entry["side"] = "own"
            elif opp & LOCATION["MZONE"] and not own & LOCATION["MZONE"]:
                entry["side"] = "opp"
            elif own & LOCATION["MZONE"]:
                entry["side"] = "both"
            else:
                return dict(
                    entry, value=0, when=False
                )  # not on monsters (a hand or GY effect)
        if "SetTarget" in e:
            when = _target(e["SetTarget"])
        cond = e.get("SetCondition")
        if cond is not None and not re.fullmatch(
            r"\s*function\s*\([^)]*\)\s*return\s+true\s*end\s*", cond
        ):
            varies = True
    if entry["value"] is None:
        varies = True
    if _unknown(when):
        varies = True
    entry["when"] = when
    if varies:
        entry["varies"] = True
    return entry


def _unknown(tree):
    if tree == UNKNOWN:
        return True
    if isinstance(tree, list) and tree and tree[0] in ("and", "or", "not"):
        return any(_unknown(x) for x in tree[1:])
    return False


_CACHE = {}


def detect(lua):
    """read(lua), cached by the Lua text: each relic's Lua is read once per version."""
    h = hashlib.sha1((lua or "").encode("utf8")).hexdigest()
    if h not in _CACHE:
        _CACHE[h] = [
            x
            for x in read(lua)
            if x.get("when") is not False
            and (x.get("value") != 0 or x.get("op") != "add" or x.get("varies"))
        ]
    return _CACHE[h]


def relic_lua(key: str, run: Run | None = None):
    """The Lua the duel runs for one relic (passives.script with that relic alone), as the duel tags it."""
    import passives

    base = {
        "artifacts": [key],
        "curses": [],
        "loop": 0,
        "round": 1,
        "character": 0,
        "lp": 8000,
        "challenge_level": 0,
    }
    if run:
        base.update(run)
    passives.script(base, telemetry=False)
    return passives.RELIC_LUA.get(key, "")


def builtin(keys=None):
    """{key: entries} for the game's relics that change stats (tools/build_android.py: content.json artifactInfo.stats)."""
    import content

    out = {}
    for key in keys or list(content.ART_INFO):
        if key in ("magic_mirror", "copycat_mirror"):
            continue  # they change what their copy changes
        try:
            entries = detect(relic_lua(key))
        except Exception:
            continue
        if entries:
            out[key] = entries
    return out
