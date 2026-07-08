import * as THREE from 'three';
import { PrimitiveCharacterView } from '../characterView/PrimitiveCharacterView.js';
import { getGroundHeight } from '../world/colliders.js';
import { createBuildupMeter } from '../combat/statusEffect.js';
import { WEAPONS, DEFAULT_WEAPON_ID } from '../combat/weapons.js';
import {
  soulsCostForLevel,
  deriveMaxHp,
  deriveMaxStamina,
  deriveMaxEquipLoad,
  deriveAttackMultiplier,
  getRollTier,
} from './equipment.js';
import {
  PLAYER_MOVE_SPEED,
  PLAYER_RADIUS,
  PLAYER_HEIGHT,
  PLAYER_TURN_SMOOTHING,
  PLAYER_MAX_POTIONS,
  PLAYER_POTION_HEAL,
  STAMINA_REGEN_DELAY,
  STAMINA_REGEN_RATE,
  ROLL_STAMINA_COST,
  JUMP_SPEED,
  GRAVITY,
  JUMP_STAMINA_COST,
  PARRY_WINDOW_DURATION,
  BLEED_METER_MAX,
  BLEED_DECAY_PER_SECOND,
  BLEED_DECAY_DELAY,
} from '../utils/constants.js';

const UP = new THREE.Vector3(0, 1, 0);

// Gameplay-owned player state. Never touches THREE.Mesh/Group directly —
// all visual representation is delegated to `this.view` (a CharacterView).
export class Player {
  constructor(scene, { position = new THREE.Vector3(0, 0, 0) } = {}) {
    this.view = new PrimitiveCharacterView(scene, { bodyColor: 0x3d7dca, accentColor: 0xe0c34a });

    this.position = position.clone();
    this.velocity = new THREE.Vector3();
    this.rotationY = 0;
    this.radius = PLAYER_RADIUS;
    this.height = PLAYER_HEIGHT;

    this.souls = 0;
    this.stats = { vigor: 1, endurance: 1, strength: 1 };
    this.maxHp = deriveMaxHp(this.stats.vigor);
    this.hp = this.maxHp;
    this.maxStamina = deriveMaxStamina(this.stats.endurance);
    this.stamina = this.maxStamina;
    this.attackMultiplier = deriveAttackMultiplier(this.stats.strength);
    this._staminaRegenDelay = 0;

    this.potions = PLAYER_MAX_POTIONS;
    this.maxPotions = PLAYER_MAX_POTIONS;

    this.equippedWeapon = WEAPONS[DEFAULT_WEAPON_ID];
    this.unlockedWeaponIds = [DEFAULT_WEAPON_ID];
    this.view.equipWeapon(this.equippedWeapon);
    this._rollTier = null;
    this._recomputeEquipLoad();

    this.bleedMeter = createBuildupMeter({
      max: BLEED_METER_MAX,
      decayPerSecond: BLEED_DECAY_PER_SECOND,
      decayDelay: BLEED_DECAY_DELAY,
    });

    this.isRolling = false;
    this.rollTimer = 0;
    this.rollDirection = new THREE.Vector3(0, 0, -1);
    this.iFrameActive = false;

    this.verticalVelocity = 0;
    this.isAirborne = false;

    this.isGuarding = false;
    this.parryWindowTimer = 0;
    this.isParryWindowOpen = false;

    this.isStaggered = false;
    this.staggerTimer = 0;

    // { phase: 'windup'|'active'|'recovery', timer, hitTargets: Set }
    this.attackState = null;

    this.isDead = false;
    this.externalSpeedMultiplier = 1; // set by world/zones.js (e.g. swamp slow)

    this.onDeath = null;
    this.onHealthChange = null;
    this.onPotionChange = null;
  }

  getCollisionCylinder() {
    return { position: this.position, radius: this.radius };
  }

  update(dt, input, world) {
    if (this.isDead) return;

    this._updateStamina(dt);
    this.bleedMeter.update(dt);
    this._updateStagger(dt);
    this._updateAttack(dt, input);
    this._updateGuard(dt, input);
    this._updateRoll(dt, input);
    this._updateJump(dt, input);
    this._updateWeaponSwitch(input);

    if (this.isStaggered) {
      this.view.setLocomotion({ speedNormalized: 0, grounded: true });
    } else if (this.isRolling) {
      this.position.addScaledVector(this.rollDirection, this._rollTier.speed * dt);
    } else {
      this._updateMovement(dt, input);
    }

    if (!this.isStaggered && input.wasJustPressed('KeyF')) {
      this.consumePotion();
    }

    const groundY = getGroundHeight(world.walkableMeshes, this.position.x, this.position.z, this.position.y);
    if (this.isAirborne) {
      this.verticalVelocity -= GRAVITY * dt;
      this.position.y += this.verticalVelocity * dt;
      if (this.position.y <= groundY) {
        this.position.y = groundY;
        this.isAirborne = false;
        this.verticalVelocity = 0;
      }
    } else {
      this.position.y = groundY;
    }

    this.view.syncTransform(this.position, this.rotationY);
    this.view.update(dt);
  }

