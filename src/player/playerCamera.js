import * as THREE from 'three';
import { damp } from '../utils/mathUtils.js';
import {
  CAMERA_DISTANCE,
  CAMERA_MIN_DISTANCE,
  CAMERA_HEIGHT_OFFSET,
  CAMERA_FOLLOW_SMOOTHING,
  CAMERA_COLLISION_PADDING,
} from '../utils/constants.js';

const pivotOffset = new THREE.Vector3(0, CAMERA_HEIGHT_OFFSET, 0);
const desiredPosition = new THREE.Vector3();
const pivot = new THREE.Vector3();
const rayDir = new THREE.Vector3();

// Third-person orbit rig: yaw/pitch come from InputManager (pointer-lock
// mouse deltas). Raycasts from the pivot toward the desired camera position
// each frame to pull the camera in when it would otherwise clip through
// world geometry (wired up once world colliders exist in Stage 3).
export class PlayerCamera {
  constructor(camera) {
    this.camera = camera;
    this.raycaster = new THREE.Raycaster();
    this.currentDistance = CAMERA_DISTANCE;
    this._shakeMagnitude = 0;
  }

  // Impact feedback for landing/taking a hit (see combat/combat.js's return
  // value). Additive so simultaneous hits stack instead of resetting.
  triggerShake(magnitude) {
    this._shakeMagnitude = Math.min(this._shakeMagnitude + magnitude, 0.5);
  }

  update(realDt, player, input, collidables = []) {
    pivot.copy(player.position).add(pivotOffset);

    const elevation = input.pitch;
    const horizontalDistance = CAMERA_DISTANCE * Math.cos(elevation);
    const height = CAMERA_DISTANCE * Math.sin(elevation);

    desiredPosition.set(
      pivot.x + horizontalDistance * Math.sin(input.yaw),
      pivot.y + height,
      pivot.z + horizontalDistance * Math.cos(input.yaw),
    );

    let targetDistance = CAMERA_DISTANCE;
    if (collidables.length > 0) {
      rayDir.subVectors(desiredPosition, pivot);
      const fullDistance = rayDir.length();
      rayDir.normalize();
      this.raycaster.set(pivot, rayDir);
      this.raycaster.far = fullDistance;
      const hits = this.raycaster.intersectObjects(collidables, true);
      if (hits.length > 0) {
        targetDistance = Math.max(CAMERA_MIN_DISTANCE, hits[0].distance - CAMERA_COLLISION_PADDING);
      }
    }

    this.currentDistance = damp(this.currentDistance, targetDistance, CAMERA_FOLLOW_SMOOTHING, realDt);
    const scale = this.currentDistance / CAMERA_DISTANCE;

    this.camera.position.set(
      pivot.x + (desiredPosition.x - pivot.x) * scale,
      pivot.y + (desiredPosition.y - pivot.y) * scale,
      pivot.z + (desiredPosition.z - pivot.z) * scale,
    );

    if (this._shakeMagnitude > 0.0005) {
      this.camera.position.x += (Math.random() - 0.5) * this._shakeMagnitude;
      this.camera.position.y += (Math.random() - 0.5) * this._shakeMagnitude;
      this.camera.position.z += (Math.random() - 0.5) * this._shakeMagnitude;
      this._shakeMagnitude *= Math.max(0, 1 - realDt * 12);
    } else {
      this._shakeMagnitude = 0;
    }

    this.camera.lookAt(pivot);
  }
}
