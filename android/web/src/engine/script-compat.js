// What newer or misspelled card scripts expect and this core does not offer. Loaded by engine.js into every duel after
// the base scripts. Found by looking up every name the card scripts use in the core (tests/js/script-compat.test.mjs).
//
// 1. Misspelled names in the card scripts of Mayosenju Hitot, Yosenju Sabu, Hayate the Earth Star, Spore, Ancient
//    Warriors Saga - Chivalrous Path and others: the effect stopped with a script error.
// 2. Duel.ConfirmDecktop returns the cards it shows (Aroma Strategy).
// 3. Duel.IsPlayerCanSpecialSummonMonster(player, code) alone reads the rest from the Token (Satisfaction Pride).
const TOKEN = 0x4000;

// `data`: the numbers of every card by its code.
export function scriptCompatibility(data) {
  const tokens = Object.values(data)
    .filter((card) => card.type & TOKEN)
    .map(
      (card) =>
        `[${card.code}]={{${card.setcodes.join()}},${card.type},${card.attack},${card.defense},${card.level},${card.race},${card.attribute}}`,
    );
  return `
Card.IsController=Card.IsControler
Card.IsOnFiel=Card.IsOnField
Card.IsRACE=Card.IsRace
Card.IsInMainZone=Card.IsInMainMZone
Group.NewGroup=Group.CreateGroup
RACE_BEAST_WARRIOR=RACE_BEASTWARRIOR
do
 local confirm=Duel.ConfirmDecktop
 function Duel.ConfirmDecktop(player,count)
  local shown=Duel.GetDecktopGroup(player,count)
  confirm(player,count)
  return shown
 end
 local can_summon=Duel.IsPlayerCanSpecialSummonMonster
 local printed={${tokens}}
 function Duel.IsPlayerCanSpecialSummonMonster(player,code,...)
  if select('#',...)>0 or not printed[code] then return can_summon(player,code,...) end
  return can_summon(player,code,table.unpack(printed[code]))
 end
end
`;
}
