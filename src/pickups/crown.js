import * as THREE from 'three';

const TOUCH_RADIUS = 1.4;

// The finish-line interactable: inert and invisible until the boss dies
// (activate()), then spins in place; touching it fires onTouch exactly once.
export function createCrown(scene, pos) {
  const geometry = new THREE.TorusGeometry(0.35, 0.12, 6, 8);
  const material = new THREE.MeshStandardMaterial({
    color: 0xffd54a,
    flatShading: true,
    emissive: 0x000000,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(pos[0], pos[1] + 1.0, pos[2]);
  mesh.rotation.x = Math.PI / 2;
  mesh.visible = false;
  scene.add(mesh);

  let active = false;
  let triggered = false;

  return {
    position: mesh.position,

    activate() {
      active = true;
      mesh.visible = true;
      material.emissive.setHex(0x664400);
    },

    update(dt, player, onTouch) {
      if (!active || triggered) return;
      mesh.rotation.z += dt * 1.2;

      const dx = player.position.x - mesh.position.x;
      const dz = player.position.z - mesh.position.z;
      if (Math.sqrt(dx * dx + dz * dz) < TOUCH_RADIUS) {
        triggered = true;
        onTouch?.();
      }
    },

    dispose() {
      geometry.dispose();
      material.dispose();
      scene.remove(mesh);
    },
  };
}
