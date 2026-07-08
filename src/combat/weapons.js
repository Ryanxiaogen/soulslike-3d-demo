// Data-driven weapon definitions. player.js reads timings/damage/cost from
// whichever of these is currently equipped instead of flat constants, so
// switching weapons (KeyQ) changes moveset feel without any branching logic.
export const WEAPONS = {
  rusted_shortsword: {
    id: 'rusted_shortsword',
    name: '锈蚀短剑',
    damage: 22,
    range: 2.0,
    weight: 4,
    windup: 0.12,
    active: 0.15,
    recovery: 0.25,
    staminaCost: 16,
    bleedBuildupPerHit: 4,
    knockback: 4,
    viewId: 'shortsword',
  },
  guardian_greatsword: {
    id: 'guardian_greatsword',
    name: '卫兵大剑',
    damage: 42,
    range: 2.4,
    weight: 10,
    windup: 0.28,
    active: 0.18,
    recovery: 0.45,
    staminaCost: 30,
    bleedBuildupPerHit: 6,
    knockback: 7,
    viewId: 'greatsword',
  },
  twin_fangs: {
    id: 'twin_fangs',
    name: '双牙匕首',
    damage: 11,
    range: 1.6,
    weight: 1.5,
    windup: 0.06,
    active: 0.10,
    recovery: 0.14,
    staminaCost: 10,
    bleedBuildupPerHit: 16,
    knockback: 2,
    viewId: 'daggers',
  },
};

export const DEFAULT_WEAPON_ID = 'rusted_shortsword';
