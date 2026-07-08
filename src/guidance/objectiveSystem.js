import * as THREE from 'three';

// Derives the single "current objective" from session state: next unlit
// bonfire -> boss (once all bonfires are lit) -> crown (once the boss is
// defeated). Pure read of gameState/world data; no THREE side effects here
// beyond wrapping plain position arrays into Vector3.
export function createObjectiveSystem({ gameState, world }) {
  const bossPosition = new THREE.Vector3(...world.boss.pos);
  const crownPosition = new THREE.Vector3(...world.crown.pos);

  function getCurrentObjective() {
    const unlitBonfire = gameState.bonfires.find((b) => !b.isLit());
    if (unlitBonfire) {
      return { label: `前往篝火 · ${unlitBonfire.id}`, position: unlitBonfire.position };
    }
    if (!gameState.bossDefeated) {
      return { label: '击败城堡Boss', position: bossPosition };
    }
    return { label: '触碰王冠 · 通关', position: crownPosition };
  }

  return { getCurrentObjective };
}
