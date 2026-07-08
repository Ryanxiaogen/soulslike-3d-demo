import * as THREE from 'three';
import { clamp } from '../utils/mathUtils.js';

const DOWN = new THREE.Vector3(0, -1, 0);
const RAY_START_HEIGHT = 50;
const raycaster = new THREE.Raycaster();

// Casts straight down from above (x, z) onto the walkable meshes and returns
// the world-space Y of the highest surface hit, or `fallback` if nothing was
// hit (e.g. the player walked off the edge of a cliff route).
export function getGroundHeight(walkableMeshes, x, z, fallback = 0) {
  raycaster.set(new THREE.Vector3(x, RAY_START_HEIGHT, z), DOWN);
  const hits = raycaster.intersectObjects(walkableMeshes, false);
  return hits.length > 0 ? hits[0].point.y : fallback;
}

// Pushes `position` (mutated in place, XZ only) out of every collider it
// overlaps. Colliders are plain data: { type: 'cylinder', position, radius }
// or { type: 'box', position, rotY, halfExtents: {x, z} }. Brute-force over
// all colliders each fixed step — fine at this map's scale (a few dozen).
export function resolveCollisions(position, radius, colliders) {
  for (const collider of colliders) {
    if (collider.type === 'cylinder') {
      resolveCylinderCylinder(position, radius, collider);
    } else if (collider.type === 'box') {
      resolveCylinderBox(position, radius, collider);
    }
  }
}

function resolveCylinderCylinder(position, radius, collider) {
  const dx = position.x - collider.position.x;
  const dz = position.z - collider.position.z;
  const distSq = dx * dx + dz * dz;
  const minDist = radius + collider.radius;
  if (distSq < minDist * minDist && distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const overlap = minDist - dist;
    position.x += (dx / dist) * overlap;
    position.z += (dz / dist) * overlap;
  }
}

// Rotation convention matches THREE.js's Y-axis rotation (verified against
// Vector3.applyAxisAngle): world = R(rotY) * local, where
//   x' =  x*cos(rotY) + z*sin(rotY)
//   z' = -x*sin(rotY) + z*cos(rotY)
// so world-delta -> local uses the transpose (R is orthogonal).
function resolveCylinderBox(position, radius, collider) {
  const { position: c, rotY = 0, halfExtents } = collider;
  const dx = position.x - c.x;
  const dz = position.z - c.z;
  const cosT = Math.cos(rotY);
  const sinT = Math.sin(rotY);

  const localX = cosT * dx - sinT * dz;
  const localZ = sinT * dx + cosT * dz;

  const clampedX = clamp(localX, -halfExtents.x, halfExtents.x);
  const clampedZ = clamp(localZ, -halfExtents.z, halfExtents.z);
  const deltaX = localX - clampedX;
  const deltaZ = localZ - clampedZ;
  const distSq = deltaX * deltaX + deltaZ * deltaZ;

  if (distSq < radius * radius) {
    const dist = Math.sqrt(distSq) || 1e-6;
    const overlap = radius - dist;
    const pushLocalX = (deltaX / dist) * overlap;
    const pushLocalZ = (deltaZ / dist) * overlap;

    // rotate the push vector back into world space (forward R, not transpose)
    position.x += cosT * pushLocalX + sinT * pushLocalZ;
    position.z += -sinT * pushLocalX + cosT * pushLocalZ;
  }
}
