// Which cards won the duel (review Dec 23b, Discord: Overlondon's mod "Yu-Gi-Origins" won by its own alternate win
// condition and the game played Exodia's finale with Exodia's five pieces). MSG_WIN only carries the player and the
// reason, so a mod card that copies Exodia's script (Duel.Win(tp,WIN_REASON_EXODIA)) looked like Exodia itself.
// Loaded by engine.js into every duel, like lp-cap.js. Duel.Win is wrapped once: before the real call it writes one
// Debug.Message line (engine.js reads it, never shown) naming the cards to show and the animation, if the script named one:
//  - Duel.Win(tp,reason,"name") or Duel.Win(tp,reason,"name",g) / Duel.Win(tp,reason,g): a card's own script picks its
//    finale and the cards in it (the extra arguments are ignored by EDOPro's own Duel.Win, so the script still runs there);
//  - otherwise the cards its effect confirmed just before (Exodia's pattern: Duel.ConfirmCards then Duel.Win), kept to the
//    cards one of them lists in s.listed_names (the five pieces, not the whole hand), else the card whose chain link
//    is resolving.
// Cheap: ConfirmCards keeps a reference and the turn and phase (no copy); the rest runs once, when a duel is won.
export const winSourceRules = `
if not Duel.ShadowWinSource then
 Duel.ShadowWinSource=true
 local win,confirm=Duel.Win,Duel.ConfirmCards
 local seen=nil
 Duel.ConfirmCards=function(p,g,...)
  seen={g=g,turn=Duel.GetTurnCount(),phase=Duel.GetCurrentPhase()}
  return confirm(p,g,...)
 end
 -- EDOPro's type() says "Card" and "Group" for its objects.
 local function kind(x)
  local t=type(x)
  if t=="Group" or t=="Card" then return t:lower() end
  if t~="userdata" then return nil end
  if x.GetFirst then return "group" end
  if x.GetCode then return "card" end
  return nil
 end
 local function codes(x)
  local out={}
  if kind(x)=="card" then out[1]=x:GetCode() elseif kind(x)=="group" then for c in aux.Next(x) do out[#out+1]=c:GetCode() end end
  return out
 end
 -- The cards one of them names (listed_names), with that card: Exodia's head and its four pieces out of a whole hand.
 local function named(list)
  local best={}
  for _,code in ipairs(list) do
   local t=_G["c"..code]
   if type(t)=="table" and type(t.listed_names)=="table" then
    local want={[code]=true}
    for _,n in ipairs(t.listed_names) do want[n]=true end
    local hit,used={},{}
    for _,x in ipairs(list) do if want[x] and not used[x] then used[x]=true hit[#hit+1]=x end end
    if #hit>#best then best=hit end
   end
  end
  return #best>1 and best or list
 end
 Duel.Win=function(p,reason,a,b,...)
  pcall(function()
   local anim=(type(a)=="string" and a) or (type(b)=="string" and b) or ""
   local shown=kind(a) and a or (kind(b) and b) or nil
   local list={}
   if shown then list=codes(shown)
   else
    if seen and seen.turn==Duel.GetTurnCount() and seen.phase==Duel.GetCurrentPhase() then
     local ok,got=pcall(codes,seen.g)
     if ok then list=named(got) end
    end
    if #list==0 then
     local ch=Duel.GetCurrentChain()
     if ch>0 then
      local te=Duel.GetChainInfo(ch,CHAININFO_TRIGGERING_EFFECT)
      local h=te and te:GetHandler()
      if h then list={h:GetCode()} end
     end
    end
   end
   local out={}
   for i=1,math.min(#list,10) do out[i]=tostring(math.floor(list[i])) end
   anim=tostring(anim):gsub("[^%w_:%-]",""):sub(1,80)
   Debug.Message("SHADOW_WIN\\t"..tostring(p).."\\t"..tostring(reason).."\\t"..anim.."\\t"..table.concat(out,","))
  end)
  return win(p,reason)
 end
end
`;
// The Debug.Message line above, or null: {player, reason, animation, cards}.
export function parseWinSource(text) {
  const s = String(text ?? "");
  if (!s.startsWith("SHADOW_WIN\t")) return null;
  const [, player, reason, animation = "", list = ""] = s.split("\t");
  return {
    player: Number(player),
    reason: Number(reason),
    animation,
    cards: list
      .split(",")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0),
  };
}
