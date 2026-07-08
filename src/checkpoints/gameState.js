import { createBonfire } from './bonfire.js';
import { createBloodstain } from './bloodstain.js';

const RESPAWN_DELAY = 1.6;

// Session state: bonfires (light/heal/respawn-point), the death->bloodstain
// ->reclaim loop, and the lit-bonfire level-up menu. Owns none of the DOM
// directly — delegates all UI to uiManager.
export class GameState {
  constructor({ scene, player, enemyManager, bonfireDefs, uiManager, hud }) {
    this.scene = scene;
    this.player = player;
    this.enemyManager = enemyManager;
    this.uiManager = uiManager;
    this.hud = hud;

    this.bonfires = bonfireDefs.map((def) => createBonfire(scene, def));
    const startLit = this.bonfires.find((b) => b.isLit());
    this.activeBonfireId = (startLit ?? this.bonfires[0])?.id ?? null;

    this.activeBloodstain = null;
    this._respawnTimer = 0;
    this.isLevelUpMenuOpen = false;
    this.bossDefeated = false; // set true in Stage 7 when the boss dies

    player.onDeath = (deathPosition) => this._onPlayerDeath(deathPosition);
  }

  getActiveBonfire() {
    return this.bonfires.find((b) => b.id === this.activeBonfireId) ?? null;
  }

  update(dt, input) {
    for (const bonfire of this.bonfires) {
      bonfire.update(dt);
      if (!bonfire.isLit() && bonfire.inApproachRange(this.player.position)) {
        bonfire.lightUp();
      }
    }

    this._updateBonfireInteraction(input);
    this._updateBloodstain(dt);

    if (this._respawnTimer > 0) {
      this._respawnTimer -= dt;
      if (this._respawnTimer <= 0) {
        this._respawn();
      }
    }
  }

  _updateBloodstain(dt) {
    if (!this.activeBloodstain) return;
    this.activeBloodstain.update(dt);
    // The player's position doesn't move to the bonfire until _respawn()
    // fires at the end of the death delay, so without this guard a fresh
    // stain (created right under the player's feet) would reclaim itself
    // instantly instead of requiring a walk back after respawning.
    if (this.player.isDead) return;
    if (this.activeBloodstain.checkProximity(this.player.position)) {
      this.player.addSouls(this.activeBloodstain.soulsAmount);
      this.activeBloodstain.dispose();
      this.activeBloodstain = null;
    }
  }

  // Standing at a lit bonfire shows a "press E to rest" prompt instead of
  // healing/resetting silently on proximity. Resting heals, refills potions,
  // resets every non-boss enemy (locked enemies like a defeated boss are
  // skipped by enemy.resetToSpawn()), and opens the level-up menu — pressing
  // E again (or walking away) closes it.
  _updateBonfireInteraction(input) {
    const nearby = this.bonfires.find(
      (b) => b.isLit() && b.inTouchRange(this.player.position),
    );

    if (this.isLevelUpMenuOpen) {
      const stillResting = nearby && nearby.id === this.activeBonfireId;
      if (!stillResting || input.wasJustPressed('KeyE')) {
        this.isLevelUpMenuOpen = false;
        this._syncLevelUpMenuVisibility();
      } else {
        if (input.wasJustPressed('Digit1')) this._tryLevelUp('vigor');
        if (input.wasJustPressed('Digit2')) this._tryLevelUp('endurance');
        if (input.wasJustPressed('Digit3')) this._tryLevelUp('strength');
      }
      this.hud?.setInteractPrompt(null);
      return;
    }

    if (nearby) {
      this.hud?.setInteractPrompt('按 E 就寝');
      if (input.wasJustPressed('KeyE')) this._restAt(nearby);
    } else {
      this.hud?.setInteractPrompt(null);
    }
  }

  _restAt(bonfire) {
    this.activeBonfireId = bonfire.id;
    this.player.heal();
    this.player.refillPotions();
    this.enemyManager.resetAll();
    this.isLevelUpMenuOpen = true;
    this._syncLevelUpMenuVisibility();
  }

  _syncLevelUpMenuVisibility() {
    if (this.isLevelUpMenuOpen) {
      this.uiManager?.showLevelUpMenu(this.player);
    } else {
      this.uiManager?.hideLevelUpMenu();
    }
  }

  _tryLevelUp(statName) {
    if (this.player.levelUpStat(statName)) {
      this.uiManager?.refreshLevelUpMenu(this.player);
    }
  }

  _onPlayerDeath(deathPosition) {
    if (this.activeBloodstain) {
      this.activeBloodstain.dispose();
      this.activeBloodstain = null;
    }

    const carriedSouls = this.player.souls;
    this.player.souls = 0;
    if (carriedSouls > 0) {
      this.activeBloodstain = createBloodstain(this.scene, deathPosition, carriedSouls);
    }

    this.isLevelUpMenuOpen = false;
    this.uiManager?.hideLevelUpMenu();
    this.hud?.setInteractPrompt(null);
    this.uiManager?.showDeath();
    this._respawnTimer = RESPAWN_DELAY;
  }

  _respawn() {
    const bonfire = this.getActiveBonfire();
    this.player.respawnAt(bonfire ? bonfire.position : this.player.position);
    this.enemyManager.resetAll();
    this.uiManager?.hideDeath();
  }
}
