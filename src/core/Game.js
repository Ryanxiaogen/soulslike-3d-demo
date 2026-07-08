import * as THREE from 'three';
import { SceneManager } from './SceneManager.js';
import { FixedStepClock } from './Clock.js';
import { InputManager } from './InputManager.js';
import { createDuskLighting, createDuskSky } from '../world/lighting.js';
import { buildMap } from '../world/map.js';
import { resolveCollisions } from '../world/colliders.js';
import { checkHazards } from '../world/zones.js';
import { Player } from '../player/player.js';
import { PlayerCamera } from '../player/playerCamera.js';
import { EnemyManager } from '../enemy/enemyManager.js';
import { createBoss } from '../enemy/bossEnemy.js';
import { resolveCombat } from '../combat/combat.js';
import { createWeaponPickup } from '../pickups/weaponPickup.js';
import { createCrown } from '../pickups/crown.js';
import { WEAPONS } from '../combat/weapons.js';
import { createHud } from '../ui/hud.js';
import { createUiManager } from '../ui/uiManager.js';
import { GameState } from '../checkpoints/gameState.js';
import { createObjectiveSystem } from '../guidance/objectiveSystem.js';
import { createGuidanceBeam } from '../guidance/guidanceBeam.js';

const BRIDGE_GUARD_REWARD_WEAPON = 'guardian_greatsword';
const BRIDGE_REWARD_DROP_POS = [0, 1.5, -40];

export class Game {
  constructor(canvas) {
    this.sceneManager = new SceneManager(canvas);
    this.clock = new FixedStepClock();
    this.input = new InputManager(canvas);

    createDuskSky(this.sceneManager.scene);
    createDuskLighting(this.sceneManager.scene);
    this.world = buildMap(this.sceneManager.scene);

    const [sx, sy, sz] = this.world.spawnPosition;
    this.player = new Player(this.sceneManager.scene, { position: new THREE.Vector3(sx, sy, sz) });
    this.playerCamera = new PlayerCamera(this.sceneManager.camera);

    this.enemyManager = new EnemyManager(this.sceneManager.scene, this.world.enemies);
    this._bridgeGuardsKilled = 0;
    this.enemyManager.onEnemyDeath = (enemy) => this._onEnemyDeath(enemy);

    this.boss = createBoss(this.sceneManager.scene, this.world.boss);
    this.enemyManager.addEnemy(this.boss);
    this.crown = createCrown(this.sceneManager.scene, this.world.crown.pos);

    this.hud = createHud(document.getElementById('hud'));
    this.uiManager = createUiManager();
    this.gameState = new GameState({
      scene: this.sceneManager.scene,
      player: this.player,
      enemyManager: this.enemyManager,
      bonfireDefs: this.world.bonfires,
      uiManager: this.uiManager,
      hud: this.hud,
    });
    this.objectiveSystem = createObjectiveSystem({ gameState: this.gameState, world: this.world });
    this.guidanceBeam = createGuidanceBeam(this.sceneManager.scene, this.player);

    this.weaponPickups = this.world.weaponPickups.map((def) =>
      createWeaponPickup(this.sceneManager.scene, {
        weaponId: def.weaponId,
        pos: def.pos,
        onCollect: (id) => this._onWeaponCollected(id),
      }),
    );

    this._wasInHazard = false;

    this.tick = this.tick.bind(this);
  }

  _onWeaponCollected(weaponId) {
    this.hud.showToast(`获得武器：${WEAPONS[weaponId].name}`);
  }

  _onEnemyDeath(enemy) {
    if (enemy.kind === 'castleBoss') {
      enemy.locked = true;
      this.gameState.bossDefeated = true;
      this.crown.activate();
      return;
    }

    if (enemy.kind !== 'bridgeGuard') return;
    this._bridgeGuardsKilled += 1;
    if (this._bridgeGuardsKilled === 2) {
      this.weaponPickups.push(
        createWeaponPickup(this.sceneManager.scene, {
          weaponId: BRIDGE_GUARD_REWARD_WEAPON,
          pos: BRIDGE_REWARD_DROP_POS,
          onCollect: (id) => this._onWeaponCollected(id),
        }),
      );
    }
  }

  start() {
    requestAnimationFrame(this.tick);
  }

  tick(nowMs) {
    const realDt = this.clock.advance(nowMs, (fixedDt) => this.update(fixedDt));
    this.playerCamera.update(realDt, this.player, this.input, this.world.colliderMeshes);
    this.sceneManager.render();
    requestAnimationFrame(this.tick);
  }

  update(fixedDt) {
    this.input.snapshotEdges();

    this.player.update(fixedDt, this.input, this.world);
    resolveCollisions(this.player.position, this.player.radius, this.world.colliders);
    const activeHazard = checkHazards(this.player, fixedDt, this.world.hazards);
    this._updateHazardFeedback(activeHazard);

    this.enemyManager.update(fixedDt, this.player, this.world);
    for (const enemy of this.enemyManager.aliveEnemies()) {
      resolveCollisions(enemy.position, enemy.radius, this.world.colliders);
    }

    const combatResult = resolveCombat(this.player, this.enemyManager.aliveEnemies());
    if (combatResult.playerHitLanded) this.playerCamera.triggerShake(0.06);
    if (combatResult.playerTookDamage) {
      this.playerCamera.triggerShake(0.14);
      this.hud.flashDamage();
    }

    for (const pickup of this.weaponPickups) {
      pickup.update(fixedDt, this.player);
    }

    this.gameState.update(fixedDt, this.input);
    this.crown.update(fixedDt, this.player, () => this.uiManager.showVictory());

    const objective = this.objectiveSystem.getCurrentObjective();
    this.guidanceBeam.update(fixedDt, objective.position);

    this._updateHud(objective);
  }

  _updateHud(objective) {
    this.hud.setHealth(this.player.hp, this.player.maxHp);
    this.hud.setStamina(this.player.stamina, this.player.maxStamina);
    this.hud.setWeaponName(this.player.equippedWeapon.name);
    this.hud.setPotions(this.player.potions, this.player.maxPotions);
    this.hud.setSouls(this.player.souls);
    this.hud.setObjectiveText(objective.label);
    this.hud.setCompassAngle(this._computeCompassAngle(objective.position));
  }

  // Screen-space companion to the 3D guidance beam: 0 = objective straight
  // ahead of the camera, +/-PI/2 = right/left, PI = behind. Always legible
  // regardless of where the beam itself is on screen (or off it).
  _computeCompassAngle(objectivePosition) {
    const dx = objectivePosition.x - this.player.position.x;
    const dz = objectivePosition.z - this.player.position.z;
    if (dx * dx + dz * dz < 1e-6) return 0;
    const objectiveBearing = Math.atan2(dx, dz);

    const yaw = this.input.yaw;
    const cameraBearing = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));

    let relative = objectiveBearing - cameraBearing;
    relative = Math.atan2(Math.sin(relative), Math.cos(relative));
    return relative;
  }

  _updateHazardFeedback(activeHazard) {
    const inHazardNow = !!activeHazard;
    if (inHazardNow && !this._wasInHazard) {
      this.hud.showToast(`⚠ ${activeHazard.label} · 持续掉血、移动减速`, 2600);
    }
    this.hud.setHazardStatus(inHazardNow ? activeHazard.label : null);
    this._wasInHazard = inHazardNow;
  }
}
