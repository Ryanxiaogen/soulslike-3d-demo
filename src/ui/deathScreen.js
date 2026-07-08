export function createDeathScreen(container) {
  container.innerHTML = `<div class="death-screen__title">你 死 了</div>`;

  return {
    show() {
      container.style.display = 'flex';
    },
    hide() {
      container.style.display = 'none';
    },
  };
}
