import {
  RIPOSTE_DAMAGE_MULTIPLIER,
  GUARD_DAMAGE_REDUCTION,
  GUARD_STAMINA_DRAIN_PER_HIT,
  GUARD_BREAK_STAGGER_DURATION,
  BLEED_BURST_DAMAGE,
} from '../utils/constants.js';

function distanceXZ(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function knockbackDirXZ(fromPos, towardPos) {
  const dx = towardPos.x - fromPos.x;
  const dz = towardPos.z - fromPos.z;
  const dist = Math.sqrt(dx * dx + dz * dz) || 1;
  return { x: dx / dist, y: 0, z: dz / dist };
}

// Central hit resolver: the only place player and enemy state touch each
// other directly (parry/guard/riposte/bleed/knockback). Neither player.js
// nor enemyAI.js need to know about the other's internals. Returns whether
// a hit actually landed each way this tick, purely so Game.js can drive
// camera-shake/impact feedback without this module knowing about the camera.
export function resolveCombat(player, enemies) {
  const playerHitLanded = resolvePlayerAttack(player, enemies);
  const playerTookDamage = resolveEnemyAttacks(player, enemies);
  return { playerHitLanded, playerTookDamage };
}

function resolvePlayerAttack(player, enemies) {
  const s = player.attackState;
  if (!s || s.phase !== 'active') return false;
  const weapon = player.equippedWeapon;
  const baseDamage = player.getAttackDamage();
  let hitLanded = false;

  for (const enemy of enemies) {
    if (enemy.isDead() || s.hitTargets.has(enemy)) continue;
    if (distanceXZ(player.position, enemy.position) > weapon.range) continue;

    s.hitTargets.add(enemy);
    hitLanded = true;
    const dir = knockbackDirXZ(player.position, enemy.position);
    const wasStaggered = enemy.aiState === 'staggered';
    const damage = wasStaggered ? baseDamage * RIPOSTE_DAMAGE_MULTIPLIER : baseDamage;

    enemy.takeDamage(damage, dir, weapon.knockback * 0.1);
    if (wasStaggered && !enemy.isDead()) {
      enemy.aiState = 'chase';
    }

    if (!enemy.isDead() && enemy.bleedMeter.addBuildup(weapon.bleedBuildupPerHit)) {
      enemy.takeDamage(BLEED_BURST_DAMAGE, null);
    }

    if (enemy.isDead()) {
      player.addSouls(enemy.soulsValue);
    }
  }

  return hitLanded;
}

function resolveEnemyAttacks(player, enemies) {
  const hpBefore = player.hp;
  for (const enemy of enemies) {
    const s = enemy.attackState;
    if (!s || s.phase !== 'active' || s.hasHitPlayer) continue;
    if (distanceXZ(enemy.position, player.position) > enemy.attackRange) continue;

    s.hasHitPlayer = true;

    if (player.isParryWindowOpen && s.parryableWindow) {
      player.onParrySuccess();
      enemy.enterStaggered(GUARD_BREAK_STAGGER_DURATION);
      continue;
    }

    if (player.isGuarding) {
      const chipDamage = enemy.weapon.damage * (1 - GUARD_DAMAGE_REDUCTION);
      player.stamina -= GUARD_STAMINA_DRAIN_PER_HIT;

      if (player.stamina < 0) {
        player.stamina = 0;
        player.enterGuardBreakStagger(GUARD_BREAK_STAGGER_DURATION);
        player.takeDamage(enemy.weapon.damage, enemy.position);
      } else {
        player.takeDamage(chipDamage, null);
      }
      continue;
    }

    player.takeDamage(enemy.weapon.damage, enemy.position);
    if (!player.isDead && player.bleedMeter.addBuildup(enemy.weapon.bleedBuildupPerHit)) {
      player.takeDamage(BLEED_BURST_DAMAGE, null);
    }
  }

  return player.hp < hpBefore;
}
