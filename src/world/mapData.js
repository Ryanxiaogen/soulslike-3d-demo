// Fully declarative south-to-north level layout. No THREE code lives here —
// world/map.js reads this data and builds both the visible meshes and the
// collision/hazard registries from it in one pass.
//
// Z decreases going north (spawn plain at high +Z, castle boss room at
// large -Z). Every `plots` entry is a flat rectangular surface: {pos:[x,y,z]
// is the CENTER of its top surface, size:[width(X), depth(Z)]}. `walls:true`
// adds side colliders (keeps the player on a narrow lane); `roof:true` also
// caps it with a ceiling mesh (enclosed corridor). Plain open areas have
// neither.

export const MAP = {
  spawn: { position: [0, 0, 32] },

  plots: [
    // --- south spawn plain ---
    { id: 'plain', pos: [0, 0, 25], size: [44, 50], color: 0x3a6b4a },

    // --- west route: narrow cliff path (safest, longest), gentle zigzag ---
    { id: 'westPath1', pos: [-16, 0, -4], size: [8, 26], color: 0x555a4a, walls: true },
    { id: 'westPath2', pos: [-14, 0, -22], size: [8, 26], color: 0x555a4a, walls: true },
    { id: 'westPath3', pos: [-16, 0, -40], size: [8, 26], color: 0x555a4a, walls: true },
    { id: 'westPath4', pos: [-14, 0, -58], size: [8, 26], color: 0x555a4a, walls: true },
    { id: 'westPath5', pos: [-15, 0, -76], size: [8, 20], color: 0x555a4a, walls: true },

    // --- center route: stone bridge (elevated, safe) over poison swamp ---
    { id: 'swamp', pos: [0, 0, -40], size: [30, 90], color: 0x4a4a2a },
    { id: 'bridgeDeck', pos: [0, 1.5, -40], size: [4, 84], color: 0x8a7a63 },

    // --- east route: enclosed catacombs maze (roofed corridor) ---
    { id: 'catacomb1', pos: [16, 0, -4], size: [8, 26], color: 0x55504a, walls: true, roof: true },
    { id: 'catacomb2', pos: [14, 0, -22], size: [8, 26], color: 0x55504a, walls: true, roof: true },
    { id: 'catacomb3', pos: [16, 0, -40], size: [8, 26], color: 0x55504a, walls: true, roof: true },
    { id: 'catacomb4', pos: [14, 0, -58], size: [8, 26], color: 0x55504a, walls: true, roof: true },
    { id: 'catacomb5', pos: [15, 0, -76], size: [8, 20], color: 0x55504a, walls: true, roof: true },
    { id: 'catacombNook', pos: [20, 0, -30], size: [10, 14], color: 0x4d463f, walls: true, roof: true },

    // --- convergence hub + approach + boss room ---
    { id: 'hub', pos: [0, 0, -90], size: [36, 26], color: 0x3f5a42 },
    { id: 'approach', pos: [0, 0, -118], size: [16, 36], color: 0x46433d },
    { id: 'bossRoom', pos: [0, 0, -155], size: [36, 42], color: 0x3d3a36 },
  ],

  hazards: [
    // Swamp hurts + slows below the bridge deck height; standing on the
    // deck itself (y=1.5) is safe.
    {
      id: 'swampHazard',
      label: '剧毒沼泽',
      bounds: { minX: -15, maxX: 15, minZ: -85, maxZ: 5 },
      dps: 8,
      slowFactor: 0.5,
      maxY: 1.0,
    },
  ],

  bonfires: [
    { id: 'spawn', pos: [0, 0, 32], startLit: true },
    { id: 'hub', pos: [4, 0, -90] },
    { id: 'preBoss', pos: [0, 0, -122] },
  ],

  enemies: [
    { kind: 'bridgeGuard', pos: [1, 1.5, -15], rotY: 0 },
    { kind: 'bridgeGuard', pos: [-1, 1.5, -60], rotY: Math.PI },
    { kind: 'catacombDweller', pos: [16, 0, -10], rotY: Math.PI },
    { kind: 'catacombDweller', pos: [14, 0, -55], rotY: 0 },
  ],

  weaponPickups: [
    { weaponId: 'twin_fangs', pos: [23, 0, -30] },
  ],

  boss: { pos: [0, 0, -160], rotY: Math.PI, kind: 'castleBoss' },
  crown: { pos: [0, 0, -172] },
};
