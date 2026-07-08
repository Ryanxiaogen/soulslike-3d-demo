import { PLAYER_MAX_HP, PLAYER_MAX_STAMINA, ROLL_DURATION, ROLL_IFRAME_START, ROLL_IFRAME_END, ROLL_SPEED } from '../utils/constants.js';

const SOULS_BASE_COST = 50;
const SOULS_COST_GROWTH = 1.12;
// Tuned so the starting weapon (rusted_shortsword, weight 4) lands in the
// 'light' tier (ratio <= 0.3) and guardian_greatsword (weight 10) lands in
// 'heavy' (ratio > 0.7) at Endurance level 1 — i.e. roll feel is unchanged
// from the already-verified Stage 2-4 behavior until the player invests in
// Endurance or equips something heavier.
const BASE_EQUIP_LOAD = 14;

export function soulsCostForLevel(level) {
  return Math.floor(SOULS_BASE_COST * SOULS_COST_GROWTH ** level);
}

export function deriveMaxHp(vigorLevel) {
  return PLAYER_MAX_HP + (vigorLevel - 1) * 8;
}

export function deriveMaxStamina(enduranceLevel) {
  return PLAYER_MAX_STAMINA + (enduranceLevel - 1) * 6;
}

export function deriveMaxEquipLoad(enduranceLevel) {
  return BASE_EQUIP_LOAD + (enduranceLevel - 1) * 1.5;
}

export function deriveAttackMultiplier(strengthLevel) {
  return 1 + (strengthLevel - 1) * 0.04;
}

// 'light' matches the roll feel already implemented and verified in Stage 2 —
// upgrading Endurance or equipping something heavy shifts the tier down.
export const ROLL_TIERS = {
  light: { speed: ROLL_SPEED, iframeStart: ROLL_IFRAME_START, iframeEnd: ROLL_IFRAME_END, duration: ROLL_DURATION },
  medium: { speed: 7.5, iframeStart: 0.08, iframeEnd: 0.26, duration: 0.5 },
  heavy: { speed: 5.5, iframeStart: 0.12, iframeEnd: 0.2, duration: 0.6 },
};

export function getRollTier(loadRatio) {
  if (loadRatio > 0.7) return ROLL_TIERS.heavy;
  if (loadRatio > 0.3) return ROLL_TIERS.medium;
  return ROLL_TIERS.light;
}
