import * as THREE from 'three';
import { createBonfireLight } from '../world/lighting.js';

const APPROACH_RADIUS = 6;
const TOUCH_RADIUS = 1.6;
const LIT_INTENSITY = 1.8;

// A bonfire checkpoint: approaching lights it, touching it (once lit) heals
// the player and marks it as the active respawn point. checkpoints/gameState.js
// owns the actual heal/respawn/level-up decisions; this module is just the
// world object + proximity queries.
export function createBonfire(scene, def) {
  const position = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
  let lit = !!def.startLit;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.6, 0.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x3a2f28, flatShading: true }),
  );
  base.position.copy(position);
  base.position.y += 0.2;
  base.castShadow = true;
  scene.add(base);

  const flameMaterial = new THREE.MeshStandardMaterial({
    color: 0xff9d3d,
    emissive: 0xff6a1a,
    emissiveIntensity: lit ? 1 : 0,
    flatShading: true,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 6), flameMaterial);
  flame.position.copy(position);
  flame.position.y += 0.6;
  scene.add(flame);

  const light = createBonfireLight(position);
  light.intensity = lit ? LIT_INTENSITY : 0;
  scene.add(light);

  let flickerPhase = 0;

  return {
    id: def.id,
    position,
    isLit: () => lit,

    lightUp() {
      if (lit) return;
      lit = true;
      flameMaterial.emissiveIntensity = 1;
      light.intensity = LIT_INTENSITY;
    },

    inApproachRange(playerPos) {
      return playerPos.distanceTo(position) < APPROACH_RADIUS;
    },

    inTouchRange(playerPos) {
      return playerPos.distanceTo(position) < TOUCH_RADIUS;
    },

    update(dt) {
      if (!lit) return;
      flickerPhase += dt;
      light.intensity = LIT_INTENSITY + Math.sin(flickerPhase * 9) * 0.15;
    },

    dispose() {
      scene.remove(base);
      scene.remove(flame);
      scene.remove(light);
      base.geometry.dispose();
      base.material.dispose();
      flame.geometry.dispose();
      flameMaterial.dispose();
    },
  };
}
