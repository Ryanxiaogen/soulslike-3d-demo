import { CAMERA_MOUSE_SENSITIVITY, CAMERA_PITCH_MIN, CAMERA_PITCH_MAX } from '../utils/constants.js';
import { clamp } from '../utils/mathUtils.js';

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;

    this.keysDown = new Set();
    this.justPressed = new Set(); // edge-triggered, cleared every fixed step
    this.mouseDown = new Set(); // continuous, NOT edge-cleared
    this.mouseJustPressed = new Set();
    this.mouseJustReleased = new Set();

    this.yaw = 0;
    this.pitch = 0.35;
    this.pointerLocked = false;

    this._pendingJustPressed = new Set();
    this._pendingMouseJustPressed = new Set();
    this._pendingMouseJustReleased = new Set();

    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => this._onKeyUp(e));
    window.addEventListener('mousemove', (e) => this._onMouseMove(e));
    window.addEventListener('mousedown', (e) => this._onMouseDown(e));
    window.addEventListener('mouseup', (e) => this._onMouseUp(e));
    canvas.addEventListener('click', () => canvas.requestPointerLock());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
    });
  }

  _onMouseDown(e) {
    if (!this.pointerLocked) return;
    // Button 1 (middle click, used for the heavy attack) triggers the
    // browser's autoscroll cursor by default — swallow it.
    if (e.button === 1) e.preventDefault();
    this.mouseDown.add(e.button);
    this._pendingMouseJustPressed.add(e.button);
  }

  _onMouseUp(e) {
    this.mouseDown.delete(e.button);
    this._pendingMouseJustReleased.add(e.button);
  }

  isMouseDown(button) {
    return this.mouseDown.has(button);
  }

  wasMouseJustPressed(button) {
    return this.mouseJustPressed.has(button);
  }

  wasMouseJustReleased(button) {
    return this.mouseJustReleased.has(button);
  }

  _onKeyDown(e) {
    if (!this.keysDown.has(e.code)) {
      this._pendingJustPressed.add(e.code);
    }
    this.keysDown.add(e.code);
  }

  _onKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  _onMouseMove(e) {
    if (!this.pointerLocked) return;
    this.yaw -= e.movementX * CAMERA_MOUSE_SENSITIVITY;
    this.pitch = clamp(
      this.pitch + e.movementY * CAMERA_MOUSE_SENSITIVITY,
      CAMERA_PITCH_MIN,
      CAMERA_PITCH_MAX,
    );
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasJustPressed(code) {
    return this.justPressed.has(code);
  }

  getMoveVector() {
    let x = 0;
    let z = 0;
    if (this.isDown('KeyW')) z -= 1;
    if (this.isDown('KeyS')) z += 1;
    if (this.isDown('KeyA')) x -= 1;
    if (this.isDown('KeyD')) x += 1;
    return { x, z };
  }

  // Called once per fixed step: promotes this frame's key/mouse-down events
  // into the edge-triggered sets consumed by gameplay, then clears them.
  snapshotEdges() {
    this.justPressed = this._pendingJustPressed;
    this._pendingJustPressed = new Set();
    this.mouseJustPressed = this._pendingMouseJustPressed;
    this._pendingMouseJustPressed = new Set();
    this.mouseJustReleased = this._pendingMouseJustReleased;
    this._pendingMouseJustReleased = new Set();
  }
}
