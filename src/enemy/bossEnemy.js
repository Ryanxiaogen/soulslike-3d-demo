import { Enemy } from './enemy.js';

// The boss reuses enemy.js/enemyAI.js wholesale (same FSM, same combat
// resolution) — only the tuning differs: bigger, tankier, hyperarmored
// against perfect parries, and a large one-time souls payout.
const BOSS_DEFAULTS = {
  maxHp: 800,
  detectRadius: 16,
  attackRange: 2.6,
  moveSpeed: 2.6,
  radius: 0.75,
  scale: 1.8,
  weaponId: 'guardian_greatsword',
  parryable: false,
  soulsValue: 2000,
  bodyColor: 0x4a2a2a,
  accentColor: 0x2a2018,
};

export function createBoss(scene, def) {
  return new Enemy(scene, { ...BOSS_DEFAULTS, ...def });
}
