// Read the live core relation, independent of the equipped card's printed type.
// Discord Dec 19 (Sigma): Call of the Haunted showed no link to the monster it revived. It is not an equip: the core keeps
// that link as a card target (Limit Reverse, Spellbinding Circle and other continuous cards do the same). targetsOf(card)
// asks the core for a face-up Spell/Trap's card targets (one query, only for the card the player tapped); the first
// face-up monster among them gets the same marker an equipped monster gets.
export function equippedTarget(snapshot, source, targetsOf) {
  if (!source || ![4, 8].includes(source.location)) return null;
  const cardAt = ({ controller, location, sequence }) =>
    snapshot?.players?.[controller]?.[
      location === 4 ? "monsters" : location === 8 ? "spells" : ""
    ]?.[sequence];
  const card = cardAt(source);
  if (!card || card.code !== source.code || !(card.position & 5)) return null;
  const live = (t) => {
    if (!t || ![4, 8].includes(t.location)) return null;
    const destination = cardAt(t);
    return destination && destination.position & 5
      ? { controller: t.controller, location: t.location, sequence: t.sequence }
      : null;
  };
  if (card.equipCard) return live(card.equipCard);
  if (source.location !== 8 || typeof targetsOf !== "function") return null;
  let targets = null;
  try {
    targets = targetsOf({
      controller: source.controller,
      location: source.location,
      sequence: source.sequence,
    });
  } catch {
    return null;
  }
  for (const t of targets || [])
    if (t?.location === 4) {
      const found = live(t);
      if (found) return found;
    }
  return null;
}
