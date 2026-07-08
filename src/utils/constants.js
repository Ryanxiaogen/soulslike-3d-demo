// Player
export const PLAYER_MOVE_SPEED = 5.5; // m/s
export const PLAYER_RADIUS = 0.4;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_TURN_SMOOTHING = 12;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MAX_POTIONS = 3;
export const PLAYER_POTION_HEAL = 40;

// Roll (dodge) — this is the 'light' equip-load tier; heavier tiers are
// looked up via player/equipment.js once weapon weight/equip load exist.
export const ROLL_DURATION = 0.45;
export const ROLL_IFRAME_START = 0.05;
export const ROLL_IFRAME_END = 0.3;
export const ROLL_SPEED = 9;
export const ROLL_STAMINA_COST = 20;

// Jump (Left Shift) — real vertical motion, not a roll cosmetic. Gravity is
// tuned so a full hop clears roughly a step's height in well under a second.
export const JUMP_SPEED = 6.5; // m/s, initial upward velocity
export const GRAVITY = 18; // m/s^2
export const JUMP_STAMINA_COST = 12;

// Stamina
export const PLAYER_MAX_STAMINA = 100;
export const STAMINA_REGEN_DELAY = 1.0; // seconds after last spend before regen starts
export const STAMINA_REGEN_RATE = 30; // per second

// Guard / parry (right mouse button)
export const PARRY_WINDOW_DURATION = 0.18; // measured from mousedown, not release
export const GUARD_DAMAGE_REDUCTION = 0.8; // fraction of damage blocked while guarding
export const GUARD_STAMINA_DRAIN_PER_HIT = 22;
export const GUARD_BREAK_STAGGER_DURATION = 1.2;
export const RIPOSTE_DAMAGE_MULTIPLIER = 4;

// Bleed status effect
export const BLEED_METER_MAX = 100;
export const BLEED_DECAY_PER_SECOND = 12;
export const BLEED_DECAY_DELAY = 2.5;
export const BLEED_BURST_DAMAGE = 25;

// Enemy
export const ENEMY_LEASH_MULTIPLIER = 2.2; // give up chase beyond detectRadius * this
export const ENEMY_PARRY_WINDOW_END_IN_ACTIVE = 0.08; // seconds into 'active' phase that's still parryable

// Camera
export const CAMERA_DISTANCE = 6;
export const CAMERA_MIN_DISTANCE = 1.5;
export const CAMERA_HEIGHT_OFFSET = 1.5;
export const CAMERA_PITCH_MIN = -0.5; // radians, looking up limit
export const CAMERA_PITCH_MAX = 1.2; // radians, looking down limit
export const CAMERA_MOUSE_SENSITIVITY = 0.0022;
export const CAMERA_FOLLOW_SMOOTHING = 18;
export const CAMERA_COLLISION_PADDING = 0.3;
