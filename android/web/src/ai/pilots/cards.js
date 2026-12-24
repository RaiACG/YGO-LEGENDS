// A duel as a deck pilot sees it: its own side is field 0, the other side field 1, and cards it has not seen have id 0.
import * as lists from "./card-lists.js";
import { CardLocation, CardPosition, CardType } from "./constants.js";

const STATUS_DISABLED = 0x1;
const STATUS_SPECIAL_SUMMONED = 0x40000000;
const flat = (codes) => codes.flat();

export class PilotCard {
  equipCards = [];
  ownTargets = [];
  targetCards = [];
  attacked = false;
  realPower = 0;
  constructor(info, data, controller) {
    this.update(info, data, controller);
  }
  update(info, data, controller) {
    const card = data[info.code];
    this.id = info.code || 0;
    this.data = card || null;
    this.alias = card?.alias || 0;
    this.controller = controller;
    this.owner =
      info.owner === undefined
        ? controller
        : info.owner === info.controller
          ? controller
          : 1 - controller;
    this.location = info.location & ~CardLocation.Overlay;
    this.sequence = info.sequence;
    this.position = info.position ?? CardPosition.FaceUpAttack;
    this.attack = info.attack ?? card?.attack ?? 0;
    this.defense = info.defense ?? card?.defense ?? 0;
    this.baseAttack = card?.attack ?? 0;
    this.baseDefense = card?.defense ?? 0;
    this.level = info.level || card?.level || 0;
    this.rank =
      info.rank || (this.hasType(CardType.Xyz) ? card?.level || 0 : 0);
    this.type = info.type || card?.type || 0;
    this.race = Number(info.race ?? card?.race ?? 0);
    this.attribute = info.attribute ?? card?.attribute ?? 0;
    this.lScale = info.leftScale || card?.lscale || 0;
    this.rScale = info.rightScale || card?.rscale || 0;
    this.linkCount = this.hasType(CardType.Link) ? card?.level || 0 : 0;
    this.linkMarker = card?.link_marker || 0;
    this.overlays = info.overlayCards || [];
    this.equipped = info.equipCard || null;
    this.status = info.status || 0;
    this.disabled = info.is_disabled ? 1 : this.status & STATUS_DISABLED;
    this.isSpecialSummoned = !!(this.status & STATUS_SPECIAL_SUMMONED);
    this.name = card?.name || "";
  }
  hasType(type) {
    return !!((this.type || this.data?.type || 0) & type);
  }
  isCode(...codes) {
    return flat(codes).some(
      (code) => this.id === code || (this.alias && this.alias === code),
    );
  }
  isOriginalCode(code) {
    return this.id === code;
  }
  isFaceup() {
    return !!(this.position & CardPosition.FaceUp);
  }
  isFacedown() {
    return !!(this.position & CardPosition.FaceDown);
  }
  isAttack() {
    return !!(this.position & CardPosition.Attack);
  }
  isDefense() {
    return !!(this.position & CardPosition.Defence);
  }
  isDisabled() {
    return !!this.disabled;
  }
  isMonster() {
    return this.hasType(CardType.Monster);
  }
  isSpell() {
    return this.hasType(CardType.Spell);
  }
  isTrap() {
    return this.hasType(CardType.Trap);
  }
  isTuner() {
    return this.hasType(CardType.Tuner);
  }
  isOnField() {
    return !!(this.location & CardLocation.Onfield);
  }
  getOriginCode() {
    return this.alias || this.id;
  }
  isExtraCard() {
    return this.hasType(
      CardType.Fusion | CardType.Synchro | CardType.Xyz | CardType.Link,
    );
  }
  isCanRevive() {
    return !this.isExtraCard() || this.isSpecialSummoned;
  }
  hasRace(race) {
    return !!(this.race & race);
  }
  hasAttribute(attribute) {
    return !!(this.attribute & attribute);
  }
  hasPosition(position) {
    return !!(this.position & position);
  }
  hasLinkMarker(marker) {
    return !!(this.linkMarker & marker);
  }
  hasSetcode(setcode) {
    return (this.data?.setcodes || []).some(
      (own) =>
        (own & 0xfff) === (setcode & 0xfff) &&
        (own & 0xf000 & setcode) === (setcode & 0xf000),
    );
  }
  hasXyzMaterial(count = 1, code = 0) {
    return (
      this.overlays.length >= count &&
      (!code || this.overlays.some((one) => (one.code ?? one) === code))
    );
  }
  getDefensePower() {
    return this.isAttack() ? this.attack : this.defense;
  }
  isMonsterInvincible() {
    return this.known(lists.invincibleMonsterCards);
  }
  isMonsterDangerous() {
    return this.known(lists.dangerousMonsterCards);
  }
  isMonsterHasPreventActivationEffectInBattle() {
    return this.known(lists.preventActivationEffectInBattleCards);
  }
  isShouldNotBeTarget() {
    return this.known(lists.shouldNotBeTargetCards);
  }
  isShouldNotBeMonsterTarget() {
    return this.known(lists.shouldNotBeMonsterTargetCards);
  }
  isShouldNotBeSpellTrapTarget() {
    return this.known(lists.shouldNotBeSpellTrapTargetCards);
  }
  isMonsterShouldBeDisabledBeforeItUseEffect() {
    return this.known(lists.shouldBeDisabledBeforeItUseEffectMonsterCards);
  }
  isFloodgate() {
    return lists.floodgateCards.has(this.id);
  }
  isOneForXyz() {
    return lists.oneForXyzCards.has(this.id);
  }
  isFusionSpell() {
    return lists.fusionSpellCards.has(this.id);
  }
  // On one of the lists, with an effect that works.
  known(list) {
    return !this.isDisabled() && list.has(this.id);
  }
  equals(other) {
    return this === other;
  }
  getLinkedZones() {
    return 0;
  }
}

