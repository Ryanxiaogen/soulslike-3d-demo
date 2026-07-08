import * as THREE from 'three';
import { PrimitiveCharacterView } from '../characterView/PrimitiveCharacterView.js';
import { createBuildupMeter } from '../combat/statusEffect.js';
import { WEAPONS, DEFAULT_WEAPON_ID } from '../combat/weapons.js';
import { getGroundHeight } from '../world/colliders.js';
import { runAIState } from './enemyAI.js';
import { createHealthBar } from '../combat/healthBar.js';
import { BLEED_METER_MAX, BLEED_DECAY_PER_SECOND, BLEED_DECAY_DELAY } from '../utils/constants.js';

// Gameplay-owned enemy state, mirroring player.js's shape. Visual
// representation is delegated entirely to `this.view` (a CharacterView) —
// see characterView/CharacterView.js for the encapsulation rule.
export class Enemy {
  constructor(scene, def) {
    this.kind = def.kind;
    this.homePosition = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.homeRotationY = def.rotY ?? 0;
    this.position = this.homePosition.clone();
    this.rotationY = this.homeRotationY;
    this.radius = def.radius ?? 0.45;

    this.maxHp = def.maxHp ?? 60;
    this.hp = this.maxHp;
    this.detectRadius = def.detectRadius ?? 9;
    // Kept comfortably inside the shortest weapon's range (see combat/weapons.js)
    // so a player standing exactly where an enemy chooses to engage from can
    // always swing back without needing sub-frame positioning precision.
    this.attackRange = def.attackRange ?? 1.6;
    this.moveSpeed = def.moveSpeed ?? 3.2;
    this.weapon = WEAPONS[def.weaponId ?? DEFAULT_WEAPON_ID];
    this.parryable = def.parryable !== false; // bosses can override to false (hyperarmor)
    this.soulsValue = def.soulsValue ?? 25;

    this.aiState = 'idle';
    this.stateTimer = 0;
    this.attackState = null; // { phase, timer, parryableWindow, hasHitPlayer }
    this.staggerTimer = 0;

    this.bleedMeter = createBuildupMeter({
      max: BLEED_METER_MAX,
      decayPerSecond: BLEED_DECAY_PER_SECOND,
      decayDelay: BLEED_DECAY_DELAY,
    });

    this._isDead = false;
    this.locked = false; // once true, resetToSpawn() is a no-op (permadeath, e.g. a defeated boss)
    this.onDeath = null; // (enemy) => void, wired by enemyManager

    this.view = new PrimitiveCharacterView(scene, {
      bodyColor: def.bodyColor ?? 0x8a3d3d,
      accentColor: def.accentColor ?? 0x554138,
      scale: def.scale ?? 1,
    });
    this.view.equipWeapon(this.weapon);

    this.healthBar = createHealthBar();
    scene.add(this.healthBar.sprite);
  }

  isDead() {
    return this._isDead;
  }

  isParryable() {
    return this.attackState?.phase === 'active' && !!this.attackState.parryableWindow;
  }

  update(dt, player, world) {
    this.bleedMeter.update(dt);

    if (this._isDead) {
      this.view.update(dt);
      this.healthBar.setVisible(false);
      return;
    }

    runAIState(this, dt, player);

    const groundY = getGroundHeight(world.walkableMeshes, this.position.x, this.position.z, this.position.y);
    this.position.y = groundY;

    const moving = this.aiState === 'chase';
    this.view.setLocomotion({ speedNormalized: moving ? 1 : 0, grounded: true });
    this.view.syncTransform(this.position, this.rotationY);
    this.view.update(dt);
    this.healthBar.update(this.position, this.hp / this.maxHp);
  }

  enterStaggered(duration) {
    if (this._isDead) return;
    this.aiState = 'staggered';
    this.staggerTimer = duration;
    this.attackState = null;
  }

  takeDamage(amount, knockbackDir, knockbackDistance = 0.5) {
    if (this._isDead) return;

    this.hp = Math.max(0, this.hp - amount);
    this.view.playAction('hit');

    if (knockbackDir) {
      this.position.addScaledVector(knockbackDir, knockbackDistance);
    }

    if (this.hp <= 0) {
      this._die();
    }
  }

  _die() {
    this._isDead = true;
    this.aiState = 'dead';
    this.attackState = null;
    this.view.playAction('death');
    this.onDeath?.(this);
  }

  resetToSpawn() {
    if (this.locked) return;
    this.position.copy(this.homePosition);
    this.rotationY = this.homeRotationY;
    this.hp = this.maxHp;
    this._isDead = false;
    this.aiState = 'idle';
    this.stateTimer = 0;
    this.attackState = null;
    this.staggerTimer = 0;
    this.bleedMeter.value = 0;
    this.view.playAction('reset');
    this.healthBar.setVisible(true);
  }
}
