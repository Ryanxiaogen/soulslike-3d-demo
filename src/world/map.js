import * as THREE from 'three';
import { MAP } from './mapData.js';
import { createGroundSlab } from './terrain.js';

const WALL_THICKNESS = 0.6;
const WALL_HEIGHT = 2.8;
const WALL_COLOR = 0x4a463f;
const ROOF_COLOR = 0x35322d;

// Reads the declarative MAP data and builds both the visible scene graph and
// the plain-data registries other systems need (walkable meshes for ground
// raycasting, colliders for pushout math, collider meshes for camera
// occlusion). Returns everything Stage 4+ systems (enemies, checkpoints,
// pickups) will place themselves relative to.
export function buildMap(scene) {
  const walkableMeshes = [];
  const colliderMeshes = [];
  const colliders = [];

  MAP.plots.forEach((plot, index) => {
    // Adjacent plots are authored with slightly overlapping XZ bounds (e.g.
    // every route's final segment overlaps the hub) so routes blend together
    // without a visible seam. Two coplanar top faces at the exact same Y
    // z-fight (flicker) since the depth test can't pick a winner. Biasing
    // each slab's Y by a fraction of a millimeter — far below gameplay or
    // ground-raycast precision — gives the rasterizer a deterministic one.
    const zFightBias = index * 0.001;
    const slab = createGroundSlab({
      pos: [plot.pos[0], plot.pos[1] + zFightBias, plot.pos[2]],
      size: plot.size,
      color: plot.color,
    });
    scene.add(slab);
    walkableMeshes.push(slab);

    if (plot.walls) {
      addSideWalls(scene, plot, colliderMeshes, colliders);
    }
    if (plot.roof) {
      addRoof(scene, plot);
    }
  });

  return {
    walkableMeshes,
    colliders,
    colliderMeshes,
    hazards: MAP.hazards,
    bonfires: MAP.bonfires,
    enemies: MAP.enemies,
    weaponPickups: MAP.weaponPickups,
    boss: MAP.boss,
    crown: MAP.crown,
    spawnPosition: MAP.spawn.position,
  };
}

function addSideWalls(scene, plot, colliderMeshes, colliders) {
  const [width, depth] = plot.size;
  const [px, py, pz] = plot.pos;
  const wallOffsetX = width / 2 + WALL_THICKNESS / 2;
  const wallCenterY = py + WALL_HEIGHT / 2;

  for (const side of [-1, 1]) {
    const wallX = px + side * wallOffsetX;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, depth),
      new THREE.MeshStandardMaterial({ color: WALL_COLOR, flatShading: true }),
    );
    wall.position.set(wallX, wallCenterY, pz);
    wall.castShadow = true;
    scene.add(wall);
    colliderMeshes.push(wall);

    colliders.push({
      type: 'box',
      position: new THREE.Vector3(wallX, wallCenterY, pz),
      rotY: 0,
      halfExtents: { x: WALL_THICKNESS / 2, z: depth / 2 },
    });
  }
}

function addRoof(scene, plot) {
  const [width, depth] = plot.size;
  const [px, py, pz] = plot.pos;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + WALL_THICKNESS * 2, 0.4, depth),
    new THREE.MeshStandardMaterial({ color: ROOF_COLOR, flatShading: true }),
  );
  roof.position.set(px, py + WALL_HEIGHT, pz);
  roof.castShadow = true;
  scene.add(roof);
}
