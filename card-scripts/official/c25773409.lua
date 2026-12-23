--伝説の柔術家
--Legendary Jujitsu Master
--Changed: "If this Defense Position card battled a monster" also counts its own attack (a relic like Shield Bash lets
--Defense Position monsters attack); upstream only checked being attacked (Discord 2026-12-22).
local s,id=GetID()
function s.initial_effect(c)
	--to deck
	local e1=Effect.CreateEffect(c)
	e1:SetDescription(aux.Stringid(id,0))
	e1:SetCategory(CATEGORY_TODECK)
	e1:SetType(EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_F)
	e1:SetCode(EVENT_DAMAGE_STEP_END)
	e1:SetCondition(s.condition)
	e1:SetTarget(s.target)
	e1:SetOperation(s.operation)
	c:RegisterEffect(e1)
end
function s.other(c)
	local a,d=Duel.GetAttacker(),Duel.GetAttackTarget()
	if d==c then return a end
	if a==c then return d end
	return nil
end
function s.condition(e,tp,eg,ep,ev,re,r,rp)
	local c=e:GetHandler()
	return s.other(c)~=nil and (c:GetBattlePosition()&POS_DEFENSE)~=0
end
function s.target(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return true end
	Duel.SetOperationInfo(0,CATEGORY_TODECK,s.other(e:GetHandler()),1,0,0)
end
function s.operation(e,tp,eg,ep,ev,re,r,rp)
	local tc=s.other(e:GetHandler())
	if not tc or not tc:IsRelateToBattle() then return end
	Duel.SendtoDeck(tc,nil,SEQ_DECKTOP,REASON_EFFECT)
end
