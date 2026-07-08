import { createDeathScreen } from './deathScreen.js';
import { createLevelUpMenu } from './levelUpMenu.js';
import { createVictoryScreen } from './victoryScreen.js';

// Thin façade over the individual DOM overlays. checkpoints/gameState.js
// calls into this rather than touching any DOM itself.
export function createUiManager() {
  const deathScreen = createDeathScreen(document.getElementById('death-screen'));
  const levelUpMenu = createLevelUpMenu(document.getElementById('levelup-menu'));
  const victoryScreen = createVictoryScreen(document.getElementById('victory-screen'));

  return {
    showDeath() {
      deathScreen.show();
    },
    hideDeath() {
      deathScreen.hide();
    },
    showLevelUpMenu(player) {
      levelUpMenu.show(player);
    },
    hideLevelUpMenu() {
      levelUpMenu.hide();
    },
    refreshLevelUpMenu(player) {
      levelUpMenu.refresh(player);
    },
    showVictory() {
      victoryScreen.show();
    },
  };
}
