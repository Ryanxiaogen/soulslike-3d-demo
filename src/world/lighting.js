import * as THREE from 'three';

const SHADOW_MAP_SIZE = 1024;
const SKY_TOP_COLOR = new THREE.Color(0x2b2447);
const SKY_HORIZON_COLOR = new THREE.Color(0xff9a56);

// Cheap "dusk sky dome": a low-poly sphere with vertex colors lerped from a
// deep indigo zenith to a warm orange horizon. Scene fog is set to match the
// horizon color so distant terrain blends into the sky instead of a hard cut.
export function createDuskSky(scene) {
  const geometry = new THREE.SphereGeometry(400, 16, 12);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i) / 400; // -1 (bottom) .. 1 (top)
    const t = THREE.MathUtils.clamp(y * 0.5 + 0.5, 0, 1);
    color.copy(SKY_HORIZON_COLOR).lerp(SKY_TOP_COLOR, t);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
  });

  const sky = new THREE.Mesh(geometry, material);
  scene.add(sky);

  scene.fog = new THREE.Fog(SKY_HORIZON_COLOR.getHex(), 40, 180);

  return sky;
}

export function createDuskLighting(scene) {
  const ambient = new THREE.AmbientLight(0x4a4066, 0.6);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffb87a, 1.4);
  sun.position.set(-30, 40, -20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 150;
  sun.shadow.camera.left = -60;
  sun.shadow.camera.right = 60;
  sun.shadow.camera.top = 60;
  sun.shadow.camera.bottom = -60;
  sun.shadow.bias = -0.002;
  scene.add(sun);
  scene.add(sun.target);

  return { ambient, sun };
}

export function createBonfireLight(position) {
  const light = new THREE.PointLight(0xff8a3d, 0, 12, 2);
  light.position.copy(position);
  light.castShadow = false;
  return light;
}