const MONSTER_ZONES = 7;
const SPELL_ZONES = 8;
const FIELD_ZONE = 5;
const { Hand, MonsterZone, SpellZone, Grave, Removed } = CardLocation;

export class PilotField {
  hand = [];
  monsterZone = [];
  spellZone = [];
  graveyard = [];
  banished = [];
  deck = [];
  extraDeck = [];
  lifePoints = 0;
  battlingMonster = null;
  underAttack = false;
  list(location) {
    return (
      {
        [Hand]: this.hand,
        [MonsterZone]: this.monsterZone,
        [SpellZone]: this.spellZone,
        [Grave]: this.graveyard,
        [Removed]: this.banished,
        [CardLocation.Deck]: this.deck,
        [CardLocation.Extra]: this.extraDeck,
      }[location] || []
    );
  }
  has(
    list,
    codes,
    notDisabled = false,
    faceUp = false,
    hasXyzMaterial = false,
  ) {
    return list.some(
      (card) =>
        card &&
        card.isCode(...flat([codes])) &&
        (!notDisabled || !card.isDisabled()) &&
        (!faceUp || card.isFaceup()) &&
        (!hasXyzMaterial || card.hasXyzMaterial()),
    );
  }
  hasInHand(code) {
    return this.has(this.hand, code);
  }
  hasInGraveyard(code) {
    return this.has(this.graveyard, code);
  }
  hasInBanished(code) {
    return this.has(this.banished, code);
  }
  hasInExtra(code) {
    return this.has(this.extraDeck, code);
  }
  hasInMonstersZone(code, notDisabled, hasXyzMaterial, faceUp) {
    return this.has(
      this.monsterZone,
      code,
      notDisabled,
      faceUp,
      hasXyzMaterial,
    );
  }
  hasInSpellZone(code, notDisabled, faceUp) {
    return this.has(this.spellZone, code, notDisabled, faceUp);
  }
  hasInHandOrInSpellZone(code) {
    return this.hasInHand(code) || this.hasInSpellZone(code);
  }
  hasInHandOrHasInMonstersZone(code) {
    return this.hasInHand(code) || this.hasInMonstersZone(code);
  }
  hasInHandOrInGraveyard(code) {
    return this.hasInHand(code) || this.hasInGraveyard(code);
  }
  hasInMonstersZoneOrInGraveyard(code) {
    return this.hasInMonstersZone(code) || this.hasInGraveyard(code);
  }
  hasInSpellZoneOrInGraveyard(code) {
    return this.hasInSpellZone(code) || this.hasInGraveyard(code);
  }
  hasInHandOrInMonstersZoneOrInGraveyard(code) {
    return this.hasInHand(code) || this.hasInMonstersZoneOrInGraveyard(code);
  }
  hasInHandOrInSpellZoneOrInGraveyard(code) {
    return this.hasInHand(code) || this.hasInSpellZoneOrInGraveyard(code);
  }
  hasAttackingMonster() {
    return this.getMonsters().some((card) => card.isAttack());
  }
  isFieldEmpty() {
    return this.getFieldCount() === 0;
  }
  getMonsters() {
    return this.monsterZone.filter(Boolean);
  }
  getSpells() {
    return this.spellZone.filter(Boolean);
  }
  getMonsterCount() {
    return this.getMonsters().length;
  }
  getSpellCount() {
    return this.getSpells().length;
  }
  getSpellCountWithoutField() {
    return this.spellZone.slice(0, FIELD_ZONE).filter(Boolean).length;
  }
  getFieldSpellCard() {
    return this.spellZone[FIELD_ZONE] ?? null;
  }
  getHandCount() {
    return this.hand.length;
  }
  getFieldCount() {
    return this.getMonsterCount() + this.getSpellCount();
  }
  getFieldHandCount() {
    return this.getFieldCount() + this.hand.length;
  }
  getMonstersInMainZone() {
    return this.monsterZone.slice(0, FIELD_ZONE).filter(Boolean);
  }
  getMonstersInExtraZone() {
    return this.monsterZone.slice(FIELD_ZONE).filter(Boolean);
  }
  getMonstersExtraZoneCount() {
    return this.getMonstersInExtraZone().length;
  }
  getGraveyardMonsters() {
    return this.graveyard.filter((card) => card.isMonster());
  }
  getGraveyardSpells() {
    return this.graveyard.filter((card) => card.isSpell());
  }
  getGraveyardTraps() {
    return this.graveyard.filter((card) => card.isTrap());
  }
  getCountCardInZone(zone, code) {
    return zone.filter((card) => card?.isCode(code)).length;
  }
  getColumnCount(column) {
    return [this.monsterZone[column], this.spellZone[column]].filter(Boolean)
      .length;
  }
  getLinkedZones() {
    return 0;
  }
  // How many of the deck's `initial` copies have not been seen yet.
  getRemainingCount(code, initial) {
    const seen = [
      this.hand,
      this.monsterZone,
      this.spellZone,
      this.graveyard,
      this.banished,
    ]
      .flat()
      .filter((card) => card?.isCode(code)).length;
    return Math.max(0, initial - seen);
  }
  fill(monsters, spells) {
    this.monsterZone = Array.from(
      { length: MONSTER_ZONES },
      (_, i) => monsters[i] ?? null,
    );
    this.spellZone = Array.from(
      { length: SPELL_ZONES },
      (_, i) => spells[i] ?? null,
    );
  }
}
