import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const HEIGHT_OFFSET = 2.6;
const FORWARD_OFFSET = 0.9;

// A golden additive-blended cone + shaft above the player, oriented toward
// the current objective's horizontal direction only — a compass needle, not
// a waypoint path. guidance/objectiveSystem.js decides *what* the objective
// is; this module only ever points at it. Sized to read clearly even at
// third-person camera distance, since a subtle indicator is as good as none.
export function createGuidanceBeam(scene, player) {
  const group = new THREE.Group();

  const headGeometry = new THREE.ConeGeometry(0.24, 0.7, 8);
  const shaftGeometry = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffcf6b,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const head = new THREE.Mesh(headGeometry, material);
  head.position.y = 0.45;
  group.add(head);

  const shaft = new THREE.Mesh(shaftGeometry, material);
  shaft.position.y = -0.35;
  group.add(shaft);

  const beam = group;
  scene.add(beam);

  let phase = 0;
  const direction = new THREE.Vector3();
  const anchor = new THREE.Vector3();

  return {
    update(dt, objectivePosition) {
      phase += dt;

      direction.subVectors(objectivePosition, player.position);
      direction.y = 0;
      if (direction.lengthSq() < 1e-6) return;
      direction.normalize();

      anchor.copy(player.position);
      anchor.y += HEIGHT_OFFSET;
      anchor.addScaledVector(direction, FORWARD_OFFSET);
      beam.position.copy(anchor);
      beam.quaternion.setFromUnitVectors(UP, direction);

      material.opacity = 0.65 + Math.sin(phase * 4) * 0.25;
    },

    dispose() {
      headGeometry.dispose();
      shaftGeometry.dispose();
      material.dispose();
      scene.remove(beam);
    },
  };
}
