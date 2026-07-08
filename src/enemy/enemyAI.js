import { ENEMY_LEASH_MULTIPLIER, ENEMY_PARRY_WINDOW_END_IN_ACTIVE } from '../utils/constants.js';

function distanceXZ(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function moveToward(enemy, targetPos, dt) {
  const dx = targetPos.x - enemy.position.x;
  const dz = targetPos.z - enemy.position.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist > 0.001) {
    enemy.position.x += (dx / dist) * enemy.moveSpeed * dt;
    enemy.position.z += (dz / dist) * enemy.moveSpeed * dt;
    enemy.rotationY = Math.atan2(dx, dz);
  }
}

// Explicit per-state table. `staggered` is never entered by this table's own
// logic — combat.js calls enemy.enterStaggered(...) directly on a successful
// player parry; this table only handles the countdown back to `chase`.
const AI_STATES = {
  idle(enemy, dt, player) {
    if (distanceXZ(enemy.position, player.position) < enemy.detectRadius) {
      enemy.aiState = 'aggro';
      enemy.stateTimer = 0;
    }
  },

  aggro(enemy, dt) {
    enemy.stateTimer += dt;
    if (enemy.stateTimer > 0.3) {
      enemy.aiState = 'chase';
    }
  },

  chase(enemy, dt, player) {
    const dist = distanceXZ(enemy.position, player.position);
    if (dist <= enemy.attackRange) {
      enemy.aiState = 'attack';
      enemy.attackState = { phase: 'windup', timer: 0, parryableWindow: false, hasHitPlayer: false };
      return;
    }
    if (dist > enemy.detectRadius * ENEMY_LEASH_MULTIPLIER) {
      enemy.aiState = 'idle';
      return;
    }
    moveToward(enemy, player.position, dt);
  },

  attack(enemy, dt) {
    const w = enemy.weapon;
    const s = enemy.attackState;
    s.timer += dt;

    if (s.phase === 'windup' && s.timer >= w.windup) {
      s.phase = 'active';
      s.timer = 0;
      s.hasHitPlayer = false;
    }
    if (s.phase === 'active') {
      s.parryableWindow = enemy.parryable && s.timer <= ENEMY_PARRY_WINDOW_END_IN_ACTIVE;
      if (s.timer >= w.active) {
        s.phase = 'recovery';
        s.timer = 0;
      }
    } else if (s.phase === 'recovery' && s.timer >= w.recovery) {
      enemy.attackState = null;
      enemy.aiState = 'chase';
    }
  },

  staggered(enemy, dt) {
    enemy.staggerTimer -= dt;
    if (enemy.staggerTimer <= 0) {
      enemy.aiState = 'chase';
    }
  },

  dead() {
    // no-op; enemy.update() short-circuits before reaching here once dead
  },
};

export function runAIState(enemy, dt, player) {
  AI_STATES[enemy.aiState]?.(enemy, dt, player);
}
