import * as THREE from 'three';

const PICKUP_RADIUS = 1.2;
const BOB_HEIGHT = 0.12;
const BOB_SPEED = 2.4;
const SPIN_SPEED = 1.6;

// A floating low-poly gem that grants a weapon on player proximity. Used
// both for static mapData placements (the catacombs hidden weapon) and for
// weapons dropped dynamically at runtime (the bridge-guard reward).
export function createWeaponPickup(scene, { weaponId, pos, onCollect }) {
  const geometry = new THREE.OctahedronGeometry(0.35, 0);
  const material = new THREE.MeshStandardMaterial({
    color: 0xf0c968,
    flatShading: true,
    emissive: 0x4a3510,
  });
  const mesh = new THREE.Mesh(geometry, material);
  const baseY = pos[1] + 0.7;
  mesh.position.set(pos[0], baseY, pos[2]);
  mesh.castShadow = true;
  scene.add(mesh);

  let collected = false;
  let phase = 0;

  return {
    weaponId,
    position: mesh.position,
    isCollected: () => collected,

    update(dt, player) {
      if (collected) return;

      phase += dt;
      mesh.rotation.y += dt * SPIN_SPEED;
      mesh.position.y = baseY + Math.sin(phase * BOB_SPEED) * BOB_HEIGHT;

      const dx = player.position.x - mesh.position.x;
      const dz = player.position.z - mesh.position.z;
      if (Math.sqrt(dx * dx + dz * dz) < PICKUP_RADIUS) {
        collected = true;
        player.unlockWeapon(weaponId);
        mesh.visible = false;
        onCollect?.(weaponId);
      }
    },

    dispose() {
      geometry.dispose();
      material.dispose();
      scene.remove(mesh);
    },
  };
}
