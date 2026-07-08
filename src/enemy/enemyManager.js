import { Enemy } from './enemy.js';

// Owns every enemy instance (including the boss once Stage 7 adds it).
// Provides the reset-all-on-respawn hook checkpoints/gameState.js will call,
// and lets callers observe deaths (used in Stage 4 to drop the bridge-guard
// weapon reward, and in Stage 5 to award souls).
export class EnemyManager {
  constructor(scene, enemyDefs) {
    this.enemies = enemyDefs.map((def) => new Enemy(scene, def));
    this.onEnemyDeath = null; // (enemy) => void
    for (const enemy of this.enemies) {
      this._wireDeath(enemy);
    }
  }

  _wireDeath(enemy) {
    enemy.onDeath = (dead) => this.onEnemyDeath?.(dead);
  }

  // For enemies constructed outside the declarative mapData flow (the boss).
  addEnemy(enemy) {
    this._wireDeath(enemy);
    this.enemies.push(enemy);
  }

  update(dt, player, world) {
    for (const enemy of this.enemies) {
      enemy.update(dt, player, world);
    }
  }

  resetAll() {
    for (const enemy of this.enemies) {
      enemy.resetToSpawn();
    }
  }

  aliveEnemies() {
    return this.enemies.filter((e) => !e.isDead());
  }
}
