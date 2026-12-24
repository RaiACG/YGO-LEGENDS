// Bringing out an Egyptian God.
import { ExecutorType } from "./constants.js";
export const Ra = 127000134;
export const Obelisk = 10000000;
export const Osiris = 10000020;
const Reborn = 83764718;
const Foolish = 81439173;
const Exchange = 15735108;
const Crossing = 5253985;
export function install(pilot, god) {
  const own = pilot.botDuel.fields[0];
  const other = pilot.botDuel.fields[1];
  const ai = pilot.ai;
  let slot = 0;
  const First = (card, when) =>
    pilot.executors.splice(slot++, 0, {
      type: ExecutorType.Activate,
      cardId: card,
      func: when,
    });
  First(55144522, () => own.deck.length > 2);
  First(79571449, () => {
    if (own.deck.length <= 3) {
      return false;
    }
    if (own.hasInHand(god) && own.hasInHand(Reborn)) {
      ai.selectCard(god);
    }
    return true;
  });
  pilot.executors.splice(slot++, 0, {
    type: ExecutorType.Summon,
    cardId: god,
    func: () => god !== Osiris || own.hand.length >= 3,
  });
  const CanBorrow = () =>
    own.hasInHand(god) &&
    other.getMonsterCount() > 0 &&
    other.getMonsterCount() + own.getMonsterCount() >= 3;
  First(Exchange, () => {
    if (!CanBorrow()) {
      return false;
    }
    ai.selectCard(god);
    return true;
  });
  First(Crossing, () => {
    if (!CanBorrow()) {
      return false;
    }
    ai.selectCard(god);
    return true;
  });
  First(Foolish, () => {
    if (own.hasInGraveyard(god) || own.hasInMonstersZone(god)) {
      return false;
    }
    ai.selectCard(god);
    return true;
  });
  First(Reborn, () => {
    if (!own.hasInGraveyard(god) || own.hasInMonstersZone(god)) {
      return false;
    }
    ai.selectCard(god);
    return true;
  });
}
