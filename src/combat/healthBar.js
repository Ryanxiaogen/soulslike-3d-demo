import * as THREE from 'three';

const CANVAS_WIDTH = 128;
const CANVAS_HEIGHT = 16;
const HEIGHT_OFFSET = 2.2;

// A billboard Sprite backed by a CanvasTexture, redrawn only when the health
// ratio actually changes (not every frame). Used for enemy/boss health bars
// floating above their heads; auto-faces the camera for free via Sprite.
export function createHealthBar() {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);

  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.2, 0.15, 1);
  sprite.renderOrder = 999;

  let lastRatio = -1;

  function redraw(ratio) {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = ratio > 0.3 ? '#c23b3b' : '#7a1f1f';
    ctx.fillRect(2, 2, (CANVAS_WIDTH - 4) * Math.max(0, ratio), CANVAS_HEIGHT - 4);
    texture.needsUpdate = true;
  }
  redraw(1);

  return {
    sprite,
    update(position, ratio) {
      sprite.position.set(position.x, position.y + HEIGHT_OFFSET, position.z);
      if (Math.abs(ratio - lastRatio) > 0.001) {
        redraw(ratio);
        lastRatio = ratio;
      }
    },
    setVisible(visible) {
      sprite.visible = visible;
    },
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}
