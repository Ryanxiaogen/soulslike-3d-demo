export function createVictoryScreen(container) {
  container.innerHTML = `<div class="victory-screen__title">通 关</div>`;

  return {
    show() {
      container.style.display = 'flex';
    },
    hide() {
      container.style.display = 'none';
    },
  };
}
