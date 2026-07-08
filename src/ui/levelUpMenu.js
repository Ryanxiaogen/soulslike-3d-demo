import { soulsCostForLevel } from '../player/equipment.js';

const STATS = [
  { key: 'vigor', label: '生命 (Vigor)' },
  { key: 'endurance', label: '体力 (Endurance)' },
  { key: 'strength', label: '攻击 (Strength)' },
];

// DOM stat-leveling menu, shown while standing at a lit bonfire. Purely a
// view — checkpoints/gameState.js decides when it's open and calls
// player.levelUpStat(...), then tells this module to re-render.
export function createLevelUpMenu(container) {
  container.innerHTML = `
    <div class="levelup-panel">
      <div class="levelup-title">篝火 · 献祭之魂</div>
      <div class="levelup-rows"></div>
      <div class="levelup-hint">按 1/2/3 升级属性 · E 关闭</div>
    </div>
  `;
  const rows = container.querySelector('.levelup-rows');

  function render(player) {
    rows.innerHTML = STATS.map((stat, index) => {
      const level = player.stats[stat.key];
      const cost = soulsCostForLevel(level);
      const affordable = player.souls >= cost ? '' : ' levelup-row--locked';
      return `<div class="levelup-row${affordable}">${index + 1}. ${stat.label} Lv.${level} — ${cost} 魂</div>`;
    }).join('');
  }

  return {
    show(player) {
      container.style.display = 'block';
      render(player);
    },
    hide() {
      container.style.display = 'none';
    },
    refresh(player) {
      render(player);
    },
  };
}
