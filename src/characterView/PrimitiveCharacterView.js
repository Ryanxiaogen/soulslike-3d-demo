import * as THREE from 'three';
import { CharacterView } from './CharacterView.js';

const WALK_CYCLE_SPEED = 9;
const LIMB_SWING_ANGLE = 0.7;
const ACTION_DURATION = {
  attack: 0.35,
  attackHeavy: 0.6,
  roll: 0.45,
  jump: 0.3,
  hit: 0.25,
  death: 0.6,
  parrySuccess: 0.3,
  guardBreak: 0.5,
};
const HAND_Y = -0.55; // local Y along the right-arm pivot where the weapon mounts
const WEAPON_MATERIAL = new THREE.MeshStandardMaterial({ color: 0xb8b8bf, flatShading: true });

// Low-poly humanoid built entirely from Three.js primitives: a capsule
// torso, a spherical head, and four pivoted cylinder limbs. Locomotion is a
// simple sine-wave swing; one-shot actions ('attack'/'roll'/'hit'/'death')
// are cosmetic tweens layered on top. None of this feeds back into gameplay
// timing (see CharacterView.js).
export class PrimitiveCharacterView extends CharacterView {
  constructor(scene, { bodyColor = 0x3d7dca, accentColor = 0xd8b34a, scale = 1 } = {}) {
    super(scene);

    this._root = new THREE.Group();
    this._walkPhase = 0;
    this._speedNormalized = 0;
    this._action = null; // { name, timer, duration }

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, flatShading: true });
    const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, flatShading: true });
    this._bodyMat = bodyMat;
    this._accentMat = accentMat;

    this.torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 2, 8), bodyMat);
    this.torso.position.y = 1.05;
    this.torso.castShadow = true;
    this._root.add(this.torso);

    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), accentMat);
    this.head.position.y = 1.68;
    this.head.castShadow = true;
    this._root.add(this.head);

    this.leftArmPivot = this._buildLimbPivot(bodyMat, 0.09, 0.55, new THREE.Vector3(-0.42, 1.35, 0));
    this.rightArmPivot = this._buildLimbPivot(bodyMat, 0.09, 0.55, new THREE.Vector3(0.42, 1.35, 0));
    this.leftLegPivot = this._buildLimbPivot(accentMat, 0.11, 0.65, new THREE.Vector3(-0.16, 0.65, 0));
    this.rightLegPivot = this._buildLimbPivot(accentMat, 0.11, 0.65, new THREE.Vector3(0.16, 0.65, 0));

    this._weaponMesh = null;
    this._guarding = false;

    this._root.scale.setScalar(scale);
    scene.add(this._root);
  }

  _buildLimbPivot(material, radius, length, position) {
    const pivot = new THREE.Group();
    pivot.position.copy(position);

    const limb = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.85, length, 6), material);
    limb.position.y = -length / 2;
    limb.castShadow = true;
    pivot.add(limb);

    this._root.add(pivot);
    return pivot;
  }

  get root() {
    return this._root;
  }

  syncTransform(position, rotationY) {
    this._root.position.copy(position);
    this._root.rotation.y = rotationY;
  }

  setLocomotion({ speedNormalized = 0 }) {
    this._speedNormalized = speedNormalized;
  }

  playAction(name) {
    if (name === 'reset') {
      // Instantly clears any lingering one-shot pose (e.g. the death fall)
      // for respawn/resetToSpawn — not itself a timed action.
      this._root.rotation.z = 0;
      this._root.rotation.x = 0;
      this._root.scale.set(1, 1, 1);
      this.torso.position.x = 0;
      this.rightArmPivot.rotation.z = 0;
      this._bodyMat.emissive.setRGB(0, 0, 0);
      this._accentMat.emissive.setRGB(0, 0, 0);
      this._action = null;
      return;
    }
    const duration = ACTION_DURATION[name] ?? 0.3;
    this._action = { name, timer: 0, duration };
  }

  setHealthRatio(_ratio) {
    // Primitive view has no attached health bar; enemy health bars are
    // handled separately by combat/healthBar.js.
  }

  setGuardPose(active) {
    this._guarding = active;
  }

  equipWeapon(weaponDef) {
    if (this._weaponMesh) {
      this.rightArmPivot.remove(this._weaponMesh);
      this._weaponMesh.traverse((obj) => obj.geometry?.dispose());
      this._weaponMesh = null;
    }
    if (!weaponDef) return;

    const group = new THREE.Group();
    switch (weaponDef.viewId) {
      case 'greatsword':
        addBladeWithGuard(group, 0.14, 0.95, 0.32);
        break;
      case 'daggers':
        addBladeWithGuard(group, 0.05, 0.32, 0.14, -0.08);
        addBladeWithGuard(group, 0.05, 0.32, 0.14, 0.08);
        break;
      case 'shortsword':
      default:
        addBladeWithGuard(group, 0.08, 0.6, 0.22);
        break;
    }
    group.position.set(0, HAND_Y, 0.06);
    this.rightArmPivot.add(group);
    this._weaponMesh = group;
  }

  update(dt) {
    this._walkPhase += dt * WALK_CYCLE_SPEED * this._speedNormalized;
    const swing = Math.sin(this._walkPhase) * LIMB_SWING_ANGLE * this._speedNormalized;

    this.leftArmPivot.rotation.x = swing;
    this.rightArmPivot.rotation.x = -swing;
    this.leftLegPivot.rotation.x = -swing;
    this.rightLegPivot.rotation.x = swing;

    this._updateAction(dt);

    if (this._guarding && !this._action) {
      this.leftArmPivot.rotation.x = -1.4;
      this.rightArmPivot.rotation.x = -1.1;
    }
  }

  _updateAction(dt) {
    if (!this._action) return;
    this._action.timer += dt;
    const t = Math.min(this._action.timer / this._action.duration, 1);

    if (this._action.name === 'attack') {
      // Light: a quick, fairly straight overhead-to-forward slash.
      const swing = Math.sin(t * Math.PI) * 2.1;
      this.rightArmPivot.rotation.x = -swing;
      this.rightArmPivot.rotation.z = Math.sin(t * Math.PI) * 0.5;
    } else if (this._action.name === 'attackHeavy') {
      // Heavy: a bigger wind-up-then-slam diagonal cleave — slower and much
      // wider than the light swing so the two moves read as distinct.
      const swing = Math.sin(t * Math.PI) * 2.9;
      this.rightArmPivot.rotation.x = -swing;
      this.rightArmPivot.rotation.z = -0.9 + Math.sin(t * Math.PI) * 1.3;
      this._root.rotation.y += Math.sin(t * Math.PI) * 0.12;
    } else if (this._action.name === 'jump') {
      // Brief crouch-and-extend on takeoff; the actual airtime is driven by
      // real gravity in player.js, not by this cosmetic's duration.
      const crouch = Math.sin(t * Math.PI) * 0.18;
      this._root.scale.set(1, 1 - crouch, 1);
      this.leftLegPivot.rotation.x = crouch * 1.5;
      this.rightLegPivot.rotation.x = crouch * 1.5;
    } else if (this._action.name === 'roll') {
      // Full forward tumble plus a hop arc so it reads as an actual roll
      // rather than a squash-in-place.
      this._root.rotation.x = -t * Math.PI * 2;
      this._root.position.y += Math.sin(t * Math.PI) * 0.4;
      this._root.scale.set(1.1, 1 - 0.15 * Math.sin(t * Math.PI), 1.1);
    } else if (this._action.name === 'hit') {
      const shake = Math.sin(t * Math.PI * 6) * 0.05 * (1 - t);
      this.torso.position.x = shake;
      const flash = 1 - t;
      this._bodyMat.emissive.setRGB(flash, flash, flash);
      this._accentMat.emissive.setRGB(flash, flash, flash);
    } else if (this._action.name === 'death') {
      this._root.rotation.z = -(Math.PI / 2) * t;
    } else if (this._action.name === 'parrySuccess') {
      this.leftArmPivot.rotation.x = -1.2 * Math.sin(t * Math.PI);
    } else if (this._action.name === 'guardBreak') {
      this._root.rotation.z = 0.25 * Math.sin(t * Math.PI * 3) * (1 - t);
    }

    if (t >= 1) {
      if (this._action.name === 'attack' || this._action.name === 'attackHeavy') {
        this.rightArmPivot.rotation.z = 0;
      }
      if (this._action.name === 'roll') {
        this._root.scale.set(1, 1, 1);
        this._root.rotation.x = 0;
      }
      if (this._action.name === 'jump') {
        this._root.scale.set(1, 1, 1);
      }
      if (this._action.name === 'hit') {
        this.torso.position.x = 0;
        this._bodyMat.emissive.setRGB(0, 0, 0);
        this._accentMat.emissive.setRGB(0, 0, 0);
      }
      if (this._action.name === 'guardBreak') this._root.rotation.z = 0;
      this._action = null;
    }
  }

  dispose() {
    this._root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    this.scene.remove(this._root);
  }
}

// Builds a simple low-poly blade + crossguard, hilt-up along local +Y,
// optionally offset along local X (used for the dual-dagger view).
function addBladeWithGuard(parentGroup, bladeWidth, bladeLength, guardWidth, xOffset = 0) {
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(bladeWidth, bladeLength, bladeWidth * 0.6),
    WEAPON_MATERIAL,
  );
  blade.position.set(xOffset, bladeLength / 2, 0);
  blade.castShadow = true;
  parentGroup.add(blade);

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(guardWidth, bladeWidth, bladeWidth),
    WEAPON_MATERIAL,
  );
  guard.position.set(xOffset, 0, 0);
  guard.castShadow = true;
  parentGroup.add(guard);
}
