// Abstract visual boundary between gameplay code and the actual 3D
// representation. Gameplay (player.js, enemy.js, enemyAI.js) must only ever
// call methods on this interface — never touch a THREE.Mesh/Group directly.
// That is what lets a future GLTFCharacterView (GLTFLoader + Mixamo
// AnimationMixer) get dropped in without changing any gameplay code.
export class CharacterView {
  constructor(scene) {
    if (new.target === CharacterView) {
      throw new Error('CharacterView is abstract; use a concrete subclass.');
    }
    this.scene = scene;
  }

  // THREE.Group anchor — gameplay code may read this for camera targeting
  // but should not mutate it directly; use syncTransform instead.
  get root() {
    throw new Error('CharacterView.root not implemented');
  }

  // Called every fixed step by gameplay code to push the authoritative
  // simulation transform into the visual representation.
  syncTransform(_position, _rotationY) {
    throw new Error('CharacterView.syncTransform not implemented');
  }

  // Drives idle/run blending purely from gameplay-owned state.
  setLocomotion(_state) {
    throw new Error('CharacterView.setLocomotion not implemented');
  }

  // Advances the view's own cosmetic animation clock (walk-cycle phase,
  // in-flight one-shot action tweens). Independent of gameplay timing.
  update(_dt) {
    throw new Error('CharacterView.update not implemented');
  }

  // Fire-and-forget cosmetic cue. Gameplay timing (hit windows, i-frames)
  // must never be derived from this call or its animation duration.
  // name: 'attack' | 'roll' | 'hit' | 'death' | 'parrySuccess' | 'guardBreak'
  playAction(_name) {
    throw new Error('CharacterView.playAction not implemented');
  }

  // Cosmetic pose toggle only — gameplay's `isGuarding` flag is authoritative.
  setGuardPose(_active) {
    throw new Error('CharacterView.setGuardPose not implemented');
  }

  // Mounts/replaces the right-hand weapon mesh keyed off weaponDef.viewId.
  // Gameplay only ever passes the data-driven weapon def in — never a mesh.
  equipWeapon(_weaponDef) {
    throw new Error('CharacterView.equipWeapon not implemented');
  }

  setHealthRatio(_ratio) {
    // optional: only views with an attached health bar need to implement this
  }

  dispose() {
    throw new Error('CharacterView.dispose not implemented');
  }
}
