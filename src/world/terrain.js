import * as THREE from 'three';

const SLAB_THICKNESS = 0.5;

// A single walkable "slab": a thin box whose TOP face sits at `pos[1]`.
// Used by map.js for every ground surface (plain, paths, bridge deck,
// corridor floors) so the downward ground-height raycast always has a solid
// top face to hit, regardless of shape or elevation.
export function createGroundSlab({ pos, size, color }) {
  const geometry = new THREE.BoxGeometry(size[0], SLAB_THICKNESS, size[1]);
  const material = new THREE.MeshStandardMaterial({ color, flatShading: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(pos[0], pos[1] - SLAB_THICKNESS / 2, pos[2]);
  mesh.receiveShadow = true;
  return mesh;
}
