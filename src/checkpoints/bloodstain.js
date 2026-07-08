import * as THREE from 'three';

const PROXIMITY_RADIUS = 1.3;

// The classic "bloodstain" death marker: holds the souls the player was
// carrying at death. Reclaimed by walking back to it; destroyed (souls lost
// forever) if the player dies again before reaching it — see
// checkpoints/gameState.js for that state transition.
export function createBloodstain(scene, position, soulsAmount) {
  const geometry = new THREE.SphereGeometry(0.28, 8, 6);
  const material = new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.75 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.position.y += 0.5;
  scene.add(mesh);

  let phase = 0;

  return {
    soulsAmount,
    position: mesh.position,

    update(dt) {
      phase += dt;
      mesh.rotation.y += dt * 1.2;
      mesh.material.opacity = 0.55 + Math.sin(phase * 2.5) * 0.2;
    },

    checkProximity(playerPos) {
      return playerPos.distanceTo(mesh.position) < PROXIMITY_RADIUS;
    },

    dispose() {
      geometry.dispose();
      material.dispose();
      scene.remove(mesh);
    },
  };
}
