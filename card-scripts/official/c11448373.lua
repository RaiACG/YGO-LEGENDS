--グレイヴ・キーパー
--Grave Protector
--Shadow Run: the returned monsters are shuffled into the Deck, as the card says. The core only places a
--LOCATION_DECKSHF card on top and shuffles later, and that later shuffle is lost when any continuous effect answers
--the same event (the game's own relics and telemetry always do), so the monster stayed on top (flag 15a4c523, 2026-12-20).
local s,id=GetID()
function s.initial_effect(c)
	--todeck
	local e1=Effect.CreateEffect(c)
	e1:SetType(EFFECT_TYPE_FIELD)
	e1:SetCode(EFFECT_TO_GRAVE_REDIRECT)
	e1:SetRange(LOCATION_MZONE)
	e1:SetProperty(EFFECT_FLAG_IGNORE_IMMUNE)
	e1:SetTargetRange(LOCATION_MZONE,LOCATION_MZONE)
	e1:SetTarget(s.rmtarget)
	e1:SetValue(LOCATION_DECKSHF)
	c:RegisterEffect(e1)
	aux.GlobalCheck(s,function()
		local ge=Effect.GlobalEffect()
		ge:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
		ge:SetCode(EVENT_TO_DECK)
		ge:SetOperation(s.shuffleop)
		Duel.RegisterEffect(ge,0)
	end)
end
function s.rmtarget(e,c)
	return c:IsReason(REASON_BATTLE)
end
function s.returned(c)
	return c:IsLocation(LOCATION_DECK) and c:IsReason(REASON_BATTLE) and c:IsReason(REASON_REDIRECT)
		and c:IsPreviousLocation(LOCATION_MZONE)
end
function s.protector(c)
	return c:IsFaceup() and c:IsCode(id)
end
function s.shuffleop(e,tp,eg,ep,ev,re,r,rp)
	local g=eg:Filter(s.returned,nil)
	if #g==0 then return end
	--only while a Grave Protector did it: one on the field, or one returned in the same battle
	if not Duel.IsExistingMatchingCard(s.protector,0,LOCATION_MZONE,LOCATION_MZONE,1,nil)
		and not eg:IsExists(Card.IsCode,1,nil,id) then return end
	for p=0,1 do
		if g:IsExists(Card.IsControler,1,nil,p) then Duel.ShuffleDeck(p) end
	end
end
