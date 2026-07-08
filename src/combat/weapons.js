// Data-driven weapon definitions. Top-level damage/windup/active/recovery/
// staminaCost/bleedBuildupPerHit is the single moveset enemyAI.js/combat.js
// use for enemies (see enemy/enemyAI.js `attack` state and combat.js
// resolveEnemyAttacks) — enemies don't distinguish light/heavy. `light`/
// `heavy` are the player's two attack moves (left click / middle click,
// see player.js _updateAttack): heavy hits harder and costs more stamina
// but is slower to wind up and recover from. `range`/`knockback`/`weight`
// are shared by everything that swings this weapon.
export const WEAPONS = {
  rusted_shortsword: {
    id: 'rusted_shortsword',
    name: '锈蚀短剑',
    range: 2.0,
    weight: 4,
    knockback: 4,
    viewId: 'shortsword',
    damage: 22,
    windup: 0.12,
    active: 0.15,
    recovery: 0.25,
    staminaCost: 16,
    bleedBuildupPerHit: 4,
    light: { damage: 16, windup: 0.10, active: 0.12, recovery: 0.16, staminaCost: 12, bleedBuildupPerHit: 3 },
    heavy: { damage: 34, windup: 0.32, active: 0.16, recovery: 0.42, staminaCost: 26, bleedBuildupPerHit: 7 },
  },
  guardian_greatsword: {
    id: 'guardian_greatsword',
    name: '卫兵大剑',
    range: 2.4,
    weight: 10,
    knockback: 7,
    viewId: 'greatsword',
    damage: 42,
    windup: 0.28,
    active: 0.18,
    recovery: 0.45,
    staminaCost: 30,
    bleedBuildupPerHit: 6,
    light: { damage: 26, windup: 0.20, active: 0.16, recovery: 0.30, staminaCost: 20, bleedBuildupPerHit: 4 },
    heavy: { damage: 58, windup: 0.44, active: 0.20, recovery: 0.62, staminaCost: 40, bleedBuildupPerHit: 9 },
  },
  twin_fangs: {
    id: 'twin_fangs',
    name: '双牙匕首',
    range: 1.6,
    weight: 1.5,
    knockback: 2,
    viewId: 'daggers',
    damage: 11,
    windup: 0.06,
    active: 0.10,
    recovery: 0.14,
    staminaCost: 10,
    bleedBuildupPerHit: 16,
    light: { damage: 7, windup: 0.05, active: 0.08, recovery: 0.10, staminaCost: 7, bleedBuildupPerHit: 10 },
    heavy: { damage: 18, windup: 0.18, active: 0.12, recovery: 0.24, staminaCost: 16, bleedBuildupPerHit: 20 },
  },
};

export const DEFAULT_WEAPON_ID = 'rusted_shortsword';