  // Real vertical motion (gravity-integrated), not a cosmetic hop — separate
  // from the dodge roll, which stays on Space per the original design.
  _updateJump(dt, input) {
    if (this.isAirborne) return;
    if (!this._canStartAction()) return;
    if (!input.wasJustPressed('ShiftLeft')) return;
    if (this.stamina < JUMP_STAMINA_COST) return;

    this.verticalVelocity = JUMP_SPEED;
    this.isAirborne = true;
    this._spendStamina(JUMP_STAMINA_COST);
    this.view.playAction('jump');
  }

  _canStartAction() {
    return !this.attackState && !this.isRolling && !this.isGuarding && !this.isStaggered;
  }

  _updateStamina(dt) {
    if (this._staminaRegenDelay > 0) {
      this._staminaRegenDelay -= dt;
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + STAMINA_REGEN_RATE * dt);
    }
  }

  _spendStamina(amount) {
    this.stamina = Math.max(0, this.stamina - amount);
    this._staminaRegenDelay = STAMINA_REGEN_DELAY;
  }

  _updateStagger(dt) {
    if (!this.isStaggered) return;
    this.staggerTimer -= dt;
    if (this.staggerTimer <= 0) {
      this.isStaggered = false;
    }
  }

  _updateMovement(dt, input) {
    const move = input.getMoveVector();
    const hasInput = move.x !== 0 || move.z !== 0;

    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(UP, input.yaw);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(UP, input.yaw);

    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, -move.z)
      .addScaledVector(right, move.x);

    let speedNormalized = 0;
    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
      const baseSpeed = this.attackState
        ? PLAYER_MOVE_SPEED * 0.2
        : this.isGuarding
          ? PLAYER_MOVE_SPEED * 0.4
          : PLAYER_MOVE_SPEED;
      const speed = baseSpeed * this.externalSpeedMultiplier;
      this.position.addScaledVector(moveDir, speed * dt);
      speedNormalized = 1;

      const targetRotation = Math.atan2(moveDir.x, moveDir.z);
      this.rotationY = dampAngle(this.rotationY, targetRotation, PLAYER_TURN_SMOOTHING, dt);
    }

    this.rollDirection.set(Math.sin(this.rotationY), 0, Math.cos(this.rotationY));
    this.view.setLocomotion({ speedNormalized: hasInput ? speedNormalized : 0, grounded: true });
  }

  _startRoll(input) {
    // Direction is read straight from whatever WASD is held *this* frame,
    // not from `this.rollDirection` — that field is only refreshed inside
    // _updateMovement, which never runs once isRolling flips true this same
    // frame, so it would otherwise always replay last frame's stale facing
    // (i.e. every roll looked like a "forward" roll regardless of input).
    const move = input.getMoveVector();
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(UP, input.yaw);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(UP, input.yaw);
    const dir = new THREE.Vector3().addScaledVector(forward, -move.z).addScaledVector(right, move.x);

    if (dir.lengthSq() > 0) {
      dir.normalize();
      this.rollDirection.copy(dir);
      // Snap (no turn-smoothing) so the tumble animation's local-forward
      // axis actually lines up with the direction the player rolls in.
      this.rotationY = Math.atan2(dir.x, dir.z);
    } else {
      this.rollDirection.set(Math.sin(this.rotationY), 0, Math.cos(this.rotationY));
    }

    this.isRolling = true;
    this.rollTimer = 0;
    this.iFrameActive = false;
    this._spendStamina(ROLL_STAMINA_COST);
    this.view.playAction('roll');
  }

  _updateRoll(dt, input) {
    if (!this.isRolling) {
      if (this._canStartAction() && input.wasJustPressed('Space') && this.stamina >= ROLL_STAMINA_COST) {
        this._startRoll(input);
      }
      return;
    }
    const tier = this._rollTier;
    this.rollTimer += dt;
    this.iFrameActive = this.rollTimer >= tier.iframeStart && this.rollTimer <= tier.iframeEnd;
    if (this.rollTimer >= tier.duration) {
      this.isRolling = false;
      this.iFrameActive = false;
    }
  }

  // Left click = light attack (fast, cheap, weak). Middle click = heavy
  // attack (slow windup/recovery, costly, hits much harder) — see the
  // `light`/`heavy` move data on each weapon in combat/weapons.js.
  _updateAttack(dt, input) {
    if (!this.attackState) {
      if (!this._canStartAction()) return;

      const wantsHeavy = input.wasMouseJustPressed(1);
      const wantsLight = input.wasMouseJustPressed(0);
      if (!wantsHeavy && !wantsLight) return;

      const variant = wantsHeavy ? 'heavy' : 'light';
      const move = this.equippedWeapon[variant];
      if (this.stamina < move.staminaCost) return;

      this.attackState = { phase: 'windup', timer: 0, hitTargets: new Set(), variant, move };
      this._spendStamina(move.staminaCost);
      this.view.playAction(variant === 'heavy' ? 'attackHeavy' : 'attack');
      return;
    }

    const move = this.attackState.move;
    this.attackState.timer += dt;
    if (this.attackState.phase === 'windup' && this.attackState.timer >= move.windup) {
      this.attackState.phase = 'active';
      this.attackState.timer = 0;
    } else if (this.attackState.phase === 'active' && this.attackState.timer >= move.active) {
      this.attackState.phase = 'recovery';
      this.attackState.timer = 0;
    } else if (this.attackState.phase === 'recovery' && this.attackState.timer >= move.recovery) {
      this.attackState = null;
    }
  }

  _updateGuard(dt, input) {
    if (!this.isGuarding) {
      if (this._canStartAction() && input.isMouseDown(2)) {
        this.isGuarding = true;
        this.parryWindowTimer = PARRY_WINDOW_DURATION;
        this.isParryWindowOpen = true;
        this.view.setGuardPose(true);
      }
      return;
    }

    if (this.parryWindowTimer > 0) {
      this.parryWindowTimer -= dt;
      this.isParryWindowOpen = this.parryWindowTimer > 0;
    }

    if (!input.isMouseDown(2)) {
      this.isGuarding = false;
      this.isParryWindowOpen = false;
      this.view.setGuardPose(false);
    }
  }

  _updateWeaponSwitch(input) {
    if (!this._canStartAction() || !input.wasJustPressed('KeyQ')) return;
    if (this.unlockedWeaponIds.length < 2) return;

    const currentIndex = this.unlockedWeaponIds.indexOf(this.equippedWeapon.id);
    const nextId = this.unlockedWeaponIds[(currentIndex + 1) % this.unlockedWeaponIds.length];
    this.equipWeapon(nextId);
  }

  equipWeapon(id) {
    if (!this._canStartAction()) return false;
    if (!this.unlockedWeaponIds.includes(id)) return false;
    this.equippedWeapon = WEAPONS[id];
    this.view.equipWeapon(this.equippedWeapon);
    this._recomputeEquipLoad();
    return true;
  }

  unlockWeapon(id) {
    if (!this.unlockedWeaponIds.includes(id)) {
      this.unlockedWeaponIds.push(id);
    }
  }

  _recomputeEquipLoad() {
    const maxLoad = deriveMaxEquipLoad(this.stats.endurance);
    const loadRatio = this.equippedWeapon.weight / maxLoad;
    this._rollTier = getRollTier(loadRatio);
  }

  getAttackDamage() {
    return this.attackState.move.damage * this.attackMultiplier;
  }

  addSouls(amount) {
    this.souls += amount;
  }

  levelUpStat(statName) {
    const level = this.stats[statName];
    if (level === undefined) return false;
    const cost = soulsCostForLevel(level);
    if (this.souls < cost) return false;

    this.souls -= cost;
    this.stats[statName] = level + 1;

    this.maxHp = deriveMaxHp(this.stats.vigor);
    this.hp = Math.min(this.hp, this.maxHp);
    this.maxStamina = deriveMaxStamina(this.stats.endurance);
    this.stamina = Math.min(this.stamina, this.maxStamina);
    this.attackMultiplier = deriveAttackMultiplier(this.stats.strength);
    this._recomputeEquipLoad();
    return true;
  }

  enterGuardBreakStagger(duration) {
    this.isGuarding = false;
    this.isParryWindowOpen = false;
    this.parryWindowTimer = 0;
    this.isStaggered = true;
    this.staggerTimer = duration;
    this.view.setGuardPose(false);
    this.view.playAction('guardBreak');
  }

  onParrySuccess() {
    this.view.playAction('parrySuccess');
  }

  takeDamage(amount, sourcePos) {
    if (this.isDead || this.iFrameActive) return;

    this.hp = Math.max(0, this.hp - amount);
    this.onHealthChange?.(this.hp, this.maxHp);
    this.view.playAction('hit');

    if (sourcePos) {
      const knockback = new THREE.Vector3().subVectors(this.position, sourcePos).setY(0).normalize();
      this.position.addScaledVector(knockback, 0.6);
    }

    if (this.hp <= 0) {
      this._die();
    }
  }

  heal() {
    this.hp = this.maxHp;
    this.onHealthChange?.(this.hp, this.maxHp);
  }

  consumePotion() {
    if (this.potions <= 0 || this.isDead) return false;
    this.potions -= 1;
    this.hp = Math.min(this.maxHp, this.hp + PLAYER_POTION_HEAL);
    this.onPotionChange?.(this.potions, this.maxPotions);
    this.onHealthChange?.(this.hp, this.maxHp);
    return true;
  }

  refillPotions() {
    this.potions = this.maxPotions;
    this.onPotionChange?.(this.potions, this.maxPotions);
  }

  respawnAt(position) {
    this.position.copy(position);
    this.isDead = false;
    this.isRolling = false;
    this.isGuarding = false;
    this.isStaggered = false;
    this.attackState = null;
    this.stamina = this.maxStamina;
    this.view.playAction('reset');
    this.heal();
  }

  _die() {
    this.isDead = true;
    this.view.playAction('death');
    this.onDeath?.(this.position.clone());
  }
}

function dampAngle(current, target, smoothing, dt) {
  let delta = target - current;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  return current + delta * (1 - Math.exp(-smoothing * dt));
}
